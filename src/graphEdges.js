import { reachability, groupMutualInclusions, cheapestPath, explainExclusion, isHypotheticalStep } from "./relations";

// The edges to draw between the ticked classes, given every inclusion that
// holds. Ticked classes that are equal are chained with "=" edges. Between
// groups of equal classes, an edge is drawn for each inclusion with no ticked
// class strictly between, from one group's first ticked member to the other's.
// Each edge carries the cheapest path of inclusions explaining it, and an inclusion edge A ⊆ B that's
// known to be strict, as B ⊄ A is among `exclusions` and needs no hypothesis, carries `strict`: why B ⊄ A.
export function graphEdges(classNames, tickedClasses, inclusions, exclusions) {
  const groups = tickedGroups(classNames, tickedClasses, inclusions);

  const equalityEdges = groups.flatMap((members) =>
    members.slice(1).map((name, i) => equalityEdge(members[i], name, inclusions))
  );

  const representatives = groups.map((members) => members[0]);
  const strictness = knownStrictness(inclusions, exclusions);
  const inclusionEdges = coveringPairs(representatives, reachability(inclusions)).map(([start, end]) => ({
    ...describeEdge(start, end, [{ from: start, to: end, path: cheapestPath(start, end, inclusions) }], false),
    strict: strictness(start, end),
  }));

  return [...equalityEdges, ...inclusionEdges];
}

// Returns strictness(a, b): the explanation of b ⊄ a if it's among `exclusions` and needs no hypothesis,
// making a ⊆ b strict; otherwise null.
function knownStrictness(inclusions, exclusions) {
  const exclusionOf = new Map(exclusions.map((exclusion) => [edgeId(exclusion.from, exclusion.to), exclusion]));
  return (a, b) => {
    const exclusion = exclusionOf.get(edgeId(b, a));
    const explanation = exclusion && explainExclusion(exclusion, inclusions);
    return explanation && !explanation.isHypothetical ? explanation : null;
  };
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

// a = b, explained as a ⊆ b and b ⊆ a, unless a chain of known equalities does both
function equalityEdge(a, b, inclusions) {
  const there = cheapestPath(a, b, inclusions);
  if (there.every((step) => step.isEquality)) return describeEdge(a, b, [{ from: a, to: b, path: there }], true);
  return describeEdge(a, b, [{ from: a, to: b, path: there }, { from: b, to: a, path: cheapestPath(b, a, inclusions) }], true);
}

// An edge, explained by one or two `parts`, each a chain of inclusions {from, to, path};
// `path` is all their steps.
function describeEdge(from, to, parts, isEquality) {
  const path = parts.flatMap((part) => part.path);
  const isHypothetical = path.some(isHypotheticalStep);
  return { id: edgeId(from, to), from, to, parts, path, isEquality, isHypothetical };
}

// The separations to draw between the ticked classes, given every inclusion and
// exclusion that holds: X ⊄ Y between groups of equal classes (from one group's
// first ticked member to the other's), where it follows from a hypothesis, X ⊆ Y
// doesn't hold too (a contradiction, warned of separately), and no other such
// separation X2 ⊄ Y2 implies it (by X2 ⊆ X and Y ⊆ Y2). Each carries its explanation.
export function separationEdges(classNames, tickedClasses, inclusions, exclusions) {
  const holds = reachability(inclusions);
  const exclusionOf = new Map(exclusions.map((exclusion) => [edgeId(exclusion.from, exclusion.to), exclusion]));
  const representatives = tickedGroups(classNames, tickedClasses, inclusions).map((members) => members[0]);

  const separations = representatives
    .flatMap((from) => representatives.map((to) => exclusionOf.get(edgeId(from, to))))
    .filter((exclusion) => exclusion && !holds(exclusion.from, exclusion.to))
    .map((exclusion) => explainExclusion(exclusion, inclusions))
    .filter((explanation) => explanation.isHypothetical);

  const implies = (a, b) => a !== b && holds(a.from, b.from) && holds(b.to, a.to);
  return separations
    .filter((separation) => !separations.some((other) => implies(other, separation)))
    .map((explanation) => ({ id: separationId(explanation.from, explanation.to), from: explanation.from, to: explanation.to, isExclusion: true, explanation }));
}

// an id for the edge from one class to another, unambiguous whatever characters the names contain, unambiguous whatever characters the names contain
export const edgeId = (from, to) => JSON.stringify([from, to]);
const separationId = (from, to) => "⊄" + edgeId(from, to);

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
