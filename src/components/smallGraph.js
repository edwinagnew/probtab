import React, { useId } from "react";

const SCALE = 60; // pixels per unit of the vertices' coordinates
const MARGIN = 10;
const LABEL_ROOM = 10; // extra margin when vertices are labelled
const RADIUS = 5;
const COLOURS = ["#e8590c", "#1c7ed6", "#37b24d"];
const EDGE = "#555555";
const BOLD = "#e8590c";

// an arrowhead whose tip touches the edge of the target vertex
const Arrowhead = ({ id, colour }) => (
  <marker id={id} viewBox="0 0 8 8" refX={8 + RADIUS} refY={4} markerWidth={8} markerHeight={8} markerUnits="userSpaceOnUse" orient="auto">
    <path d="M0,0 L8,4 L0,8 z" fill={colour} />
  </marker>
);

// A small drawing of a graph, for a problem's examples.
// graph: {vertices: [[x, y]], edges: [[i, j]], highlight?: [[i, j]] (drawn bold), colours?: [index into COLOURS, per vertex],
//         directed?: true (edges drawn i → j), labels?: [name, per vertex]}
export const SmallGraph = ({ graph }) => {
  const { vertices, edges, highlight = [], colours, directed = false, labels } = graph;
  const id = useId().replace(/:/g, ""); // for url(#…) references
  const sameEdge = ([a, b], [c, d]) => (a === c && b === d) || (!directed && a === d && b === c);
  const isHighlighted = (edge) => highlight.some((other) => sameEdge(edge, other));
  const margin = labels ? MARGIN + LABEL_ROOM : MARGIN;
  const at = ([x, y]) => [margin + x * SCALE, margin + y * SCALE];
  const width = 2 * margin + SCALE * Math.max(...vertices.map(([x]) => x));
  const height = 2 * margin + SCALE * Math.max(...vertices.map(([, y]) => y));

  return (
    <svg className="small-graph" width={width} height={height} role="img" aria-label="Example graph">
      {directed && (
        <defs>
          <Arrowhead id={`${id}-arrow`} colour={EDGE} />
          <Arrowhead id={`${id}-arrow-bold`} colour={BOLD} />
        </defs>
      )}
      {edges.map((edge) => {
        const [[x1, y1], [x2, y2]] = edge.map((i) => at(vertices[i]));
        const bold = isHighlighted(edge);
        const arrow = directed ? `url(#${id}-arrow${bold ? "-bold" : ""})` : undefined;
        return <line key={edge.join("-")} x1={x1} y1={y1} x2={x2} y2={y2} stroke={bold ? BOLD : EDGE} strokeWidth={bold ? 3 : 1.2} markerEnd={arrow} />;
      })}
      {vertices.map((vertex, i) => {
        const [x, y] = at(vertex);
        return <circle key={i} cx={x} cy={y} r={RADIUS} fill={colours ? COLOURS[colours[i]] : "#FFFFFF"} stroke="#000000" strokeWidth={1} />;
      })}
      {labels &&
        vertices.map((vertex, i) => {
          const [x, y] = at(vertex);
          return (
            <text key={i} x={x + RADIUS + 1} y={y - RADIUS - 1} fontSize={11} fill="#000000">
              {labels[i]}
            </text>
          );
        })}
    </svg>
  );
};
