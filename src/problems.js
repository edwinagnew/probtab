// Problems (SAT, PRIMES, ...) and the classes they're known to be in, sorted
// for the zoomed-in view of a class: a Venn diagram with its complete problems
// along the top, chosen smaller classes as regions inside it (overlapping where
// they share problems), and each problem inside exactly the regions it's known to be in.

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

// The zoomed-in view of class `name` with the `shown` classes (in class list order) drawn inside it, as a region:
//   {kind: "region", names, complete, others, more, parts},
// where `names` are the classes it stands for (several if they're known to be equal: PP = PostBQP),
// `complete` its complete problems, `others` the problems for which it's the smallest class known to contain
// them, `more` those also known to be in some smaller class that isn't shown (e.g. SAT, inside PSPACE with
// only P shown), and `parts` what's drawn inside it, each one of
//   - a region, as above;
//   - {kind: "overlap", sides: [a, b], both}: two regions sharing problems, drawn overlapping. Each side holds
//     only what's outside the other, and `both` ({others, more, parts}) what's in both, such as P in NP ∩ coNP;
//   - {kind: "tangle", parts}: regions that overlap in a way two boxes can't show (three at once, or a class
//     inside one sharing problems with the other), drawn apart, each with everything known to be in it, and
//     with `alsoIn` ({[problem or class name]: [class names]}): what in it is also in the others, and where.
// So each problem is inside every region it's known to be in and outside the others, except across a tangle.
export function problemRegions(name, inclusions, shown) {
  const holds = reachability(inclusions);
  const inside = (a, b) => holds(a, b) && !holds(b, a); // a ⊆ b is known, and a = b isn't
  const members = problems.filter((problem) => isIn(problem, name, holds));
  const meet = (a, b) => members.some((problem) => isIn(problem, a, holds) && isIn(problem, b, holds));
  return region({ shown, holds, inside, meet }, [name], members);
}

// the region for the equal classes `names`, holding `members`, and none of the classes `without`
function region(venn, names, members, without = []) {
  const [name] = names;
  const isComplete = (problem) =>
    problem.facts.some((fact) => fact.kind === "complete" && venn.holds(fact.class, name) && venn.holds(name, fact.class));
  const rest = members.filter((problem) => !isComplete(problem));
  return { kind: "region", names, complete: members.filter(isComplete), ...area(venn, [name], without, rest) };
}

// what's drawn in the part of the diagram inside all the classes `within` and outside the classes `without`
function area(venn, within, without, members) {
  const { holds, inside } = venn;
  const candidates = venn.shown.filter(
    (other) => within.every((name) => inside(other, name)) && !without.some((name) => holds(other, name))
  );
  const outermost = candidates.filter((other) => !candidates.some((larger) => inside(other, larger)));
  const groups = equalGroups(outermost, holds);
  const here = members.filter((problem) => !groups.some(([name]) => isIn(problem, name, holds)));
  const isTight = (problem) => !problem.facts.some((fact) => within.every((name) => inside(fact.class, name)));
  return {
    others: here.filter(isTight),
    more: here.filter((problem) => !isTight(problem)),
    parts: components(groups, ([a], [b]) => venn.meet(a, b)).map((component) => part(venn, component, members)),
  };
}

// one of each group of classes known to be equal, with the others: [[name, ...equal names], ...]
const equalGroups = (names, holds) =>
  names
    .filter((name, i) => !names.slice(0, i).some((other) => holds(name, other)))
    .map((name) => names.filter((other) => holds(name, other) && holds(other, name)));

// the groups of `items` linked to each other, directly or through others, each in the order of `items`
function components(items, linked) {
  const result = [];
  for (const start of items) {
    if (result.some((component) => component.includes(start))) continue;
    const component = [start];
    for (let i = 0; i < component.length; i++) {
      component.push(...items.filter((item) => !component.includes(item) && linked(component[i], item)));
    }
    result.push(items.filter((item) => component.includes(item)));
  }
  return result;
}

// how to draw sibling regions (lists of equal names) that share problems, directly or through each other:
// alone, as two overlapping boxes, or else as a tangle, whose first two may still overlap
function part(venn, component, members) {
  const full = ([names]) => region(venn, names, members.filter((problem) => isIn(problem, names[0], venn.holds)));
  if (component.length === 1) return full(component);
  const pair = pairs(component).find(([[a], [b]]) => venn.meet(a, b) && drawable(venn, a, b));
  if (component.length === 2 && pair) return overlap(venn, pair, members);
  const alone = component.filter((names) => !pair?.includes(names)).map((names) => [names]);
  const units = pair ? [pair, ...alone] : alone;
  const tops = component.map(([name]) => name);
  return {
    kind: "tangle",
    parts: units.map((unit) => {
      const own = unit.map(([name]) => name);
      const others = tops.filter((name) => !own.includes(name));
      return { ...(unit.length === 2 ? overlap(venn, unit, members) : full(unit)), alsoIn: alsoIn(venn, own, others, members) };
    }),
  };
}

// for each problem and shown class in one of the classes `own`, the classes in `others` it's also known to be in:
// {[problem or class name]: [class names]}, leaving out those in none
function alsoIn(venn, own, others, members) {
  const items = [
    ...members.map((problem) => [problem.name, (name) => isIn(problem, name, venn.holds)]),
    ...venn.shown.map((other) => [other, (name) => venn.holds(other, name)]),
  ];
  return Object.fromEntries(
    items
      .filter(([, isInside]) => own.some(isInside))
      .map(([item, isInside]) => [item, others.filter(isInside)])
      .filter(([, also]) => also.length > 0)
  );
}

const pairs = (items) => items.flatMap((a, i) => items.slice(i + 1).map((b) => [a, b]));

// whether two overlapping boxes can draw classes `a` and `b` truthfully:
// each shown class inside one that shares problems with the other must be known to be inside both
const drawable = ({ shown, holds, inside, meet }, a, b) =>
  shown.every((other) =>
    [[a, b], [b, a]].every(([one, two]) => !inside(other, one) || !meet(other, two) || holds(other, two))
  );

function overlap(venn, [a, b], members) {
  const inA = (problem) => isIn(problem, a[0], venn.holds);
  const inB = (problem) => isIn(problem, b[0], venn.holds);
  return {
    kind: "overlap",
    sides: [
      region(venn, a, members.filter((problem) => inA(problem) && !inB(problem)), [b[0]]),
      region(venn, b, members.filter((problem) => inB(problem) && !inA(problem)), [a[0]]),
    ],
    both: area(venn, [a[0], b[0]], [], members.filter((problem) => inA(problem) && inB(problem))),
  };
}

// the facts recorded directly about class `name`, with their problems: [{problem, fact}]
export function problemFacts(name) {
  return problems.flatMap((problem) => problem.facts.filter((fact) => fact.class === name).map((fact) => ({ problem, fact })));
}
