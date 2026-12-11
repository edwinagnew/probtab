import React from "react";

const SCALE = 60; // pixels per unit of the vertices' coordinates
const MARGIN = 10;
const COLOURS = ["#e8590c", "#1c7ed6", "#37b24d"];

// A small drawing of a graph, for a problem's examples.
// graph: {vertices: [[x, y]], edges: [[i, j]], highlight?: [[i, j]] (drawn bold), colours?: [index into COLOURS, per vertex]}
export const SmallGraph = ({ graph }) => {
  const { vertices, edges, highlight = [], colours } = graph;
  const isHighlighted = ([a, b]) => highlight.some(([c, d]) => (a === c && b === d) || (a === d && b === c));
  const at = ([x, y]) => [MARGIN + x * SCALE, MARGIN + y * SCALE];
  const width = 2 * MARGIN + SCALE * Math.max(...vertices.map(([x]) => x));
  const height = 2 * MARGIN + SCALE * Math.max(...vertices.map(([, y]) => y));

  return (
    <svg className="small-graph" width={width} height={height} role="img" aria-label="Example graph">
      {edges.map((edge) => {
        const [[x1, y1], [x2, y2]] = edge.map((i) => at(vertices[i]));
        const bold = isHighlighted(edge);
        return <line key={edge.join("-")} x1={x1} y1={y1} x2={x2} y2={y2} stroke={bold ? "#e8590c" : "#555555"} strokeWidth={bold ? 3 : 1.2} />;
      })}
      {vertices.map((vertex, i) => {
        const [x, y] = at(vertex);
        return <circle key={i} cx={x} cy={y} r={5} fill={colours ? COLOURS[colours[i]] : "#FFFFFF"} stroke="#000000" strokeWidth={1} />;
      })}
    </svg>
  );
};
