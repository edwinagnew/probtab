// Equal classes (e.g. PSPACE = IP) would make cycles in the inclusion graph,
// which the recursive path search in utils.js can't handle. So before the
// search runs, each set of equal classes is contracted into a single group,
// and a group is drawn as one node labelled with its ticked members.
//
// Everything about how equalities are handled lives here, so the design can be
// swapped out without touching the search itself.

// Maps every class to the id of its group of equal classes. A group's id is
// its first member in `classNames` order, so unrelated classes keep their name.
export function groupEqualClasses(classNames, equalities) {
  const parent = new Map(classNames.map((name) => [name, name]));
  const find = (name) => {
    if (!parent.has(name)) parent.set(name, name);
    while (parent.get(name) !== name) name = parent.get(name);
    return name;
  };
  const rank = new Map(classNames.map((name, i) => [name, i]));
  const earlier = (a, b) => (rank.get(a) ?? Infinity) <= (rank.get(b) ?? Infinity);

  for (const { classes: [a, b] } of equalities) {
    const [rootA, rootB] = [find(a), find(b)];
    if (rootA === rootB) continue;
    if (earlier(rootA, rootB)) parent.set(rootB, rootA);
    else parent.set(rootA, rootB);
  }

  return new Map([...parent.keys()].map((name) => [name, find(name)]));
}

// Rewrites weighted connectivities (class -> outgoing edges) to run between
// groups. Edges inside a group are dropped; `original` keeps the real edge.
export function contractConnectivities(connectivities, groupOf) {
  const contracted = {};
  for (const edges of Object.values(connectivities)) {
    for (const edge of edges) {
      const [from, to] = [groupOf.get(edge.from), groupOf.get(edge.to)];
      if (from === to) continue;
      (contracted[from] ??= []).push({ ...edge, from, to, original: edge });
    }
  }
  return contracted;
}

// Groups the ticked classes: group id -> its ticked members, in the given order.
export function tickedGroups(tickedClasses, groupOf) {
  const groups = new Map();
  for (const name of tickedClasses) {
    const id = groupOf.get(name) ?? name;
    groups.set(id, [...(groups.get(id) ?? []), name]);
  }
  return groups;
}

// Turns a path found in the contracted graph back into real edges, adding the
// equality steps it silently crossed: between consecutive edges, and from/to
// the displayed members at either end.
export function expandPath(path, fromMembers, toMembers, equalities) {
  const steps = [];
  let at = fromMembers.includes(path[0].original.from) ? path[0].original.from : fromMembers[0];
  for (const { original } of path) {
    steps.push(...equalitySteps(at, original.from, equalities), original);
    at = original.to;
  }
  const end = toMembers.includes(at) ? at : toMembers[0];
  steps.push(...equalitySteps(at, end, equalities));
  return steps;
}

// Shortest chain of equalities linking two equal classes, as path steps.
function equalitySteps(start, goal, equalities) {
  const chains = new Map([[start, []]]);
  const queue = [start];
  while (queue.length > 0) {
    const name = queue.shift();
    if (name === goal) return chains.get(name);
    for (const equality of equalities) {
      const [a, b] = equality.classes;
      const next = name === a ? b : name === b ? a : null;
      if (next === null || chains.has(next)) continue;
      chains.set(next, [...chains.get(name), { ...equality, from: name, to: next, isEquality: true }]);
      queue.push(next);
    }
  }
  throw new Error(`${start} and ${goal} are not known to be equal`);
}
