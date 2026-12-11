import React, { useState, useEffect, useRef } from "react";

import { makeTooltip, EDGE_COLOUR } from "../utils";
import { drawArrowheads } from "../arrowheads";
import { edgeCurves } from "../edgeCurves";
import { comp_dict, classNames } from "../classes";
import { texNode, NODE_FONT } from "../texNode";
import { dotGridDrawer } from "../dotGrid";
import { graphEdges, graphLevels } from "../graphEdges";

import { NodeSidePaneComp, EdgeSidePaneComp, ProblemSidePaneComp } from "./sidePanes";
import { ClassZoomComp } from "./classZoom";
import { GraphComp } from "./graph";

// width of the side panes (bootstrap's default offcanvas width), used to keep a selection visible beside them
const SIDE_PANE_WIDTH = 400;

export const HYPOTHETICAL_COLOUR = "#e8590c";

// how long the camera takes to fly into or out of a class
const ZOOM_MS = 500;

// how long a click waits before moving the camera, in case it's the first of a double click
const DOUBLE_CLICK_MS = 250;

// a constant, so the default doesn't count as a change on every render
const NO_EDGES = [];

// arrowheads at both ends for "="
const arrowEnds = (isEquality) => (isEquality ? ["to", "from"] : ["to"]);

//draws the ticked classes and the relations between them that follow from `inclusions`, with side panes explaining them
//layoutKey: changing it lays the graph out afresh, undoing any dragging
export const ClassGraphComp = ({ tickedNodes, onTick, inclusions, graphRef, layoutKey, extraEdges = NO_EDGES, options = {} }) => {

  const [selectedNode, setSelectedNode] = useState(""); //for keeping track of selection
  const [selectedEdge, setSelectedEdge] = useState(""); //for keeping track of selection
  const [edgeDict, setEdgeDict] = useState({}); //edge id -> the classes it joins and the path explaining it
  const [graph, setGraph] = useState({nodes: [], edges: []});
  const [curves, setCurves] = useState({}); //edge id -> curve, for edges that would pass behind a node
  const [zoomedClass, setZoomedClass] = useState(""); //class whose problems are shown over the graph
  const [selectedProblem, setSelectedProblem] = useState(null);
  const viewBeforeZoom = useRef(null);
  const pendingFocus = useRef(null);

  const [fontLoaded, setFontLoaded] = useState(false); //nodes sized before the font loaded need resizing

  useEffect(() => {
    document.fonts.load(NODE_FONT).then(() => setFontLoaded(true));
  }, []);

  useEffect(() => {
    updateGraphDisplay(); // Update the graph when what it shows changes
  }, [tickedNodes, inclusions, extraEdges, fontLoaded]);

  //draws the ticked classes and the relevant edges between them
  const updateGraphDisplay = () => {
    const tickedClasses = classNames.filter((name) => tickedNodes.includes(name));
    const edges = graphEdges(classNames, tickedClasses, inclusions);
    const levels = graphLevels(tickedClasses, edges);

    const display_nodes = tickedClasses.map((name) => ({
      id: name,
      ...texNode(comp_dict[name].tex),
      title: makeTooltip(comp_dict[name].shortDescription),
      level: levels.get(name),
    }));

    const display_edges = edges.map((edge) => {
      const colour = edge.isHypothetical ? HYPOTHETICAL_COLOUR : EDGE_COLOUR;
      return {
        id: edge.id,
        from: edge.from,
        to: edge.to,
        arrowEnds: arrowEnds(edge.isEquality),
        color: colour,
      };
    });

    //closes side panes whose node or edge is no longer drawn
    if (!tickedClasses.includes(selectedNode)) setSelectedNode("");
    if (!edges.some((edge) => edge.id === selectedEdge)) setSelectedEdge("");

    setEdgeDict(Object.fromEntries(edges.map((edge) => [edge.id, edge])));
    setGraph({
      nodes: display_nodes,
      edges: [...display_edges, ...extraEdges],
    });
  };

  //focuses on a class and opens its side pane
  const showClass = (node) => {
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
    clearTimeout(pendingFocus.current);
    pendingFocus.current = setTimeout(() => graphRef.current.focus(node, {
      animation:{duration:450, easingFunction:"easeInOutQuad"},
      offset: {x:-SIDE_PANE_WIDTH/4, y:0}
    }), DOUBLE_CLICK_MS);

    setSelectedNode(node);
  };

  //a class mentioned in a description: adds it to the graph, or goes to it if it's there
  const showMentioned = (name) => {
    if (!tickedNodes.includes(name)) {
      onTick([name], true);
    } else {
      graphRef.current.selectNodes([name]);
      showClass(name);
    }
  };

  //flies into a class, then shows its problems
  const zoomInto = (name) => {
    const network = graphRef.current;
    viewBeforeZoom.current = { position: network.getViewPosition(), scale: network.getScale() };
    setSelectedNode("");
    network.focus(name, { scale: 4, animation: { duration: ZOOM_MS, easingFunction: "easeInQuad" } });
    setTimeout(() => setZoomedClass(name), ZOOM_MS * 0.6);
  };

  const zoomOut = () => {
    setZoomedClass("");
    setSelectedProblem(null);
    graphRef.current.moveTo({ ...viewBeforeZoom.current, animation: { duration: ZOOM_MS, easingFunction: "easeOutQuad" } });
  };

  //curves the edges that would pass behind a node, once nodes have settled
  const updateCurves = () => {
    const newCurves = edgeCurves(graph.nodes, graph.edges, graphRef.current.getPositions());
    setCurves((oldCurves) => (JSON.stringify(oldCurves) === JSON.stringify(newCurves) ? oldCurves : newCurves));
  };

  const curvedGraph = {
    ...graph,
    edges: graph.edges.map((edge) => (curves[edge.id] ? { ...edge, curve: curves[edge.id], smooth: { enabled: true, ...curves[edge.id] } } : edge)),
  };

  const events = {
    stabilized: updateCurves,
    dragEnd: updateCurves,
    doubleClick: ({ nodes }) => {
      if (nodes.length === 1) {
        clearTimeout(pendingFocus.current); //zoom from where the double click was, not where the first click would pan to
        zoomInto(nodes[0]);
      }
    },
    beforeDrawing: dotGridDrawer(graphRef),
    afterDrawing: (ctx) => drawArrowheads(ctx, graphRef.current, curvedGraph.nodes, curvedGraph.edges),
    selectNode: ({ nodes }) => showClass(nodes[0]),
    deselectNode: () => {
      setSelectedNode("");
    },
    selectEdge: ({ edges }) => {

      const edge = edges[0];
      if (!(edge in edgeDict)) return; //extra edges have nothing to explain

      const [nodeA, nodeB] = graphRef.current.getConnectedNodes(edge);
      const aPos = graphRef.current.getPosition(nodeA);
      const bPos = graphRef.current.getPosition(nodeB);

      graphRef.current.moveTo({ //zooms to halfway between two nodes
        position: {x:(aPos.x + bPos.x)/2, y:(aPos.y + bPos.y)/2},

        offset: {x:-SIDE_PANE_WIDTH/4, y:0},
        animation: {
          duration: 450,
          easingFunction: "easeInOutQuad"
        }
      })

      setSelectedEdge(edge);
    },
    deselectEdge: () => {
      setSelectedEdge("");
    }
  };

  return (
    <>
      <GraphComp key={layoutKey} graphRef={graphRef} graph={curvedGraph} events={events} options={options}/>

      <NodeSidePaneComp comp_dict={comp_dict} selectedNode={selectedNode} closePanel={() => setSelectedNode("")} ticked={tickedNodes} onMention={showMentioned} zoomInto={zoomInto} selectProblem={setSelectedProblem}/>
      <EdgeSidePaneComp edge={edgeDict[selectedEdge]} closePanel={() => setSelectedEdge("")}/>
      <ProblemSidePaneComp problem={selectedProblem} closePanel={() => setSelectedProblem(null)}/>

      {zoomedClass && <ClassZoomComp name={zoomedClass} inclusions={inclusions} onClose={zoomOut} onSelectProblem={setSelectedProblem}/>}
    </>
  );
};
