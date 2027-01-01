// Removing hypotheses drawn as arrows on a graph: a small × at the middle of the arrow under the
// pointer, and Delete or Backspace for a selected arrow. It sits over the graph's canvas, in its container.

import React, { useCallback, useEffect, useRef, useState } from "react";

import { edgeMidpoint } from "../edgeCurves";

import "../styles/hypotheses_styles.css";

// how long the × stays once the pointer leaves its arrow, so that it can be reached
const GRACE_MS = 300;

const samePoint = (a, b) => Math.abs(a.x - b.x) < 0.5 && Math.abs(a.y - b.y) < 0.5;

// whether a key pressed in `target` is typing, rather than meant for the graph
const isTyping = (target) => Boolean(target.closest?.("input, textarea, select, [contenteditable]"));

// The edge among `edges` that the pointer is on, in the network in graphRef, and where its middle is
// in the canvas, followed as the graph pans and zooms: {edge, position}, or null.
// It lingers for GRACE_MS once the pointer leaves the edge, so that the pointer can move onto something
// of its own, such as a button: give it keep() for when the pointer comes onto it, and leave(event) for when it goes.
function useHoveredEdge(graphRef, edges) {
  const [hovered, setHovered] = useState(null);
  const edgesRef = useRef(edges);
  edgesRef.current = edges;
  const timer = useRef();

  const keep = useCallback(() => clearTimeout(timer.current), []);
  const release = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setHovered(null), GRACE_MS);
  }, []);

  useEffect(() => {
    const network = graphRef.current;
    // the edge with `id`, if it's one of `edges`, and where its middle is
    const locate = (id) => {
      const edge = edgesRef.current.find((candidate) => candidate.id === id);
      if (!edge) return null;
      return { edge, position: network.canvasToDOM(edgeMidpoint(network.getPosition(edge.from), network.getPosition(edge.to), edge.curve)) };
    };
    const hover = ({ edge }) => {
      const found = locate(edge);
      if (!found) return;
      keep();
      setHovered(found);
    };
    // after every redraw, as the graph may have moved, or the edge gone
    const follow = () => setHovered((current) => {
      if (!current) return current;
      const found = locate(current.edge.id);
      return found && samePoint(found.position, current.position) ? current : found;
    });

    network.on("hoverEdge", hover);
    network.on("blurEdge", release);
    network.on("afterDrawing", follow);
    return () => {
      network.off("hoverEdge", hover);
      network.off("blurEdge", release);
      network.off("afterDrawing", follow);
      clearTimeout(timer.current);
    };
  }, [graphRef, keep, release]);

  // leaving the × for the edge it's on: vis-network hasn't seen the pointer leave the edge, so it won't say it's back
  const leave = (event) => {
    const canvas = event.currentTarget.parentElement.getBoundingClientRect();
    const isBackOnEdge = graphRef.current.getEdgeAt({ x: event.clientX - canvas.left, y: event.clientY - canvas.top }) === hovered?.edge.id;
    if (!isBackOnEdge) release();
  };

  return { hovered, keep, leave, dismiss: () => setHovered(null) };
}

// Removes the edge among `edges` selected in the network in graphRef, with onRemove(edge), when Delete or Backspace is pressed
function useRemoveSelectedOnDelete(graphRef, edges, onRemove) {
  const latest = useRef();
  latest.current = { edges, onRemove };

  useEffect(() => {
    const removeSelected = (event) => {
      if ((event.key !== "Delete" && event.key !== "Backspace") || isTyping(event.target)) return;
      const selected = graphRef.current.getSelectedEdges();
      const edge = latest.current.edges.find(({ id }) => selected.includes(id));
      if (!edge) return;
      event.preventDefault();
      latest.current.onRemove(edge);
    };
    window.addEventListener("keydown", removeSelected);
    return () => window.removeEventListener("keydown", removeSelected);
  }, [graphRef]);
}

// For the hypotheses drawn as `edges` (vis-network edges, maybe with a curve) in the network in graphRef:
// onRemove(edge) is called to remove one. Goes in the graph's container, once the network is made.
export const HypothesisRemover = ({ graphRef, edges, onRemove }) => {
  const { hovered, keep, leave, dismiss } = useHoveredEdge(graphRef, edges);
  useRemoveSelectedOnDelete(graphRef, edges, onRemove);

  if (!hovered) return null;
  const remove = () => {
    onRemove(hovered.edge);
    dismiss();
  };
  return (
    <button className="hypothesis-remover" style={{ left: hovered.position.x, top: hovered.position.y }}
      title="Remove this hypothesis" aria-label="Remove this hypothesis" onMouseEnter={keep} onMouseLeave={leave} onClick={remove}>
      ×
    </button>
  );
};
