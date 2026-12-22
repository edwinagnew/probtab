// Everything here works with inclusions ({from, to, ...}) and exclusions
// ({from, to, ...}, meaning from ⊄ to). An equality is two inclusions, one each
// way; a strict inclusion A ⊊ B is the inclusion A ⊆ B plus the exclusion B ⊄ A.
// An inequality ({classes: [A, B], ...}: A ≠ B) says only that A ⊆ B and B ⊆ A don't both hold.
// Hypotheses are inclusions or exclusions, and the conclusions of conditional
// theorems are inclusions.

// the two kinds of hypothesis, as they're written
export const INCLUSION = "⊆";
export const EXCLUSION = "⊄";

// e.g. "NP⊆P" -> {from: "NP", relation: "⊆", to: "P"}, the relation one of `symbols`; null unless it relates
// two different classes among `classNames`
export function parseRelation(text, symbols, classNames) {
  const relation = symbols.find((symbol) => text.includes(symbol));
  const names = relation ? text.split(relation).map((name) => name.trim()) : [];
  if (names.length !== 2 || !names.every((name) => classNames.includes(name)) || names[0] === names[1]) return null;
  const [from, to] = names;
  return { from, relation, to };
}

// a hypothesis ({from, to}) as an inclusion or exclusion that's assumed
export const assumed = ({ from, to }) => ({ from, to, isHypothesis: true, info: "Assumed: you drew it on the left." });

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

// All inclusions that follow from `known` plus inclusion `hypotheses` ({from, to}), using
// `conditionals` ({if: [[from, to], ...], then: [[from, to], ...]}): every
// conditional whose premises hold adds its conclusions, until nothing changes.
// Added inclusions are marked isHypothesis, or derivedBy their conditional.
export function deriveInclusions(known, hypotheses, conditionals) {
  const inclusions = [...known, ...hypotheses.map(assumed)];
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

// What's known in a landscape's `relations`, as the functions here take it: {known (knownInclusions),
// knownSeparations (knownExclusions), inequalities, conditionals}
export const theoryOf = (relations) => ({
  known: knownInclusions(relations),
  knownSeparations: knownExclusions(relations),
  inequalities: relations.inequalities ?? [],
  conditionals: relations.conditionals,
});

// The inclusions that follow from `theory` (as theoryOf gives it) and the inclusion `hypotheses` (deriveInclusions),
// and what they contradict: each of `exclusions` (assumed or known) for which X ⊆ Y holds too, then each of the
// theory's inequalities X ≠ Y for which X = Y does.
export function conflictsOf(theory, hypotheses, exclusions) {
  const inclusions = deriveInclusions(theory.known, hypotheses, theory.conditionals);
  return { inclusions, contradictions: [...contradictions(inclusions, exclusions), ...failedInequalities(inclusions, theory.inequalities)] };
}

// Known exclusions: B ⊄ A for each strict inclusion A ⊊ B (one with a `strictness`), then
// the `exclusions` known outright, between classes neither of which is known to include the other.
export function knownExclusions({ inclusions, exclusions = [] }) {
  const fromStrictInclusions = inclusions
    .filter((inclusion) => inclusion.strictness)
    .map((inclusion) => ({
      from: inclusion.to, to: inclusion.from, strictInclusion: inclusion,
      info: inclusion.strictness, complicatedness: inclusion.strictComplicatedness, source: inclusion.source,
    }));
  return [...fromStrictInclusions, ...exclusions];
}

// an id for the ordered pair of classes from, to (such as an edge), unambiguous whatever characters the names contain
export const edgeId = (from, to) => JSON.stringify([from, to]);

// All exclusions that follow from `exclusions`, given that `inclusions` hold, by two rules:
// - widening: if X ⊄ Y, X ⊆ X' and Y' ⊆ Y, then X' ⊄ Y' (marked `widens`: X ⊄ Y);
// - refuting: if a conditional with the single premise A ⊆ B concludes X ⊆ Y,
//   and X ⊄ Y, then A ⊄ B (marked `refutes`: the conditional, `because`: X ⊄ Y).
// Each exclusion is kept as first found, earlier `exclusions` first, so its
// explanation is as short as can be. Widening a widened exclusion gives nothing
// new, as inclusion is transitive, so it isn't tried.
export function deriveExclusions(inclusions, exclusions, conditionals) {
  const holds = reachability(inclusions);
  const classes = [...new Set(inclusions.flatMap(({ from, to }) => [from, to]))];
  const refutable = conditionals.filter((conditional) => conditional.if.length === 1);
  const found = new Map();
  const queue = [];
  const add = (exclusion) => {
    const id = edgeId(exclusion.from, exclusion.to);
    if (found.has(id)) return;
    found.set(id, exclusion);
    queue.push(exclusion);
  };

  exclusions.forEach(add);
  while (queue.length > 0) {
    const exclusion = queue.shift();
    if (!exclusion.widens) {
      const supersets = classes.filter((name) => holds(exclusion.from, name));
      const subsets = classes.filter((name) => holds(name, exclusion.to));
      for (const from of supersets) {
        for (const to of subsets) add({ from, to, widens: exclusion });
      }
    }
    for (const conditional of refutable) {
      if (!conditional.then.some(([from, to]) => from === exclusion.from && to === exclusion.to)) continue;
      const [[from, to]] = conditional.if;
      add({ from, to, refutes: conditional, because: exclusion });
    }
  }
  return [...found.values()];
}

// The `exclusions` X ⊄ Y for which X ⊆ Y holds too, each pair once. Checking
// the exclusions assumed or known is enough: any derived from them that fails
// makes one of them fail.
export function contradictions(inclusions, exclusions) {
  const holds = reachability(inclusions);
  const failed = exclusions.filter(({ from, to }) => holds(from, to));
  return failed.filter((exclusion, i) => failed.findIndex((other) => other.from === exclusion.from && other.to === exclusion.to) === i);
}

// The `inequalities` A ≠ B for which A ⊆ B and B ⊆ A both hold
export function failedInequalities(inclusions, inequalities) {
  const holds = reachability(inclusions);
  return inequalities.filter(({ classes: [a, b] }) => holds(a, b) && holds(b, a));
}

// whether a step of a chain of inclusions holds only under the hypotheses
export const isHypotheticalStep = (step) => Boolean(step.isHypothesis || step.derivedBy);

// Why from ⊆ to holds, given `inclusions`: {from, to, path (the cheapest chain of inclusions there), isHypothetical}
export function explainInclusion(from, to, inclusions) {
  const path = cheapestPath(from, to, inclusions);
  return { from, to, path, isHypothetical: path.some(isHypotheticalStep) };
}

// Why `exclusion` holds, given `inclusions`: {from, to, exclusion, isHypothetical} and,
// unless it's assumed or known outright, the explanation of the exclusion it
// follows from (`source`) and either the chains of inclusions it was widened by
// (`paths`: X ⊆ X' and Y' ⊆ Y) or the conditional it refutes.
export function explainExclusion(exclusion, inclusions) {
  const { from, to } = exclusion;
  if (exclusion.widens) {
    const source = explainExclusion(exclusion.widens, inclusions);
    const widenings = [explainInclusion(source.from, from, inclusions), explainInclusion(to, source.to, inclusions)];
    const paths = widenings.map(({ path }) => path);
    const isHypothetical = source.isHypothetical || widenings.some((widening) => widening.isHypothetical);
    return { from, to, exclusion, source, paths, isHypothetical };
  }
  if (exclusion.refutes) {
    const source = explainExclusion(exclusion.because, inclusions);
    return { from, to, exclusion, source, conditional: exclusion.refutes, isHypothetical: source.isHypothetical };
  }
  return { from, to, exclusion, isHypothetical: Boolean(exclusion.isHypothesis) };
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

// `names` in groups of mutually included (i.e. equal) classes, by `holds` from reachability(): [[name, ...equal names], ...],
// each group in `names` order, and the groups in the order of their first members
export function equalGroups(names, holds) {
  const isEqual = (a, b) => holds(a, b) && holds(b, a);
  return names
    .filter((name, i) => !names.slice(0, i).some((other) => isEqual(name, other)))
    .map((name) => names.filter((other) => isEqual(name, other)));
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
