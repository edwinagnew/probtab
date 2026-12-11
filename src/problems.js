// Problems (SAT, PRIMES, ...) and the classes they're known to be in, sorted
// for the zoomed-in view of a class: its complete problems along the top, the
// problems known to be in smaller classes inside nested regions at the bottom,
// and the rest in between.

import comp_json from "../knowledge/comp_classes.json";
import { reachability } from "./relations";

const MAX_DEPTH = 2; // regions nest at most this deep; anything deeper joins the innermost region

// each with name, shortDescription, description and facts ({class, kind: "member" | "complete", source, info})
export const problems = comp_json.problems;

// The problems in class `name` that follow from their facts and `inclusions`, as a region:
// {name, complete: [...], others: [...], regions: [regions for smaller classes inside it]}
export function problemRegions(name, problems, inclusions) {
  const holds = reachability(inclusions);
  const inside = (a, b) => holds(a, b) && !holds(b, a); // a ⊆ b is known, and a = b isn't
  const members = problems.filter((problem) => problem.facts.some((fact) => holds(fact.class, name)));
  return region(name, members, holds, inside, 0);
}

function region(name, members, holds, inside, depth) {
  const complete = members.filter((problem) =>
    problem.facts.some((fact) => fact.kind === "complete" && holds(fact.class, name) && holds(name, fact.class))
  );
  const smallestOf = new Map(members.map((problem) => [problem, depth < MAX_DEPTH ? smallestClassInside(problem, name, inside) : undefined]));
  const smallest = [...new Set(smallestOf.values())].filter(Boolean);
  // the classes to draw directly inside this one: those not inside another of them
  const children = smallest.filter((cls) => !smallest.some((other) => inside(cls, other)));

  // each problem goes in the first child containing it
  const childOf = (problem) => smallestOf.get(problem) && children.find((child) => holds(smallestOf.get(problem), child));
  return {
    name,
    complete,
    others: members.filter((problem) => !complete.includes(problem) && !childOf(problem)),
    regions: children.map((child) => region(child, members.filter((problem) => childOf(problem) === child), holds, inside, depth + 1)),
  };
}

// the smallest class known to be strictly inside `name` that a problem's facts put it in, if any
function smallestClassInside(problem, name, inside) {
  const candidates = problem.facts.map((fact) => fact.class).filter((cls) => inside(cls, name));
  return candidates.find((cls) => !candidates.some((other) => inside(other, cls)));
}

// the facts recorded directly about class `name`, with their problems: [{problem, fact}]
export function problemFacts(name) {
  return problems.flatMap((problem) => problem.facts.filter((fact) => fact.class === name).map((fact) => ({ problem, fact })));
}
