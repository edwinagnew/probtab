import React, { useState, useEffect, useMemo, useRef } from "react";

import { InlineTex } from "react-tex";

import { EDGE_COLOUR, HYPOTHETICAL_INCLUSION_COLOUR, HYPOTHETICAL_EXCLUSION_COLOUR, recentreGraph } from "../utils";
import { drawArrowheads, drawEdgeMarks } from "../arrowheads";
import { edgeCurves, curveParallelEdges } from "../edgeCurves";
import { useLandscape } from "../landscapes";
import { texNode, NODE_FONT } from "../texNode";
import { dotGridDrawer } from "../dotGrid";
import { graphEdges, separationEdges, graphLevels } from "../graphEdges";
import { EXCLUSION } from "../relations";

import { ClassDetails, ProblemDetails, EdgeDetails } from "./details";
import { ClassZoomComp } from "./classZoom";
import { Popup, usePopups } from "./popup";
import Button from "react-bootstrap/Button";
import { GraphComp } from "./graph";
import { HypothesisRemover } from "./hypothesisRemover";


// constants, so the defaults don't count as a change on every render
const NO_EDGES = [];
const NO_STYLES = {};

// arrowheads at both ends for "="
const arrowEnds = (isEquality) => (isEquality ? ["to", "from"] : ["to"]);

// where a vis-network click event happened on screen, and whether shift was held
const clickedAt = (event) => ({ ...event.center, separate: event.srcEvent.shiftKey });

// vis-network's hover tooltip lingers after a click, so it's hidden by hand
const hideTooltip = () => {
  for (const tooltip of document.getElementsByClassName("vis-tooltip")) tooltip.style.visibility = "hidden";
};

// a vis-network node for a class in `comp_dict`, labelled in TeX
const classNode = (name, level, comp_dict) => ({ id: name, ...texNode(comp_dict[name].tex), title: comp_dict[name].shortDescription, level });

// a vis-network edge for an edge from graphEdges
const drawnEdge = ({ id, from, to, isEquality, isHypothetical, strict }) => ({
  id,
  from,
  to,
  isStrict: Boolean(strict),
  arrowEnds: arrowEnds(isEquality),
  color: isHypothetical ? HYPOTHETICAL_INCLUSION_COLOUR : EDGE_COLOUR,
});

// a vis-network edge for a separation from separationEdges: dashed and slashed, and
// left out of the physics, so the layout is that of the inclusions
const drawnSeparation = ({ id, from, to }) => ({
  id,
  from,
  to,
  arrowEnds: ["to"],
  color: HYPOTHETICAL_EXCLUSION_COLOUR,
  dashes: true,
  slashed: true,
  physics: false,
});

// whether `font` has loaded (or failed to, so the graph is drawn regardless)
const NO_GRAPH = { nodes: [], edges: [] };

function useFontLoaded(font) {
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    document.fonts.load(font).finally(() => setLoaded(true));
  }, [font]);
  return loaded;
}

// Fits the graph again whenever `structure` changes, but not when it's first drawn, as vis-network
// fits the graph it starts with. Anything else, such as resizing, keeps the user's zoom and pan.
function useFitOnChange(graphRef, structure) {
  const fittedStructure = useRef(structure);
  useEffect(() => {
    if (structure === fittedStructure.current) return;
    fittedStructure.current = structure;
    if (graphRef.current) recentreGraph(graphRef.current);
  }, [graphRef, structure]);
}

//draws the ticked classes and the relations between them that follow from `inclusions` and `exclusions` (by default,
//those known in the landscape), with popups explaining them
//layoutKey: changing it lays the graph out afresh, undoing any dragging
//onDrawEdge(from, to), if given, is called when an edge is drawn by dragging from one class to another, instead of moving the class
//onRemoveEdge(edge), if given, makes extraEdges (hypotheses) removable: it's called with the one to remove
//edgeStyles: vis-network options (such as width) for some of the edges, by id
//edgeSection(edge), if given, is shown in an edge's popup, after why it holds
//options: vis-network options, each replacing the default's
export const ClassGraphComp = ({ tickedNodes, onTick, inclusions, exclusions: givenExclusions, graphRef, layoutKey, extraEdges = NO_EDGES, onDrawEdge, onRemoveEdge,
  edgeStyles = NO_STYLES, edgeSection, options }) => {

  const [curves, setCurves] = useState({}); //edge id -> curve, for edges that would pass behind a node
  const { windows, open, close, closeAll, closeTab, selectTab, focus, closeTabsWhere, closeFront } = usePopups();
  const fontLoaded = useFontLoaded(NODE_FONT);
  const { comp_dict, classNames, separations: knownExclusions, texClass, texRelation, problemNamed } = useLandscape();
  const exclusions = givenExclusions ?? knownExclusions;

  const tickedClasses = useMemo(() => classNames.filter((name) => tickedNodes.includes(name)), [classNames, tickedNodes]);
  const edges = useMemo(() => graphEdges(classNames, tickedClasses, inclusions, exclusions), [classNames, tickedClasses, inclusions, exclusions]);
  const separations = useMemo(() => separationEdges(classNames, tickedClasses, inclusions, exclusions), [classNames, tickedClasses, inclusions, exclusions]);
  //edge id -> the classes it joins and why it holds
  const edgeDict = useMemo(() => Object.fromEntries([...edges, ...separations].map((edge) => [edge.id, edge])), [edges, separations]);

  useEffect(() => {
    closeTabsWhere((tab) => tab.kind === "edge" && !(tab.key in edgeDict)); //their edge is gone
  }, [edgeDict, closeTabsWhere]);

  const levels = useMemo(() => graphLevels(tickedClasses, edges), [tickedClasses, edges]);

  //the classes' levels and which of them are equal: when they change, the layout can change
  //entirely (with every class equal, it's one long row), so the graph is fitted again
  const structure = JSON.stringify([[...levels], edges.filter((edge) => edge.isEquality).map((edge) => edge.id)]);
  useFitOnChange(graphRef, structure);

  //the ticked classes and the relevant edges between them, as vis-network draws them; only in the browser, once the
  //labels' font has loaded, as their sizes are measured on a canvas (so not while Gatsby renders the page's HTML).
  //The nodes are made apart from the edges, so that a change to the edges alone (such as their widths) leaves them be,
  //rather than react-graph-vis updating every node.
  const nodes = useMemo(() => fontLoaded ? tickedClasses.map((name) => classNode(name, levels.get(name), comp_dict)) : NO_GRAPH.nodes,
    [fontLoaded, tickedClasses, levels, comp_dict]);
  const graph = useMemo(() => fontLoaded ? {
    nodes,
    edges: curveParallelEdges([...edges.map((edge) => ({ ...drawnEdge(edge), ...edgeStyles[edge.id] })), ...separations.map(drawnSeparation), ...extraEdges]),
  } : NO_GRAPH, [fontLoaded, nodes, edges, separations, extraEdges, edgeStyles]);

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

  const curvedGraph = useMemo(() => ({
    ...graph,
    edges: graph.edges.map((edge) => (curves[edge.id] ? { ...edge, curve: curves[edge.id], smooth: { enabled: true, ...curves[edge.id] } } : edge)),
  }), [graph, curves]);

  //extraEdges as drawn, curved or not
  const drawnExtraEdges = useMemo(() => {
    const ids = new Set(extraEdges.map((edge) => edge.id));
    return curvedGraph.edges.filter((edge) => ids.has(edge.id));
  }, [curvedGraph, extraEdges]);

  //memoised, as react-graph-vis rebinds every handler whenever `events` changes
  const events = useMemo(() => {
    //curves the edges that would pass behind a node, once nodes have settled
    const updateCurves = () => {
      const newCurves = edgeCurves(graph.nodes, graph.edges, graphRef.current.getPositions());
      setCurves((oldCurves) => (JSON.stringify(oldCurves) === JSON.stringify(newCurves) ? oldCurves : newCurves));
    };
    return {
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
      afterDrawing: (ctx) => {
        drawArrowheads(ctx, graphRef.current, curvedGraph.nodes, curvedGraph.edges);
        drawEdgeMarks(ctx, graphRef.current, curvedGraph.nodes, curvedGraph.edges);
      },
    };
  }, [graph, curvedGraph, edgeDict, graphRef, open, closeTabsWhere]);

  // a popup's title and contents
  const popupContents = ({ kind, key }) => {
    switch (kind) {
      case "class":
        return [<InlineTex texContent={texClass(key)} />, <ClassDetails name={key} ticked={tickedNodes} onMention={showMentioned} open={open} />];
      case "zoom":
        return [<>Inside <InlineTex texContent={texClass(key)} /></>, <ClassZoomComp name={key} inclusions={inclusions} ticked={tickedNodes} open={open} />];
      case "problem":
        return [problemNamed(key).name, <ProblemDetails problem={problemNamed(key)} />];
      case "edge": {
        const edge = edgeDict[key];
        if (!edge) return [null, null]; //its edge has just gone, and the effect above closes its tab
        const relation = edge.isExclusion ? EXCLUSION : edge.isEquality ? "=" : edge.strict ? "⊊" : undefined;
        return [<InlineTex texContent={texRelation(edge.from, edge.to, relation)} />, <><EdgeDetails edge={edge} />{edgeSection?.(edge)}</>];
      }
      default:
        throw new Error("Unknown popup kind " + kind);
    }
  };

  // windows are drawn in a fixed order (so focusing one doesn't move it in the page), stacked by when they were focused
  const stacking = windows.map((win) => win.id);

  return (
    <>
      {/* only once the font has loaded, as nodes are sized to their labels in it, and vis-network
          fits the view to the graph it starts with */}
      {fontLoaded && (
        <GraphComp key={layoutKey} graphRef={graphRef} graph={curvedGraph} events={events} options={options} onDrawEdge={onDrawEdge}>
          {onRemoveEdge && <HypothesisRemover graphRef={graphRef} edges={drawnExtraEdges} onRemove={onRemoveEdge} />}
        </GraphComp>
      )}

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
      {windows.length > 1 && <Button variant="outline-light" size="sm" className="close-all-popups" onClick={closeAll}>Close all</Button>}
    </>
  );
};
