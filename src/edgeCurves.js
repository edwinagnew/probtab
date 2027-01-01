// Curves the edges whose straight line would pass behind another node, where
// they'd look like they end at that node. vis-network draws the curves (as
// "curvedCW"/"curvedCCW" smooth edges); this picks, for each such edge, the
// gentlest curve that clears every other node.

const CLEARANCE = 8; // gap to keep from other nodes
const ROUNDNESSES = [0.15, 0.25, 0.35, 0.5, 0.7];
const SAMPLES = 30;

// vis-network's control point for a curvedCW or curvedCCW edge with the given roundness
// (as in its BezierEdgeStatic._getViaCoordinates)
export function curveControlPoint(from, to, { type, roundness }) {
  const [dx, dy] = [to.x - from.x, from.y - to.y];
  const reach = (roundness * 0.5 + 0.5) * Math.hypot(dx, dy);
  const turn = type === "curvedCW" ? roundness * 0.5 + 0.5 : -roundness * 0.5 + 0.5;
  const angle = Math.atan2(dy, dx) + turn * Math.PI;
  return { x: from.x + reach * Math.sin(angle), y: from.y + reach * Math.cos(angle) };
}

// the middle of the edge from `from` to `to`, curved by `curve` if it's given, as vis-network draws it
export function edgeMidpoint(from, to, curve) {
  if (!curve) return { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
  const via = curveControlPoint(from, to, curve);
  return { x: (from.x + 2 * via.x + to.x) / 4, y: (from.y + 2 * via.y + to.y) / 4 };
}

const along = (from, via, to, t) => ({
  x: (1 - t) ** 2 * from.x + 2 * (1 - t) * t * via.x + t ** 2 * to.x,
  y: (1 - t) ** 2 * from.y + 2 * (1 - t) * t * via.y + t ** 2 * to.y,
});

const insideNode = (point, { centre, radii }) =>
  ((point.x - centre.x) / (radii.x + CLEARANCE)) ** 2 + ((point.y - centre.y) / (radii.y + CLEARANCE)) ** 2 < 1;

// whether the line from `from` to `to`, bent towards `via`, misses all `obstacles` ({centre, radii})
function clears(from, via, to, obstacles) {
  for (let i = 0; i <= SAMPLES; i++) {
    const point = along(from, via, to, i / SAMPLES);
    if (obstacles.some((obstacle) => insideNode(point, obstacle))) return false;
  }
  return true;
}

// the curve ({type, roundness}) for an edge, or null if it can stay straight (or no curve helps)
export function edgeCurve(from, to, obstacles) {
  const midpoint = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
  if (clears(from, midpoint, to, obstacles)) return null;
  for (const roundness of ROUNDNESSES) {
    for (const type of ["curvedCW", "curvedCCW"]) {
      const curve = { type, roundness };
      if (clears(from, curveControlPoint(from, to, curve), to, obstacles)) return curve;
    }
  }
  return null;
}

// edge id -> curve, for the straight edges between `nodes` (each with id and radii) at `positions` that need one
export function edgeCurves(nodes, edges, positions) {
  const curves = {};
  for (const edge of edges.filter((edge) => !edge.curve)) {
    const obstacles = nodes
      .filter((node) => node.id !== edge.from && node.id !== edge.to && positions[node.id])
      .map((node) => ({ centre: positions[node.id], radii: node.radii }));
    const curve = edgeCurve(positions[edge.from], positions[edge.to], obstacles);
    if (curve) curves[edge.id] = curve;
  }
  return curves;
}

const PARALLEL_CURVE = { type: "curvedCW", roundness: 0.2 };

// `edges`, with each edge that joins the same two nodes as an earlier one curved
// (and drawn curved by vis-network), so the two don't lie on top of each other
export function curveParallelEdges(edges) {
  const joined = new Set();
  return edges.map((edge) => {
    const pair = JSON.stringify([edge.from, edge.to].sort());
    const isParallel = joined.has(pair);
    joined.add(pair);
    return isParallel ? { ...edge, curve: PARALLEL_CURVE, smooth: { enabled: true, ...PARALLEL_CURVE } } : edge;
  });
}
