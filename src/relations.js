// Everything here works with inclusions ({from, to, ...}): an equality is two
// inclusions, one each way. Hypotheses are inclusions too, and so are the
// conclusions of conditional theorems.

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
  const inclusions = [...known, ...hypotheses.map(({ from, to }) => ({ from, to, isHypothesis: true, info: "Assumed: you drew it on the left." }))];
  let pending = conditionals;
  for (;;) {
    const holds = reachability(inclusions);
    const fired = pending.filter((conditional) => conditional.if.every(([from, to]) => holds(from, to)));
    if (fired.length === 0) return inclusions;
    pending = pending.filter((conditional) => !fired.includes(conditional));
    for (const conditional of fired) {
      const fresh = conditional.then.filter(([from, to]) => !holds(from, to));
      inclusions.push(...fresh.map(([from, to]) => ({ from, to, derivedBy: conditional, info: conditional.info, source: conditional.source })));
    }
  }
}

// Returns holds(a, b): whether a ⊆ b follows from `inclusions` by transitivity.
export function reachability(inclusions) {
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

// What relying on an inclusion costs when explaining another: its
// complicatedness (0 to 4). A hypothesis is assumed, so free; a derived
// inclusion costs as much as a hard theorem, so explanations prefer known
// inclusions and hypotheses to roundabout chains of derived ones.
const HYPOTHESIS_COST = 0;
const DERIVED_COST = 3;
// every step also costs a little, so that explanations stay short: one hard step beats several easier ones
const STEP_COST = 1;
const stepCost = (inclusion) => STEP_COST + (inclusion.complicatedness ?? (inclusion.isHypothesis ? HYPOTHESIS_COST : DERIVED_COST));

// The cheapest chain of inclusions from start to goal by total step cost, the
// shortest of those on ties (Dijkstra's algorithm).
export function cheapestPath(start, goal, inclusions) {
  const cheaper = (a, b) => a.cost < b.cost || (a.cost === b.cost && a.path.length < b.path.length);
  const best = new Map([[start, { cost: 0, path: [] }]]);
  const settled = new Set();
  for (;;) {
    const unsettled = [...best].filter(([name]) => !settled.has(name));
    if (unsettled.length === 0) throw new Error(`No path of inclusions from ${start} to ${goal}`);
    const [name, { cost, path }] = unsettled.reduce((a, b) => (cheaper(b[1], a[1]) ? b : a));
    if (name === goal) return path;
    settled.add(name);
    for (const inclusion of inclusions) {
      if (inclusion.from !== name) continue;
      const candidate = { cost: cost + stepCost(inclusion), path: [...path, inclusion] };
      const current = best.get(inclusion.to);
      if (!current || cheaper(candidate, current)) best.set(inclusion.to, candidate);
    }
  }
}
