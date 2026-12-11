// Problems (SAT, PRIMES, ...) and the classes they're known to be in, sorted
// for the zoomed-in view of a class: its complete problems along the top, the
// problems known to be in chosen smaller classes inside nested regions at the
// bottom, and the rest in between.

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

// The problems known to be in class `name`, as a region:
// {names, complete: [...], others: [...], more: [...], regions: [the same for the `shown` classes inside it]},
// where `names` are the shown classes the region stands for: several if they're known to be equal (PP = PostBQP).
// `others` are the problems for which this is the smallest class known to contain them; `more` are those
// also known to be in some smaller class that isn't shown (e.g. SAT, inside PSPACE with only P shown).
// Regions nest but can't overlap, so a shown class inside several others (P inside NP and BPP) is drawn
// once, inside the first; each problem goes in the smallest region it's known to be in (again, the first).
export function problemRegions(name, inclusions, shown) {
  const holds = reachability(inclusions);
  const inside = (a, b) => holds(a, b) && !holds(b, a); // a ⊆ b is known, and a = b isn't
  const placed = new Set();
  return region([name], problems.filter((problem) => isIn(problem, name, holds)), shown, holds, inside, placed);
}

function region(names, members, shown, holds, inside, placed) {
  const [name] = names;
  const complete = members.filter((problem) =>
    problem.facts.some((fact) => fact.kind === "complete" && holds(fact.class, name) && holds(name, fact.class))
  );
  const candidates = shown.filter((other) => inside(other, name) && !placed.has(other));
  const outermost = candidates.filter((child) => !candidates.some((other) => inside(child, other)));
  const children = outermost.filter((child, i) => !outermost.slice(0, i).some((other) => holds(child, other))); // one of each equal group
  const equalTo = (child) => outermost.filter((other) => holds(child, other) && holds(other, child));
  outermost.forEach((child) => placed.add(child));
  const childOf = (problem) => children.find((child) => isIn(problem, child, holds));
  const rest = members.filter((problem) => !complete.includes(problem));

  const here = rest.filter((problem) => !childOf(problem));
  const isTight = (problem) => !problem.facts.some((fact) => inside(fact.class, name));

  return {
    names,
    complete,
    others: here.filter(isTight),
    more: here.filter((problem) => !isTight(problem)),
    regions: children.map((child) => region(equalTo(child), rest.filter((problem) => childOf(problem) === child), shown, holds, inside, placed)),
  };
}

// the facts recorded directly about class `name`, with their problems: [{problem, fact}]
export function problemFacts(name) {
  return problems.flatMap((problem) => problem.facts.filter((fact) => fact.class === name).map((fact) => ({ problem, fact })));
}
