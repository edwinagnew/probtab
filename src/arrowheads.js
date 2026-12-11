// Open, chalk-style arrowheads, drawn over the graph. vis-network's own arrowheads
// are filled, and its image arrowheads leave the line poking out past the tip.
// Lines run between node centres (nodes cover the ends), so each arrowhead goes
// where its line meets the edge of the node's ellipse.

const LENGTH = 10;
const SPREAD = Math.PI / 5.5; // angle between each side of the arrowhead and the line
const LINE_WIDTH = 1.4;

// Draws the arrowheads of `edges` (each with from, to, color, and arrowEnds: "to" and/or "from")
// between `nodes` (each with id and the radii of its ellipse).
export function drawArrowheads(ctx, network, nodes, edges) {
  const radii = new Map(nodes.map((node) => [node.id, node.radii]));
  for (const edge of edges) {
    for (const end of edge.arrowEnds ?? []) {
      const [tail, head] = end === "to" ? [edge.from, edge.to] : [edge.to, edge.from];
      drawArrowhead(ctx, network.getPosition(tail), network.getPosition(head), radii.get(head), edge.color);
    }
  }
}

function drawArrowhead(ctx, tail, centre, radii, colour) {
  const [dx, dy] = [tail.x - centre.x, tail.y - centre.y];
  const t = 1 / Math.hypot(dx / radii.x, dy / radii.y); // fraction of the way to the tail where the line leaves the ellipse
  const tip = { x: centre.x + t * dx, y: centre.y + t * dy };
  const back = Math.atan2(dy, dx); // direction from the tip back along the line

  ctx.beginPath();
  for (const side of [-1, 1]) {
    ctx.moveTo(tip.x + LENGTH * Math.cos(back + side * SPREAD), tip.y + LENGTH * Math.sin(back + side * SPREAD));
    ctx.lineTo(tip.x, tip.y);
  }
  ctx.strokeStyle = colour;
  ctx.lineWidth = LINE_WIDTH;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke();
}
