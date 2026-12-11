// Works out what follows from hypothetical relations (e.g. "what if NP ⊆ P?").
// Everything is an inclusion here: an equality is two inclusions. Hypotheses
// are added to the known inclusions, then every conditional theorem whose
// premises now hold adds its conclusions, until nothing changes.

// Known inclusions, with each equality split into two inclusions.
export function knownInclusions(inclusions, equalities) {
  const fromEqualities = equalities.flatMap((equality) => {
    const [a, b] = equality.classes;
    return [
      { ...equality, from: a, to: b, isEquality: true },
      { ...equality, from: b, to: a, isEquality: true },
    ];
  });
  return [...inclusions, ...fromEqualities];
}

// All inclusions that follow from `known` plus `hypotheses` ({from, to} pairs)
// using `conditionals` ({if: [[from, to], ...], then: [[from, to], ...]}).
// Added inclusions are marked: isHypothesis, or derivedBy (the conditional).
export function deriveInclusions(known, hypotheses, conditionals) {
  const inclusions = [...known, ...hypotheses.map(({ from, to }) => ({ from, to, isHypothesis: true }))];
  let pending = conditionals;
  let fired;
  do {
    const holds = reachability(inclusions);
    fired = pending.filter((conditional) => conditional.if.every(([from, to]) => holds(from, to)));
    pending = pending.filter((conditional) => !fired.includes(conditional));
    for (const conditional of fired) {
      const fresh = conditional.then.filter(([from, to]) => !holds(from, to));
      inclusions.push(...fresh.map(([from, to]) => ({ from, to, derivedBy: conditional })));
    }
  } while (fired.length > 0);
  return inclusions;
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

// Maps every class to the id of its strongly connected component, i.e. its
// group of classes that are (hypothetically) equal. Like groupEqualClasses in
// equalities.js, a group's id is its first member in `classNames` order.
export function groupMutualInclusions(classNames, inclusions) {
  const holds = reachability(inclusions);
  const groupOf = new Map();
  for (const name of classNames) {
    const id = classNames.find((other) => holds(name, other) && holds(other, name)) ?? name;
    groupOf.set(name, id);
  }
  return groupOf;
}
