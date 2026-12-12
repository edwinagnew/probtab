// Lays out problemZones()' diagram (problems.js) as an Euler diagram: an ellipse for the zoomed-in class and one for
// each shape inside it, and every item (a class's name, its complete problems, a problem, a "+N more") in the region
// of its zone, that is, inside exactly the shapes it's known to be in. venn.js lays out circles whose overlaps have
// room for each zone's items, which are stretched into ellipses; the items are placed on a grid recording which
// shapes each point is inside, and checked once placed. Zones whose items don't fit are given more room, and the
// circles laid out again. A zone that still has no room isn't drawn, nor is a shape with no room for its name: its
// problems are left for listing elsewhere, as nothing may be drawn where it would claim something false.
// Hardness grows upwards: smaller classes sit low in those they're inside, and each class's name and complete
// problems at its top.

import { greedyLayout, venn } from "@upsetjs/venn.js";

const GAP = 8; // px between items
const INSET = 6; // px between an item and a line
const MIN_CELL = 5; // px: the finest the grid gets, and how far apart an item's edge is checked
const MAX_CELLS = 20000; // in the grid, for speed: big diagrams get coarser cells
const ROOM = 1.6; // the area a zone is given per item, as a multiple of the item's own
const STRETCH = 1.2; // each ellipse's width over its height
const GROWTH = 1.5; // how much more room a zone gets each time its items don't fit
const ROUNDS = 6; // how many times zones can be given more room
const COMPLETE_WIDTHS = [240, 160, 0]; // px a class's complete problems wrap at, tried in turn (0: one per row)
const CHIP_GAP = 6; // px between complete problems
const MARGIN = 2; // px around the outer ellipse
const ELBOW_ROOM = 0.6; // the least area a shape's own zone gets, as a multiple of the area of what else is in it
const NUDGES = 20; // how many times shapes can be moved into those they're known to be inside
const SINK = 0.75; // how much of the room below it inside others a shape is moved down by
const LEVEL = 20; // how much more keeping classes apart level counts than keeping smaller ones low

// The zoomed-in view laid out with the `shown` classes, but for any that can't be drawn truthfully alongside the
// others, which are left out: {diagram, undrawn, ...eulerLayout()}, with `diagram` from diagramOf(classes drawn).
// If venn.js can't lay out so many shapes at all, the last shown class is left out and it tries again.
export function layoutZoom(diagramOf, shown, sizes, isExpanded) {
  const layoutWith = (drawn) => {
    const diagram = diagramOf(drawn);
    const attempt = tryEulerLayout(diagram, sizes, isExpanded);
    if (!attempt) return layoutWith(drawn.slice(0, -1));
    const { misdrawn, ...layout } = attempt;
    if (misdrawn.length === 0) return { diagram, undrawn: shown.filter((name) => !drawn.includes(name)), ...layout };
    const names = misdrawn.flatMap((k) => diagram.shapes[k].names);
    return layoutWith(drawn.filter((name) => !names.includes(name)));
  };
  return layoutWith(shown);
}

// The diagram laid out: {width, height, ellipses, placed, unplaced, misdrawn}. `ellipses` ({cx, cy, rx, ry}) are
// the shapes' then the zoomed-in class's; `placed` the items, each with its centre (x, y); `unplaced` ({shapes,
// problems}) the problems with no room in their zone's region, with the indices of the shapes that zone is; and
// `misdrawn` the shapes that aren't inside those they're known to be inside, or have no room for their name, so no
// region of their own: drawn, they'd claim something false.
// `sizes` measures what's drawn ({problem(problem), names(names), more(count)}, each giving {width, height});
// `isExpanded(zone)` tells whether a zone's "+N more" has been clicked.
export function eulerLayout(diagram, sizes, isExpanded) {
  const items = diagramItems(diagram, sizes, isExpanded);
  const { circles, layout } = fitted(items, diagram.shapes, zoneRoom(items, diagram.shapes));
  const isUnnamed = (k) => layout.missing.some((item) => item.kind === "name" && item.shape === k);
  const isUnnested = (k) => !isNested(diagram.shapes, circles, k);
  const crowded = new Set(layout.missing.filter((item) => item.group !== undefined).map((item) => item.group));
  const unfitted = layout.missing.filter((item) => item.kind === "complete").map((item) => item.shape);
  return {
    width: layout.width,
    height: layout.height,
    ellipses: layout.ellipses,
    placed: layout.placed.filter((item) => !crowded.has(item.group)),
    unplaced: [...[...crowded].map((z) => zoneProblems(diagram.zones[z])), ...unfitted.map((k) => completeProblems(diagram, k))],
    misdrawn: diagram.shapes.flatMap((_, k) => (isUnnamed(k) || isUnnested(k) ? [k] : [])),
  };
}

// The circles, and the items placed around them. Where items don't fit, their zones are given more room, and
// where a shape doesn't fit inside those it's known to be in, so is the zone of where they meet; and the circles
// are laid out again, until all fit or ROUNDS are up.
function fitted(items, shapes, room, round = 0) {
  const within = shapes.map((shape) => shape.within);
  const band = items.filter((item) => item.atTop && item.shape === shapes.length).reduce((sum, item) => sum + item.height + GAP, INSET);
  const circles = headroom(sink(upright(nest(vennCircles(room, shapes.length + 1), within), within), within), band);
  const layout = placeItems(items, ellipsesFrom(circles));
  const unnested = shapes.flatMap((_, k) => (isNested(shapes, circles, k) ? [] : [ownZone(shapes, k) & ~(1 << k)]));
  if ((layout.missing.length === 0 && unnested.length === 0) || round === ROUNDS) return { circles, layout };
  const grown = new Map(room);
  for (const zone of new Set(layout.missing.map((item) => item.zone))) grown.set(zone, GROWTH * room.get(zone));
  for (const zone of new Set(unnested)) grown.set(zone, (room.get(zone) ?? 0) + (GROWTH - 1) * areaInside(room, zone));
  return fitted(items, shapes, grown, round + 1);
}

// whether the k-th shape's circle is inside those of all the shapes it's known to be inside
const isNested = (shapes, circles, k) => shapes[k].within.every((j) => isNestedIn(circles[k], circles[j]));

// --- what's drawn

// the zone of the points inside the shapes with indices `indices`, and no others, as a bitmask with the
// zoomed-in class's ellipse last
const zoneOf = (shapes, indices) => indices.reduce((mask, k) => mask | (1 << k), 1 << shapes.length);

// a shape's own zone: inside it and the shapes it's known to be inside
const ownZone = (shapes, k) => zoneOf(shapes, [k, ...shapes[k].within]);

// every item drawn, with its size and its zone: a bitmask of the ellipses it's inside, the zoomed-in class's last
function diagramItems({ outer, shapes, zones }, sizes, isExpanded) {
  const classes = [...shapes.map((shape, k) => ({ ...shape, zone: ownZone(shapes, k) })), { ...outer, zone: 1 << shapes.length }];
  const chip = (problem, zone, group) => ({ kind: "problem", problem, zone, group, ...sizes.problem(problem) });
  return [
    ...classes.map((shape, k) => ({ kind: "name", names: shape.names, shape: k, zone: shape.zone, atTop: true, ...sizes.names(shape.names) })),
    ...classes.flatMap((shape, k) =>
      shape.complete.length > 0 ? [{ kind: "complete", shape: k, zone: shape.zone, atTop: true, ...completeBlocks(shape.complete, sizes) }] : []
    ),
    ...zones.flatMap((zone, z) => {
      const mask = zoneOf(shapes, zone.shapes);
      const more = isExpanded(zone)
        ? zone.more.map((problem) => chip(problem, mask, z))
        : zone.more.length > 0 ? [{ kind: "more", problems: zone.more, zone: mask, group: z, ...sizes.more(zone.more.length) }] : [];
      return [...zone.problems.map((problem) => chip(problem, mask, z)), ...more];
    }),
  ];
}

// a class's complete problems, laid out each way they can be, the widest first: {...widest, blocks}
function completeBlocks(problems, sizes) {
  const blocks = COMPLETE_WIDTHS.map((width) => completeBlock(problems, width, sizes));
  return { ...blocks[0], blocks };
}

// a class's complete problems, wrapped at `maxWidth` into centred rows, each with its centre relative to the
// block's top left corner: {width, height, chips}
function completeBlock(problems, maxWidth, sizes) {
  const chips = problems.map((problem) => ({ problem, ...sizes.problem(problem) }));
  const rowWidth = (row) => row.reduce((width, chip) => width + chip.width, CHIP_GAP * (row.length - 1));
  const rows = [];
  for (const chip of chips) {
    const row = rows.at(-1);
    if (row && rowWidth([...row, chip]) <= maxWidth) row.push(chip);
    else rows.push([chip]);
  }
  const width = Math.max(...rows.map(rowWidth));
  const placed = [];
  let y = 0;
  for (const row of rows) {
    const height = Math.max(...row.map((chip) => chip.height));
    let x = (width - rowWidth(row)) / 2;
    for (const chip of row) {
      placed.push({ problem: chip.problem, x: x + chip.width / 2, y: y + height / 2 });
      x += chip.width + CHIP_GAP;
    }
    y += height;
  }
  return { width, height: y, chips: placed };
}

// the problems of a zone, all unplaced if any are
const zoneProblems = (zone) => ({ shapes: zone.shapes, problems: [...zone.problems, ...zone.more] });

// the complete problems of the k-th class, the zoomed-in one last, unplaced
function completeProblems({ outer, shapes }, k) {
  const shape = shapes[k] ?? outer;
  return { shapes: shape === outer ? [] : [k, ...shape.within], problems: shape.complete };
}

// --- the circles

// The area each zone (bitmask) should have: room for its items, and for a shape's own zone, or that of two
// overlapping shapes, some in proportion to what else is inside it too, as a crescent or lens with only as much
// area as its items need can still be too thin to hold them.
function zoneRoom(items, shapes) {
  const ids = [...Array(shapes.length + 1).keys()];
  const own = [...shapes.map((_, k) => ownZone(shapes, k)), zoneOf(shapes, [])];
  const room = new Map();
  for (const item of items) room.set(item.zone, (room.get(item.zone) ?? 0) + ROOM * (item.width + GAP) * (item.height + GAP));
  const pairs = ids.flatMap((k) => ids.slice(k + 1).map((l) => own[k] | own[l]));
  const shared = pairs.filter((mask) => !own.includes(mask) && areaInside(room, mask) > 0);
  const elbowRoom = [...new Set([...own, ...shared])].map((mask) => [mask, ELBOW_ROOM * (areaInside(room, mask) - (room.get(mask) ?? 0))]);
  for (const [mask, size] of elbowRoom) room.set(mask, Math.max(room.get(mask) ?? 0, size));
  return room;
}

// the area of the zones in `room` inside all the ellipses in `mask`
const areaInside = (room, mask) => [...room].reduce((sum, [zone, size]) => ((zone & mask) === mask ? sum + size : sum), 0);

// eulerLayout(), or null where venn.js fails, as its numerical solver can with many shapes (it throws strings)
function tryEulerLayout(diagram, sizes, isExpanded) {
  if (diagram.shapes.length === 0) return eulerLayout(diagram, sizes, isExpanded);
  try {
    return eulerLayout(diagram, sizes, isExpanded);
  } catch (error) {
    console.warn("Couldn't lay out the zoomed-in view with every class shown:", error);
    return null;
  }
}

// circles for the shapes then the zoomed-in class, {x, y, radius}, laid out by venn.js from the area each should
// have and each pair should share: the room of the zones inside them
function vennCircles(room, count) {
  const ids = [...Array(count).keys()];
  const areas = [
    ...ids.map((k) => ({ sets: [String(k)], size: areaInside(room, 1 << k) })),
    ...ids.flatMap((k) => ids.slice(k + 1).map((l) => ({ sets: [String(k), String(l)], size: areaInside(room, (1 << k) | (1 << l)) }))),
  ];
  const circles = venn(areas, { initialLayout: greedyLayout }); // greedy, as venn.js's other start is random
  return ids.map((k) => circles[k]);
}

// The circles with each shape moved (with the shapes inside it) into those it's known to be inside, where the
// layout left it sticking out, and the zoomed-in class's (the last) grown to hold them all.
function nest(circles, within) {
  const result = circles.map((circle) => ({ ...circle }));
  const shapes = result.slice(0, -1);
  for (let nudge = 0; nudge < NUDGES; nudge++) {
    let moved = false;
    shapes.forEach((inner, k) =>
      within[k].forEach((j) => {
        const outer = shapes[j];
        const d = Math.hypot(inner.x - outer.x, inner.y - outer.y);
        const excess = d + inner.radius + INSET - outer.radius;
        if (excess <= 0.01 || d === 0) return;
        const [dx, dy] = [((outer.x - inner.x) / d) * excess, ((outer.y - inner.y) / d) * excess];
        shapes.forEach((shape, l) => {
          if (l === k || within[l].includes(k)) Object.assign(shape, { x: shape.x + dx, y: shape.y + dy });
        });
        moved = true;
      })
    );
    if (!moved) break;
  }
  const outer = result.at(-1);
  outer.radius = Math.max(outer.radius, ...shapes.map((shape) => Math.hypot(shape.x - outer.x, shape.y - outer.y) + shape.radius + 2 * INSET));
  return result;
}

// whether neither of the k-th and l-th shapes is known to be inside the other
const isApart = (within, k, l) => k !== l && !within[k].includes(l) && !within[l].includes(k);

// The circles turned about the zoomed-in class's centre, to the nearest degree, so that shapes lie as far below the
// centres of those they're inside (the zoomed-in class's included), and their tops as level with those of shapes
// they're apart from as can be: the harder of two classes is drawn higher only where it's known to be harder.
function upright(circles, within) {
  const [outer, shapes] = [circles.at(-1), circles.slice(0, -1)];
  const offset = (a, b) => [a.x - b.x, a.y - b.y];
  const below = shapes.flatMap((shape, k) => [...within[k].map((j) => circles[j]), outer].map((other) => offset(shape, other)));
  const apart = shapes.flatMap((shape, k) => shapes.flatMap((other, l) => (l > k && isApart(within, k, l) ? [[shape, other]] : [])));
  const score = (angle) => {
    const turnedY = ([x, y]) => x * Math.sin(angle) + y * Math.cos(angle);
    const unevenness = apart.reduce((sum, [a, b]) => sum + Math.abs(turnedY(offset(a, b)) - (a.radius - b.radius)), 0);
    return below.reduce((sum, v) => sum + turnedY(v), 0) - LEVEL * unevenness;
  };
  const angle = sortBy([...Array(360).keys()].map((degrees) => (degrees * Math.PI) / 180), (angle) => -score(angle))[0];
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  return circles.map((circle) => {
    const [x, y] = offset(circle, outer);
    return { ...circle, x: outer.x + x * cos - y * sin, y: outer.y + x * sin + y * cos };
  });
}

// The circles with each cluster of shapes overlapping without either known to be inside the other moved down, with
// the shapes inside them, by SINK of the room below it: staying INSET inside the shapes they're inside, and clear of
// those they're apart from. Outermost first.
function sink(circles, within) {
  const result = circles.map((circle) => ({ ...circle }));
  const [outer, shapes] = [result.at(-1), result.slice(0, -1)];
  const ids = [...shapes.keys()];
  const clusters = connected(ids, (k, l) => isApart(within, k, l) && overlaps(shapes[k], shapes[l]));
  for (const cluster of sortBy(clusters, (cluster) => Math.min(...cluster.map((k) => within[k].length)))) {
    const moving = ids.filter((l) => cluster.some((k) => l === k || within[l].includes(k)));
    const still = ids.filter((l) => !moving.includes(l));
    const roomFrom = (m, l) => (within[m].includes(l) ? roomBelow(shapes[m], shapes[l]) : overlaps(shapes[m], shapes[l]) ? 0 : roomAbove(shapes[m], shapes[l]));
    const room = Math.min(...moving.flatMap((m) => [roomBelow(shapes[m], outer), ...still.map((l) => roomFrom(m, l))]));
    for (const m of moving) shapes[m].y += SINK * room;
  }
  return result;
}

// The circles with the zoomed-in class's (the last) grown upwards, its bottom kept, where there aren't `band` px
// (once stretched) between its top and the shapes inside it, for its name and complete problems.
function headroom(circles, band) {
  const outer = circles.at(-1);
  const top = Math.min(...circles.slice(0, -1).map((circle) => circle.y - circle.radius));
  const lack = band * Math.sqrt(STRETCH) - (top - (outer.y - outer.radius));
  return lack <= 0 ? circles : [...circles.slice(0, -1), { ...outer, y: outer.y - lack / 2, radius: outer.radius + lack / 2 }];
}

// how far circle `inner` can move down and stay INSET inside circle `outer`
function roomBelow(inner, outer) {
  const reach = outer.radius - inner.radius - INSET;
  const dx = inner.x - outer.x;
  return reach <= Math.abs(dx) ? 0 : Math.max(0, outer.y - inner.y + Math.sqrt(reach ** 2 - dx ** 2));
}

// how far circle `circle` can move down and stay INSET clear of circle `other`, outside it
function roomAbove(circle, other) {
  const reach = circle.radius + other.radius + INSET;
  const dx = circle.x - other.x;
  if (reach <= Math.abs(dx) || circle.y > other.y) return Infinity;
  return Math.max(0, other.y - circle.y - Math.sqrt(reach ** 2 - dx ** 2));
}

const overlaps = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) < a.radius + b.radius;

// whether circle `inner` is inside circle `outer`
const isNestedIn = (inner, outer) => Math.hypot(inner.x - outer.x, inner.y - outer.y) + inner.radius <= outer.radius + 0.01;

// the circles stretched into ellipses of the same area, in a box whose top left corner is (0, 0)
function ellipsesFrom(circles) {
  const [sx, sy] = [Math.sqrt(STRETCH), 1 / Math.sqrt(STRETCH)];
  const outer = circles.at(-1);
  return circles.map(({ x, y, radius }) => ({
    cx: (x - outer.x + outer.radius) * sx + MARGIN,
    cy: (y - outer.y + outer.radius) * sy + MARGIN,
    rx: radius * sx,
    ry: radius * sy,
  }));
}

// --- placing the items

const bottomOf = (item) => item.y + item.height / 2;

const isInside = (x, y, { cx, cy, rx, ry }) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1;

// the ellipses a point is inside, as a bitmask
const zoneAt = (ellipses, x, y) => ellipses.reduce((mask, ellipse, k) => (isInside(x, y, ellipse) ? mask | (1 << k) : mask), 0);

// Each item placed in its zone's region, clear of the others: the names and complete problems at the top of
// their shapes, then each zone's items around the middle of what's left of its region.
function placeItems(items, ellipses) {
  const outer = ellipses.at(-1);
  const grid = zoneGrid(ellipses, 2 * outer.rx + 2 * MARGIN, 2 * outer.ry + 2 * MARGIN);
  const placed = [];
  const missing = [];
  // the item at the first candidate cell where it fits with its top no higher than `top`; of its blocks, the one
  // whose bottom is then highest
  const place = (item, candidates, top = 0) => {
    const fitting = (item.blocks?.map((block) => ({ ...item, ...block })) ?? [item]).flatMap((variant) => {
      const isClear = (cell) => grid.centre(cell).y - variant.height / 2 >= top && fits(grid, variant, cell);
      const cell = candidates.find((cell) => isClear(cell) && liesInZone(variant, grid.centre(cell), ellipses));
      return cell === undefined ? [] : [{ ...variant, ...grid.centre(cell), cell }];
    });
    if (fitting.length === 0) {
      missing.push(item);
      return;
    }
    const { cell, ...best } = fitting.reduce((highest, next) => (bottomOf(next) < bottomOf(highest) ? next : highest));
    take(grid, best, cell);
    placed.push(best);
  };
  // where the k-th shape's name ends, once placed: its complete problems go under it
  const nameBottom = (k) => bottomOf(placed.find((item) => item.kind === "name" && item.shape === k) ?? { y: 0, height: 0 });
  for (const item of items.filter((item) => item.atTop)) {
    const { cx } = ellipses[item.shape];
    const rows = groupBy(grid.cells(item.zone), (cell) => Math.floor(cell / grid.cols));
    const candidates = rows.flatMap((row) => sortBy(row, (cell) => Math.abs(grid.centre(cell).x - cx)));
    place(item, candidates, item.kind === "complete" ? nameBottom(item.shape) : 0);
  }
  const clearance = clearances(grid);
  for (const group of groupBy(items.filter((item) => !item.atTop), (item) => item.group)) {
    const cells = grid.cells(group[0].zone);
    const middle = grid.centre(cells.reduce((best, cell) => (clearance[cell] > clearance[best] ? cell : best), cells[0]));
    const byDistance = sortBy(cells, (cell) => {
      const { x, y } = grid.centre(cell);
      return (x - middle.x) ** 2 + (2 * (y - middle.y)) ** 2; // closer above and below, for rows
    });
    for (const item of group) place(item, byDistance);
  }
  return { width: grid.width, height: grid.height, ellipses, placed, missing, hasRegion: (zone) => grid.cells(zone).length > 0 };
}

// Square cells, numbered row by row: which ellipses each one's centre is inside (as a bitmask), and
// which ones items have taken.
function zoneGrid(ellipses, width, height) {
  const size = Math.max(MIN_CELL, Math.sqrt((width * height) / MAX_CELLS));
  const [cols, rows] = [Math.ceil(width / size), Math.ceil(height / size)];
  const zones = new Int32Array(cols * rows);
  ellipses.forEach(({ cx, cy, rx, ry }, k) => {
    for (let row = Math.max(0, Math.floor((cy - ry) / size)); row < Math.min(rows, Math.ceil((cy + ry) / size)); row++) {
      const dy = ((row + 0.5) * size - cy) / ry;
      if (dy * dy >= 1) continue;
      const halfWidth = rx * Math.sqrt(1 - dy * dy);
      const first = Math.max(0, Math.floor((cx - halfWidth) / size - 0.5) + 1);
      const last = Math.min(cols - 1, Math.ceil((cx + halfWidth) / size - 0.5) - 1);
      for (let col = first; col <= last; col++) zones[row * cols + col] |= 1 << k;
    }
  });
  const cellsOf = new Map();
  zones.forEach((zone, cell) => {
    if (!cellsOf.has(zone)) cellsOf.set(zone, []);
    cellsOf.get(zone).push(cell);
  });
  return {
    width, height, size, cols, rows, zones,
    taken: new Uint8Array(cols * rows),
    cells: (zone) => cellsOf.get(zone) ?? [],
    centre: (cell) => ({ x: ((cell % cols) + 0.5) * size, y: (Math.floor(cell / cols) + 0.5) * size }),
  };
}

// whether `test` holds for every cell on the grid within `pad` of an item centred on `cell`
function everyCellUnder(grid, item, cell, pad, test) {
  const { x, y } = grid.centre(cell);
  const [firstCol, lastCol] = [Math.floor((x - item.width / 2 - pad) / grid.size), Math.floor((x + item.width / 2 + pad) / grid.size)];
  const [firstRow, lastRow] = [Math.floor((y - item.height / 2 - pad) / grid.size), Math.floor((y + item.height / 2 + pad) / grid.size)];
  for (let row = Math.max(0, firstRow); row <= Math.min(grid.rows - 1, lastRow); row++) {
    for (let col = Math.max(0, firstCol); col <= Math.min(grid.cols - 1, lastCol); col++) if (!test(row * grid.cols + col)) return false;
  }
  return true;
}

const fits = (grid, item, cell) =>
  everyCellUnder(grid, item, cell, INSET, (other) => grid.zones[other] === item.zone) &&
  everyCellUnder(grid, item, cell, 0, (other) => !grid.taken[other]);

const take = (grid, item, cell) => everyCellUnder(grid, item, cell, GAP, (other) => (grid.taken[other] = 1));

// each cell's distance, in cells, from the nearest cell of another zone or taken (breadth first from those)
function clearances({ cols, rows, zones, taken }) {
  const distance = new Int32Array(cols * rows).fill(-1);
  const queue = new Int32Array(cols * rows);
  let [head, tail] = [0, 0];
  const isEdge = (cell, col, row) =>
    taken[cell] || col === 0 || row === 0 || col === cols - 1 || row === rows - 1 ||
    zones[cell - 1] !== zones[cell] || zones[cell + 1] !== zones[cell] ||
    zones[cell - cols] !== zones[cell] || zones[cell + cols] !== zones[cell];
  for (let cell = 0; cell < cols * rows; cell++) {
    if (isEdge(cell, cell % cols, Math.floor(cell / cols))) {
      distance[cell] = 0;
      queue[tail++] = cell;
    }
  }
  const visit = (other, from) => {
    if (distance[other] < 0) {
      distance[other] = distance[from] + 1;
      queue[tail++] = other;
    }
  };
  while (head < tail) {
    const cell = queue[head++];
    const [col, row] = [cell % cols, Math.floor(cell / cols)];
    if (col > 0) visit(cell - 1, cell);
    if (col < cols - 1) visit(cell + 1, cell);
    if (row > 0) visit(cell - cols, cell);
    if (row < rows - 1) visit(cell + cols, cell);
  }
  return distance;
}

// The check that an item centred on (x, y) lies wholly in its zone's region, from the ellipses themselves rather
// than the grid: at points every few px around its edge, and its centre.
function liesInZone(item, { x, y }, ellipses) {
  const [left, top] = [x - item.width / 2, y - item.height / 2];
  const steps = (length) => [...Array(Math.ceil(length / MIN_CELL) + 1).keys()].map((i) => Math.min(i * MIN_CELL, length));
  const points = [
    [x, y],
    ...steps(item.width).flatMap((dx) => [[left + dx, top], [left + dx, top + item.height]]),
    ...steps(item.height).flatMap((dy) => [[left, top + dy], [left + item.width, top + dy]]),
  ];
  return points.every(([px, py]) => zoneAt(ellipses, px, py) === item.zone);
}

const sortBy = (items, key) => items.map((item) => [key(item), item]).sort((a, b) => a[0] - b[0]).map(([, item]) => item);

// the items in groups linked, directly or through others in the group, by `isLinked`
function connected(items, isLinked) {
  let groups = [];
  for (const item of items) {
    const linked = groups.filter((group) => group.some((other) => isLinked(item, other)));
    groups = [...groups.filter((group) => !linked.includes(group)), [item, ...linked.flat()]];
  }
  return groups;
}

// the items in groups with the same key, in order of each group's first item
function groupBy(items, key) {
  const groups = new Map();
  for (const item of items) {
    const k = key(item);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(item);
  }
  return [...groups.values()];
}
