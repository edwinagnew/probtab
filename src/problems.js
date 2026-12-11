// Problems (SAT, PRIMES, ...) and the classes they're known to be in, sorted
// for the zoomed-in view of a class: an Euler diagram of chosen smaller classes
// inside it, each problem in exactly the classes it's known to be in.

import comp_json from "../knowledge/comp_classes.json";
import { reachability } from "./relations";

// each with name, shortDescription, description, examples ({yes, no}: a simple instance of each, and maybe
// yesGraph, noGraph: drawings of them, as smallGraph.js takes, maybe directed and with labelled vertices) and facts ({class, kind: "member" | "complete", source, info})
export const problems = comp_json.problems;

export const problemNamed = (name) => problems.find((problem) => problem.name === name);

// whether `problem` is known to be in class `name`, given `holds` from reachability()
const isIn = (problem, name, holds) => problem.facts.some((fact) => holds(fact.class, name));

// The classes known to be strictly inside class `name` that some problem is known to be in:
// the smaller classes a zoomed-in view of `name` can show.
export function subclassesWithProblems(name, classNames, inclusions) {
  const holds = reachability(inclusions);
  return classNames.filter(
    (other) => holds(other, name) && !holds(name, other) && problems.some((problem) => isIn(problem, other, holds))
  );
}

// The zoomed-in view of class `name` with the `shown` classes (in class list order) drawn inside it: {outer, shapes, zones}.
//   - `outer` ({names, complete}) is the class itself, with its complete problems.
//   - `shapes` are the shown classes, one per group known to be equal (PP = PostBQP), each {names, within, complete}:
//     `within` the indices of the other shapes it's known to be inside, `complete` its complete problems.
//   - `zones` are the exact sets of shapes the problems are known to be in, each {shapes, problems, more} with
//     `shapes` its shapes' indices, and `more` the problems also known to be in a smaller class that isn't shown
//     (e.g. SAT, inside PSPACE with only P shown). Only zones with problems in them are listed.
// A problem complete for a class goes with the class rather than its zone, if it's in no other shape.
export function problemZones(name, inclusions, shown) {
  const holds = reachability(inclusions);
  const inside = (a, b) => holds(a, b) && !holds(b, a); // a ⊆ b is known, and a = b isn't
  const groups = equalGroups(shown, holds);
  const shapesIn = (isInside) => groups.flatMap(([other], i) => (isInside(other) ? [i] : []));
  const ownZones = groups.map(([a]) => shapesIn((b) => holds(a, b)));
  const outer = { names: [name], complete: [] };
  const shapes = groups.map((names, i) => ({ names, within: ownZones[i].filter((j) => j !== i), complete: [] }));
  const zones = new Map();
  for (const problem of problems.filter((problem) => isIn(problem, name, holds))) {
    const zone = shapesIn((other) => isIn(problem, other, holds));
    const owner = [outer, ...shapes].find((shape, i) =>
      isCompleteFor(problem, shape.names[0], holds) && sameMembers(zone, i === 0 ? [] : ownZones[i - 1])
    );
    if (owner) {
      owner.complete.push(problem);
      continue;
    }
    const key = zone.join();
    if (!zones.has(key)) zones.set(key, { shapes: zone, problems: [], more: [] });
    const within = [name, ...zone.map((i) => groups[i][0])];
    const isTight = !problem.facts.some((fact) => within.every((other) => inside(fact.class, other)));
    zones.get(key)[isTight ? "problems" : "more"].push(problem);
  }
  return { outer, shapes, zones: [...zones.values()] };
}

const isCompleteFor = (problem, name, holds) =>
  problem.facts.some((fact) => fact.kind === "complete" && holds(fact.class, name) && holds(name, fact.class));

const sameMembers = (a, b) => a.length === b.length && a.every((item, i) => item === b[i]);

// one of each group of classes known to be equal, with the others: [[name, ...equal names], ...]
function equalGroups(names, holds) {
  const isEqual = (a, b) => holds(a, b) && holds(b, a);
  return names
    .filter((name, i) => !names.slice(0, i).some((other) => isEqual(name, other)))
    .map((name) => names.filter((other) => isEqual(name, other)));
}

// the facts recorded directly about class `name`, with their problems: [{problem, fact}]
export function problemFacts(name) {
  return problems.flatMap((problem) => problem.facts.filter((fact) => fact.class === name).map((fact) => ({ problem, fact })));
}
