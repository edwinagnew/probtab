import React, { useState, useEffect, useRef } from "react";

import 'bootstrap/dist/css/bootstrap.min.css';
import 'vis-network/styles/vis-network.css';
import 'katex/dist/katex.min.css';




import '../styles/panel_styles.css';


import comp_json from "../../knowledge/comp_classes.json"
import {build_weighted_connectivities, makeTooltip, is_connected, best_connect} from "../utils"
import { groupEqualClasses, contractConnectivities, tickedGroups, expandPath } from "../equalities"


import { CheckFormComp } from "../components/checkForm";
import { NodeSidePaneComp, EdgeSidePaneComp } from "../components/sidePanes"
import { GraphComp } from "../components/graph";
import { ControlButtonComp } from "../components/controlPanel";
import { NavComp } from "../components/mainNav";

const IndexPage = () => {

  const graphRef = useRef();
  const sidePaneRef = useRef(null);

  //comp_dict is a dictionary with comp classes and keys and other info as values
  //const comp_dict = build_dict_from_json();
  const comp_dict = comp_json.classes.reduce((dict, cls) => {
    const {
      name,
      shortDescription = "",
      informalDefinition = "",
      formalDefinition = "",
      family="",
      extraInfos = [],
      includes = [],
    } = cls;
  
    dict[name] = {
      shortDescription,
      informalDefinition,
      formalDefinition,
      family,
      extraInfos,
      includes,
    };
  
    return dict;
  }, {});

  // connectivities is a list of outgoing arrows for every class
  //const connectivities = build_connectivities();
  const connectivities = build_weighted_connectivities();
  //console.log("connections:", connectivities);

  // equal classes are contracted into groups so the inclusion graph has no cycles
  const equalities = comp_json.relations.equalities;
  const groupOf = groupEqualClasses(Object.keys(comp_dict), equalities);
  const groupConnectivities = contractConnectivities(connectivities, groupOf);


  const [tickedNodes, setTickedNodes] = useState(["P", "NP", "BPP", "PSPACE"]); //these are the default selected nodes for now
  const [selectedNode, setSelectedNode] = useState(""); //for keeping track of selection
  const [selectedEdge, setSelectedEdge] = useState(""); //for keeping track of selection
  const [edgeDict, setEdgeDict] = useState({}); //edge id -> the classes it joins and the path explaining it

  const [openNodePanel, setOpenNodePanel] = useState(false);
  const [openEdgePanel, setOpenEdgePanel] = useState(false);

  const [graph, setGraph] = useState({nodes: [], edges: []});
  const [sidePaneWidth, setSidePaneWidth] = useState(0);

  //called when sidePane activated in order to get width of side pane to adjust focusing. Buggy - takes 2/3 selections to kick in. Doesnt need to change after so maybe redo...
  useEffect(() => {
    if (sidePaneRef.current) {
      // Update sidePaneWidth when the ref is available
      setSidePaneWidth(sidePaneRef.current.offsetWidth);
      //console.log('updated', sidePaneRef, sidePaneWidth);
    }
  }, [sidePaneRef.current]);

  useEffect(() => {
    updateGraphDisplay(); // Update the graph when tickedNodes changes
  }, [tickedNodes]);

  

  //ticked classes grouped into the nodes that display them: group id -> ticked members
  const tickedClasses = Object.keys(comp_dict).filter((name) => tickedNodes.includes(name));
  const displayGroups = tickedGroups(tickedClasses, groupOf);

  //gets selections from select box and draws the nodes and relevant edges
  const updateGraphDisplay = () => {

    const display_nodes = [...displayGroups].map(([id, members]) => ({
      id,
      label: '*' + members.join(' = ') + '*', // makes label bold
      title: makeTooltip(members.map((name) => comp_dict[name].shortDescription).join(' = ')),
    }));

    //gets relevant edges
    const displayed = [...displayGroups.keys()];
    const display_edges = [];
    const newEdgeDict = {};
    for (const n1 of displayed){
      for (const n2 of displayed){
        if(n1 !== n2 && is_connected(groupConnectivities, n1, n2)){
          const [best_path, best_cost] = best_connect(groupConnectivities, displayed, n1, n2);
          if (best_cost >= 0){ //otherwise intentionally avoided
            const [from, to] = [displayGroups.get(n1), displayGroups.get(n2)];
            const id = n1 + "_" + n2;
            newEdgeDict[id] = { from, to, path: expandPath(best_path, from, to, equalities) };
            display_edges.push({ from: n1, to: n2, id });
          }
        }
      }
    }

    //closes side panes whose node or edge is no longer drawn
    if (!displayGroups.has(selectedNode)) closeNodePanel();
    if (!(selectedEdge in newEdgeDict)) closeEdgePanel();

    //sets nodes and edges
    setEdgeDict(newEdgeDict);
    setGraph({
      nodes: display_nodes,
      edges: display_edges,
    });

  };

  const events = {
    selectNode: ({ nodes }) => {
      const node = nodes[0];
      //console.log("selected " + node);

      //window.history.pushState({}, '', '/#' + node);
      
      //hide tooltip (otherwise lingers)
      const tooltips = document.getElementsByClassName("vis-tooltip");
      if (tooltips.length === 1){
        const ttip = tooltips.item(0);
        ttip.style.visibility = 'hidden';
      }
      else if (tooltips.length > 1){
        console.warn("mutliple tooltips found, idk what do");
        console.log(tooltips);
      }
      

      
      //focus onto selected node with offset to account for side pane
      graphRef.current.focus(node, {
        animation:{duration:450, easingFunction:"easeInOutQuad"}, 
        offset: {x:-sidePaneWidth/4, y:0}
      });

      //sets global stuff
      setSelectedNode(node);
      setOpenNodePanel(true);
    },
    deselectNode: () => {
      closeNodePanel();
    },
    selectEdge: ({ edges }) => {
      
      const edge = edges[0];

      const [nodeA, nodeB] = graphRef.current.getConnectedNodes(edge);
      //console.log(nodeA, nodeB);
      const aPos = graphRef.current.getPosition(nodeA);
      const bPos = graphRef.current.getPosition(nodeB);


      graphRef.current.moveTo({ //zooms to halfway between two nodes
        position: {x:(aPos.x + bPos.x)/2, y:(aPos.y + bPos.y)/2},
        
        offset: {x:-sidePaneWidth/4, y:0}, //same as for nodes so still buggy
        animation: { 
          duration: 450,
          easingFunction: "easeInOutQuad"
        }
      })

      setSelectedEdge(edge);
      setOpenEdgePanel(true);
    },
    deselectEdge: () => {
      //console.log('deselected edge');
      //setSelectedEdge("");
      closeEdgePanel();
    }
  };

  const closeNodePanel = () => {
    
    console.log("closing");
    setSelectedNode("");
    setOpenNodePanel(false);
    
  };
  const closeEdgePanel = () => {
    setSelectedEdge("");
    setOpenEdgePanel(false);
  }

  //passed with name and checkedness of checkbox. If in tickedNodes remove, if not in tickedNodes appens
  const handleNodeCheckboxChange = (cls, checked) => {
    if (checked) {
      setTickedNodes((prevTickedNodes) => [...prevTickedNodes, cls]);
    } else {
      setTickedNodes((prevTickedNodes) =>
        prevTickedNodes.filter((item) => item !== cls)
      );
    }
  };





  return (
      <main>
        
        <div className="everything-container">
          <NavComp/>

          

          {/* <Router>
            <GraphComp path="/" graphRef={graphRef} graph={graph} events={events}/>
            <SidePaneComp path="/classes/:node" openPanel={openPanel} comp_dict={comp_dict} selectedNode={selectedNode} closePanel={closePanel} sidePaneRef={sidePaneRef}/>
          </Router> */}

          <GraphComp graphRef={graphRef} graph={graph} events={events}/>

          <NodeSidePaneComp openPanel={openNodePanel} comp_dict={comp_dict} selectedClasses={displayGroups.get(selectedNode) ?? []} closePanel={closeNodePanel} sidePaneRef={sidePaneRef}/>
          <EdgeSidePaneComp openPanel={openEdgePanel} edgeDict={edgeDict} selectedEdge={selectedEdge} closePanel={closeEdgePanel} sidePaneRef={sidePaneRef}/>
          
          
          <CheckFormComp comp_dict={comp_dict} ticked={tickedNodes} changeFunc={handleNodeCheckboxChange}/>
          <ControlButtonComp graphRef={graphRef}/>

          
        </div>
        
      </main>
  )
}


export default IndexPage

export const Head = () => <title>The Problematic Table</title>
