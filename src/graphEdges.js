import { build_weighted_connectivities, displayEdges } from "./utils";
import { groupMutualInclusions, contractConnectivities, expandPath, shortestPath } from "./relations";

// The edges to draw between the ticked classes, given every inclusion that
// holds. Ticked classes that are equal are chained with "=" edges. Between
// groups of equal classes, the recursive search picks which edges to draw, and
// each is drawn between the groups' first ticked members.
export function graphEdges(classNames, tickedClasses, inclusions) {
  const groupOf = groupMutualInclusions(classNames, inclusions);
  const groups = new Map();
  for (const name of tickedClasses) {
    const id = groupOf.get(name);
    groups.set(id, [...(groups.get(id) ?? []), name]);
  }

  const equalityEdges = [...groups.values()].flatMap((members) =>
    members.slice(1).map((name, i) => equalityEdge(members[i], name, inclusions))
  );

  const connectivities = contractConnectivities(build_weighted_connectivities(inclusions), groupOf);
  const inclusionEdges = displayEdges(connectivities, [...groups.keys()]).map(({ from, to, path }) => {
    const [start, end] = [groups.get(from)[0], groups.get(to)[0]];
    return describeEdge(start, end, expandPath(path, start, end, inclusions), false);
  });

  return [...equalityEdges, ...inclusionEdges];
}

function equalityEdge(a, b, inclusions) {
  const there = shortestPath(a, b, inclusions);
  const back = there.every((step) => step.isEquality) ? [] : shortestPath(b, a, inclusions);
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
