import { reachability, groupMutualInclusions, cheapestPath } from "./relations";

// The edges to draw between the ticked classes, given every inclusion that
// holds. Ticked classes that are equal are chained with "=" edges. Between
// groups of equal classes, an edge is drawn for each inclusion with no ticked
// class strictly between, from one group's first ticked member to the other's.
// Each edge carries the cheapest path of inclusions explaining it.
export function graphEdges(classNames, tickedClasses, inclusions) {
  const groups = tickedGroups(classNames, tickedClasses, inclusions);

  const equalityEdges = groups.flatMap((members) =>
    members.slice(1).map((name, i) => equalityEdge(members[i], name, inclusions))
  );

  const representatives = groups.map((members) => members[0]);
  const inclusionEdges = coveringPairs(representatives, reachability(inclusions)).map(([start, end]) =>
    describeEdge(start, end, cheapestPath(start, end, inclusions), false)
  );

  return [...equalityEdges, ...inclusionEdges];
}

// The ticked classes in groups of equal classes, each in `tickedClasses` order.
function tickedGroups(classNames, tickedClasses, inclusions) {
  const groupOf = groupMutualInclusions(classNames, inclusions);
  const groups = new Map();
  for (const name of tickedClasses) {
    const id = groupOf.get(name);
    groups.set(id, [...(groups.get(id) ?? []), name]);
  }
  return [...groups.values()];
}

// The pairs [a, b] of `classes` (no two equal) with a ⊆ b and none of the
// others between them: the transitive reduction of inclusion among them.
function coveringPairs(classes, holds) {
  const below = (a, b) => a !== b && holds(a, b);
  return classes.flatMap((a) =>
    classes.filter((b) => below(a, b) && !classes.some((m) => below(a, m) && below(m, b))).map((b) => [a, b])
  );
}

function equalityEdge(a, b, inclusions) {
  const there = cheapestPath(a, b, inclusions);
  const back = there.every((step) => step.isEquality) ? [] : cheapestPath(b, a, inclusions);
  return describeEdge(a, b, [...there, ...back], true);
}

function describeEdge(from, to, path, isEquality) {
  const isHypothetical = path.some((step) => step.isHypothesis || step.derivedBy);
  return { id: `${from}_${to}`, from, to, path, isEquality, isHypothetical };
}

// Layout levels: every class sits above the classes drawn as included in it,
// and classes joined by "=" sit level.
export function graphLevels(tickedClasses, edges) {
  const level = new Map(tickedClasses.map((name) => [name, 0]));
  // edges between groups form a DAG, so one pass per class settles every level
  for (let pass = 0; pass < tickedClasses.length; pass++) {
    for (const { from, to, isEquality } of edges) {
      const least = isEquality ? level.get(from) : level.get(from) + 1;
      if (level.get(to) < least) level.set(to, least);
      if (isEquality && level.get(from) < level.get(to)) level.set(from, level.get(to));
    }
  }
  return level;
}
