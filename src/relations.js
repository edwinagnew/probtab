// Everything here works with inclusions ({from, to, ...}): an equality is two
// inclusions, one each way. Hypotheses are inclusions too, and so are the
// conclusions of conditional theorems.

import { makeTexSafe } from "./utils";

// Known inclusions: the listed ones, plus each equality as two inclusions.
export function knownInclusions({ inclusions, equalities }) {
  const fromEqualities = equalities.flatMap((equality) => {
    const [a, b] = equality.classes;
    return [
      { ...equality, from: a, to: b, isEquality: true },
      { ...equality, from: b, to: a, isEquality: true },
    ];
  });
  return [...inclusions, ...fromEqualities];
}

// All inclusions that follow from `known` plus `hypotheses` ({from, to}), using
// `conditionals` ({if: [[from, to], ...], then: [[from, to], ...]}): every
// conditional whose premises hold adds its conclusions, until nothing changes.
// Added inclusions are marked isHypothesis, or derivedBy their conditional.
export function deriveInclusions(known, hypotheses, conditionals) {
  const inclusions = [...known, ...hypotheses.map(({ from, to }) => ({ from, to, isHypothesis: true, info: "Hypothesis" }))];
  let pending = conditionals;
  for (;;) {
    const holds = reachability(inclusions);
    const fired = pending.filter((conditional) => conditional.if.every(([from, to]) => holds(from, to)));
    if (fired.length === 0) return inclusions;
    pending = pending.filter((conditional) => !fired.includes(conditional));
    for (const conditional of fired) {
      const fresh = conditional.then.filter(([from, to]) => !holds(from, to));
      inclusions.push(...fresh.map(([from, to]) => derivedInclusion(from, to, conditional)));
    }
  }
}

function derivedInclusion(from, to, conditional) {
  const premises = conditional.if.map(([a, b]) => `$$\\mathsf{${makeTexSafe(a)}} \\subseteq \\mathsf{${makeTexSafe(b)}}$$`);
  return { from, to, derivedBy: conditional, info: `Since ${premises.join(" and ")}: ${conditional.info}`, source: conditional.source };
}

// Returns holds(a, b): whether a ⊆ b follows from `inclusions` by transitivity.
function reachability(inclusions) {
  const outgoing = new Map();
  for (const { from, to } of inclusions) {
    outgoing.set(from, [...(outgoing.get(from) ?? []), to]);
  }
  const reachable = new Map();
  const reachableFrom = (start) => {
    if (!reachable.has(start)) {
      const seen = new Set([start]);
      const stack = [start];
      while (stack.length > 0) {
        for (const next of outgoing.get(stack.pop()) ?? []) {
          if (!seen.has(next)) {
            seen.add(next);
            stack.push(next);
          }
        }
      }
      reachable.set(start, seen);
    }
    return reachable.get(start);
  };
  return (a, b) => reachableFrom(a).has(b);
}

// Maps every class to the id of its group of mutually included (i.e. equal)
// classes: the group's first member in `classNames` order.
export function groupMutualInclusions(classNames, inclusions) {
  const holds = reachability(inclusions);
  return new Map(classNames.map((name) => [name, classNames.find((other) => holds(name, other) && holds(other, name))]));
}

// Rewrites connectivities (class -> outgoing inclusions) to run between groups,
// so the recursive search sees no cycles. Inclusions inside a group are dropped;
// `original` keeps the real inclusion.
export function contractConnectivities(connectivities, groupOf) {
  const contracted = {};
  for (const inclusions of Object.values(connectivities)) {
    for (const inclusion of inclusions) {
      const [from, to] = [groupOf.get(inclusion.from), groupOf.get(inclusion.to)];
      if (from === to) continue;
      (contracted[from] ??= []).push({ ...inclusion, from, to, original: inclusion });
    }
  }
  return contracted;
}

// Turns a path found between groups back into real inclusions from start to
// end, adding the steps it silently took inside groups.
export function expandPath(path, start, end, inclusions) {
  const steps = [];
  let at = start;
  for (const { original } of path) {
    steps.push(...shortestPath(at, original.from, inclusions), original);
    at = original.to;
  }
  steps.push(...shortestPath(at, end, inclusions));
  return steps;
}

// Shortest chain of inclusions from start to goal.
export function shortestPath(start, goal, inclusions) {
  const paths = new Map([[start, []]]);
  const queue = [start];
  while (queue.length > 0) {
    const name = queue.shift();
    if (name === goal) return paths.get(name);
    for (const inclusion of inclusions) {
      if (inclusion.from !== name || paths.has(inclusion.to)) continue;
      paths.set(inclusion.to, [...paths.get(name), inclusion]);
      queue.push(inclusion.to);
    }
  }
  throw new Error(`No path of inclusions from ${start} to ${goal}`);
}
