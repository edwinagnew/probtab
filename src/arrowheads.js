// Open, chalk-style arrowheads, drawn over the graph. vis-network's own arrowheads
// are filled, and its image arrowheads leave the line poking out past the tip.
// Lines run between node centres (nodes cover the ends), so each arrowhead goes
// where its line meets the edge of the node's ellipse, pointing along the line
// (for a curved edge, along the tangent at its end, which heads to the curve's control point).
// Edges marked `slashed` (exclusions, ⊄) also get a slanted stroke across their middle, and those marked
// `isStrict` (inclusions known to be strict, ⊊) a small tick square across it.

import { curveControlPoint, edgeMidpoint } from "./edgeCurves";

const LENGTH = 10;
const SPREAD = Math.PI / 5.5; // angle between each side of the arrowhead and the line
const LINE_WIDTH = 1.4;
const SLASH_LENGTH = 14;
const SLASH_TILT = Math.PI / 3; // angle between the slash and the line, as in ⊄
const TICK_LENGTH = 7; // a strict inclusion's tick, square across the line

// Draws the arrowheads of `edges` (each with from, to, color, arrowEnds: "to" and/or "from", and maybe a curve)
// between `nodes` (each with id and the radii of its ellipse). Edges with an end that isn't among `nodes` are skipped.
export function drawArrowheads(ctx, network, nodes, edges) {
  const radii = new Map(nodes.map((node) => [node.id, node.radii]));
  for (const edge of edges) {
    if (!radii.has(edge.from) || !radii.has(edge.to)) continue;
    for (const end of edge.arrowEnds ?? []) {
      const [tail, head] = end === "to" ? [edge.from, edge.to] : [edge.to, edge.from];
      const [from, to] = [network.getPosition(edge.from), network.getPosition(edge.to)];
      const approach = edge.curve ? curveControlPoint(from, to, edge.curve) : network.getPosition(tail);
      drawArrowhead(ctx, approach, network.getPosition(head), radii.get(head), edge.color);
    }
  }
}

// Draws the mark across the middle of each slashed or strict edge in `edges`, as drawArrowheads does arrowheads.
export function drawEdgeMarks(ctx, network, nodes, edges) {
  const drawn = new Set(nodes.map((node) => node.id));
  for (const edge of edges) {
    if (!(edge.slashed || edge.isStrict) || !drawn.has(edge.from) || !drawn.has(edge.to)) continue;
    const [from, to] = [network.getPosition(edge.from), network.getPosition(edge.to)];
    const [length, tilt] = edge.slashed ? [SLASH_LENGTH, SLASH_TILT] : [TICK_LENGTH, Math.PI / 2];
    drawCrossing(ctx, edgeMidpoint(from, to, edge.curve), from, to, length, tilt, edge.color);
  }
}

// a stroke of `length` through `middle`, the middle of the line from `from` to `to`, at `tilt` to it
// (halfway along a curve, it runs parallel to its chord, so the stroke is tilted from the chord)
function drawCrossing(ctx, middle, from, to, length, tilt, colour) {
  const angle = Math.atan2(to.y - from.y, to.x - from.x) + tilt;
  const [dx, dy] = [(length / 2) * Math.cos(angle), (length / 2) * Math.sin(angle)];

  ctx.beginPath();
  ctx.moveTo(middle.x - dx, middle.y - dy);
  ctx.lineTo(middle.x + dx, middle.y + dy);
  stroke(ctx, colour);
}

// an arrowhead where the line from `tail` meets the ellipse around `centre`
function drawArrowhead(ctx, tail, centre, radii, colour) {
  const [dx, dy] = [tail.x - centre.x, tail.y - centre.y];
  const t = 1 / Math.hypot(dx / radii.x, dy / radii.y); // fraction of the way to the tail where the line leaves the ellipse
  const tip = { x: centre.x + t * dx, y: centre.y + t * dy };
  const back = Math.atan2(dy, dx); // direction from the tip back along the line

  drawChevron(ctx, tip, back, colour);
}

// the two strokes of an arrowhead pointing at `tip`, from the direction `back`
function drawChevron(ctx, tip, back, colour) {
  ctx.beginPath();
  for (const side of [-1, 1]) {
    ctx.moveTo(tip.x + LENGTH * Math.cos(back + side * SPREAD), tip.y + LENGTH * Math.sin(back + side * SPREAD));
    ctx.lineTo(tip.x, tip.y);
  }
  stroke(ctx, colour);
}

function stroke(ctx, colour) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = LINE_WIDTH;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke();
}
