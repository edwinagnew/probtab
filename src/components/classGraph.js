import React, { useState, useEffect } from "react";

import { InlineTex } from "react-tex";

import { makeTooltip, EDGE_COLOUR } from "../utils";
import { drawArrowheads } from "../arrowheads";
import { edgeCurves } from "../edgeCurves";
import { comp_dict, classNames, texName } from "../classes";
import { problemNamed } from "../problems";
import { texNode, NODE_FONT } from "../texNode";
import { dotGridDrawer } from "../dotGrid";
import { graphEdges, graphLevels } from "../graphEdges";

import { ClassDetails, ProblemDetails, EdgeDetails, texRelation } from "./details";
import { ClassZoomComp } from "./classZoom";
import { Popup, usePopups } from "./popup";
import Button from "react-bootstrap/Button";
import { GraphComp } from "./graph";

export const HYPOTHETICAL_COLOUR = "#e8590c";

// a constant, so the default doesn't count as a change on every render
const NO_EDGES = [];

// arrowheads at both ends for "="
const arrowEnds = (isEquality) => (isEquality ? ["to", "from"] : ["to"]);

// where a vis-network click event happened on screen, and whether shift was held
const clickedAt = (event) => ({ ...event.center, separate: event.srcEvent.shiftKey });

// vis-network's hover tooltip lingers after a click, so it's hidden by hand
const hideTooltip = () => {
  for (const tooltip of document.getElementsByClassName("vis-tooltip")) tooltip.style.visibility = "hidden";
};

//draws the ticked classes and the relations between them that follow from `inclusions`, with popups explaining them
//layoutKey: changing it lays the graph out afresh, undoing any dragging
export const ClassGraphComp = ({ tickedNodes, onTick, inclusions, graphRef, layoutKey, extraEdges = NO_EDGES, options = {} }) => {

  const [edgeDict, setEdgeDict] = useState({}); //edge id -> the classes it joins and the path explaining it
  const [graph, setGraph] = useState({nodes: [], edges: []});
  const [curves, setCurves] = useState({}); //edge id -> curve, for edges that would pass behind a node
  const { windows, open, close, closeAll, closeTab, selectTab, focus, closeTabsWhere, closeFront } = usePopups();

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

    closeTabsWhere((tab) => tab.kind === "edge" && !edges.some((edge) => edge.id === tab.key)); //their edge is gone

    setEdgeDict(Object.fromEntries(edges.map((edge) => [edge.id, edge])));
    setGraph({
      nodes: display_nodes,
      edges: [...display_edges, ...extraEdges],
    });
  };

  //a class mentioned in a description: adds it to the graph, or opens it if it's there
  const showMentioned = (name, point) => {
    if (tickedNodes.includes(name)) open("class", name, point);
    else onTick([name], true);
  };

  useEffect(() => {
    const closeOnEscape = (event) => event.key === "Escape" && closeFront();
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [closeFront]);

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
    click: ({ nodes, edges, event }) => {
      hideTooltip();
      const point = clickedAt(event);
      if (nodes.length > 0) open("class", nodes[0], point);
      else if (edges.length > 0 && edges[0] in edgeDict) open("edge", edges[0], point); //extra edges have nothing to explain
    },
    doubleClick: ({ nodes, event }) => {
      if (nodes.length === 0) return;
      closeTabsWhere((tab) => tab.id === "class:" + nodes[0]); //opened by the double click's first click
      open("zoom", nodes[0], clickedAt(event));
    },
    beforeDrawing: dotGridDrawer(graphRef),
    afterDrawing: (ctx) => drawArrowheads(ctx, graphRef.current, curvedGraph.nodes, curvedGraph.edges),
  };

  // a popup's title and contents
  const popupContents = ({ kind, key }) => {
    switch (kind) {
      case "class":
        return [<InlineTex texContent={"$$" + texName(key) + "$$"} />, <ClassDetails name={key} ticked={tickedNodes} onMention={showMentioned} open={open} />];
      case "zoom":
        return [<>Inside <InlineTex texContent={"$$" + texName(key) + "$$"} /></>, <ClassZoomComp name={key} inclusions={inclusions} ticked={tickedNodes} open={open} />];
      case "problem":
        return [problemNamed(key).name, <ProblemDetails problem={problemNamed(key)} />];
      case "edge": {
        const edge = edgeDict[key];
        return [<InlineTex texContent={texRelation(edge.from, edge.to, edge.isEquality)} />, <EdgeDetails edge={edge} />];
      }
      default:
        throw new Error("Unknown popup kind " + kind);
    }
  };

  // windows are drawn in a fixed order (so focusing one doesn't move it in the page), stacked by when they were focused
  const stacking = windows.map((win) => win.id);

  return (
    <>
      <GraphComp key={layoutKey} graphRef={graphRef} graph={curvedGraph} events={events} options={options}/>

      {[...windows].sort((a, b) => a.id - b.id).map((win) => {
        const tabs = win.tabs.map((tab) => ({ id: tab.id, title: popupContents(tab)[0] }));
        const activeTab = win.tabs.find((tab) => tab.id === win.active);
        return (
          <Popup key={win.id} tabs={tabs} active={win.active} anchor={win.anchor} zIndex={100 + stacking.indexOf(win.id)}
            onSelectTab={(tabId) => selectTab(win.id, tabId)} onCloseTab={(tabId) => closeTab(win.id, tabId)}
            onClose={() => close(win.id)} onFocus={() => focus(win.id)}>
            {popupContents(activeTab)[1]}
          </Popup>
        );
      })}
      {windows.length > 1 && <Button variant="outline-dark" size="sm" className="close-all-popups" onClick={closeAll}>Close all</Button>}
    </>
  );
};
