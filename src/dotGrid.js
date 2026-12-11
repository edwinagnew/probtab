// Draws a grid of small dots behind the graph, moving and zooming with it.

const SPACING = 36; // between dots, in graph units
const MIN_SCREEN_SPACING = 18; // dots closer than this on screen are thinned out
const RADIUS = 1.2; // in screen pixels
const COLOUR = "rgba(0, 0, 0, 0.13)";

// handler for vis-network's beforeDrawing event
export const dotGridDrawer = (graphRef) => (ctx) => {
  const network = graphRef.current;
  if (!network) return;
  const scale = network.getScale();
  let spacing = SPACING;
  while (spacing * scale < MIN_SCREEN_SPACING) spacing *= 2;

  const { width, height } = ctx.canvas.getBoundingClientRect();
  const topLeft = network.DOMtoCanvas({ x: 0, y: 0 });
  const bottomRight = network.DOMtoCanvas({ x: width, y: height });
  const radius = RADIUS / scale;

  ctx.fillStyle = COLOUR;
  ctx.beginPath();
  for (let x = Math.floor(topLeft.x / spacing) * spacing; x <= bottomRight.x; x += spacing) {
    for (let y = Math.floor(topLeft.y / spacing) * spacing; y <= bottomRight.y; y += spacing) {
      ctx.moveTo(x + radius, y);
      ctx.arc(x, y, radius, 0, 2 * Math.PI);
    }
  }
  ctx.fill();
};
