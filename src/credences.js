// Credences over the complexity landscape, as docs/speculate.md describes.
//
// A world assigns ⊆ or ⊄ to every ordered pair of a fixed set of classes, consistently with
// everything known (relations.js decides that). A credence is a probability distribution over
// worlds, and a proposition (e.g. P = NP) has the total probability of the worlds where it holds.
// Only which propositions a world makes true matters, so worlds with the same truth values are
// merged into an atom, and the linear programs that find the coherent range of each proposition
// have one variable per atom.

import { INCLUSION, knownInclusions, knownExclusions, deriveInclusions, contradictions, failedInequalities, reachability } from "./relations";
import { solveLP } from "./simplex";

// what's known in a landscape's `relations`, in the form relations.js works with
const theoryOf = (relations) => ({
  known: knownInclusions(relations),
  separations: knownExclusions(relations),
  inequalities: relations.inequalities ?? [],
  conditionals: relations.conditionals,
});

// The inclusions among `pairs` that follow from `theory` and the inclusions `assumed`, as a set of
// their inclusionIds, or null if they contradict what's known.
function closure(theory, pairs, assumed) {
  const hypotheses = assumed.map(({ from, to }) => ({ from, to }));
  const inclusions = deriveInclusions(theory.known, hypotheses, theory.conditionals);
  if (contradictions(inclusions, theory.separations).length > 0) return null;
  if (failedInequalities(inclusions, theory.inequalities).length > 0) return null;
  const holds = reachability(inclusions);
  return new Set(pairs.filter(({ from, to }) => holds(from, to)).map(({ from, to }) => inclusionId(from, to)));
}

const orderedPairs = (classNames) => classNames.flatMap((from) => classNames.filter((to) => to !== from).map((to) => ({ from, to })));

// Every world over `classNames`, as the set of inclusionIds of its pairs with ⊆ (the others have ⊄).
// The theory is Horn (docs/speculate.md, §2), so the worlds are exactly the consistent sets of
// inclusions closed under it, restricted to the classes. They're found by deciding the pairs in
// turn: a pair the inclusions so far imply is ⊆; otherwise it's ⊄, or ⊆ if adding it (and
// closing) is consistent and implies no pair already decided ⊄. Every branch ends in a world.
function enumerateWorlds(relations, classNames) {
  const theory = theoryOf(relations);
  const pairs = orderedPairs(classNames);
  const worlds = [];
  const decide = (index, assumed, included, excluded) => {
    if (index === pairs.length) {
      worlds.push(included);
      return;
    }
    const pair = pairs[index];
    const key = inclusionId(pair.from, pair.to);
    if (included.has(key)) {
      decide(index + 1, assumed, included, excluded);
      return;
    }
    const widened = closure(theory, pairs, [...assumed, pair]);
    if (widened !== null && excluded.every((other) => !widened.has(other))) decide(index + 1, [...assumed, pair], widened, excluded);
    decide(index + 1, assumed, included, [...excluded, key]);
  };
  decide(0, [], closure(theory, pairs, []), []);
  return worlds;
}

const worldsCache = new Map();

// a set of classes as a key, the same whatever their order
export const classSetKey = (classNames) => [...classNames].sort().join(",");

// enumerateWorlds, worked out once for each landscape (by its relations) and set of classes
export function worldsOver(relations, classNames) {
  const key = classSetKey(classNames);
  if (!worldsCache.has(relations)) worldsCache.set(relations, new Map());
  const cached = worldsCache.get(relations);
  if (!cached.has(key)) cached.set(key, enumerateWorlds(relations, classNames));
  return cached.get(key);
}

// Worlds over `classNames` as {classes, worlds}, each world a string with a 1 for each of the
// classes' ordered pairs (in orderedPairs' order) it has ⊆ for, to be stored or sent to a page. The
// worlds are sorted, so the same worlds are encoded the same however they were found.
export function encodeWorlds(worlds, classNames) {
  const keys = orderedPairs(classNames).map(({ from, to }) => inclusionId(from, to));
  return { classes: classNames, worlds: worlds.map((world) => keys.map((key) => (world.has(key) ? "1" : "0")).join("")).sort() };
}

// encodeWorlds' {classes, worlds}, back as worlds
export function decodeWorlds({ classes, worlds }) {
  const keys = orderedPairs(classes).map(({ from, to }) => inclusionId(from, to));
  return worlds.map((bits) => new Set(keys.filter((_, i) => bits[i] === "1")));
}

// A proposition relates two classes: {id, classes: [A, B], relation: "=" | "⊆"}, its id "A=B" or "A⊆B".
export const RELATIONS = ["=", INCLUSION];

export const propositionId = ({ classes: [a, b], relation }) => a + relation + b;

// a statement ({classes, relation}) as a proposition, with its id
export const asProposition = (statement) => ({ id: propositionId(statement), ...statement });

// the id of the proposition from ⊆ to, e.g. "P⊆NP"
const inclusionId = (from, to) => propositionId({ classes: [from, to], relation: INCLUSION });

// whether two propositions say the same (A = B says what B = A does)
export const sameProposition = (a, b) =>
  a.relation === b.relation && (a.classes.join() === b.classes.join() || (a.relation === "=" && a.classes.join() === [...b.classes].reverse().join()));

// the proposition with id e.g. "P=NP", or null unless it relates two different classes among `classNames`
export function propositionOf(id, classNames) {
  const relation = RELATIONS.find((symbol) => id.includes(symbol));
  const classes = relation ? id.split(relation) : [];
  if (classes.length !== 2 || !classes.every((name) => classNames.includes(name)) || classes[0] === classes[1]) return null;
  return { id, classes, relation };
}

// The propositions shown for the classes `classNames`: the `curated` ones between two of them, then
// those with ids `addedIds` between two of them (marked `added`), leaving out any that say the same as one before.
export function shownPropositions(curated, classNames, addedIds) {
  const shown = curated.filter(({ classes }) => classes.every((name) => classNames.includes(name)));
  for (const id of addedIds) {
    const proposition = propositionOf(id, classNames);
    if (proposition && !shown.some((other) => sameProposition(other, proposition))) shown.push({ ...proposition, added: true });
  }
  return shown;
}

// the inclusions a proposition ({classes: [A, B], relation: "=" | "⊆"}) consists of
const inclusionsOf = ({ classes: [a, b], relation }) => (relation === "=" ? [[a, b], [b, a]] : [[a, b]]);

const holdsIn = (world, proposition) => inclusionsOf(proposition).every(([from, to]) => world.has(inclusionId(from, to)));

// The atoms of `worlds` for `propositions`: [{truths, worlds}], each a pattern of truth values
// (one per proposition) that some world has, with how many worlds have it.
export function atomsOf(worlds, propositions) {
  const atoms = new Map();
  for (const world of worlds) {
    const truths = propositions.map((proposition) => holdsIn(world, proposition));
    const key = truths.map(Number).join("");
    atoms.set(key, { truths, worlds: (atoms.get(key)?.worlds ?? 0) + 1 });
  }
  return [...atoms.values()];
}

// A constraint is {proposition, lower, upper}: lower ≤ Pr(proposition) ≤ upper, by its index
// among the propositions. A credence of exactly c is the constraint with lower = upper = c.

// what a poll's share of agreeing respondents says about Pr(proposition), by the poll's reading
const POLL_READINGS = {
  "share": (share) => [share, share],
  "1 − share": (share) => [1 - share, 1 - share],
};

// The bounds an estimate (a poll or a market, see knowledge/credences.json) puts on Pr(proposition).
// A market on "proved by T" bounds it: at least the price of proved true, at most one minus the price of proved false.
export function estimateBounds({ poll, market }) {
  if (poll) return POLL_READINGS[poll.reading](poll.agree / poll.respondents);
  return [market.provedTrue, 1 - market.provedFalse];
}

// a preset view's estimates as constraints, each with its estimate, on `propositions` (by id)
export const presetConstraints = (view, propositions) =>
  view.estimates.map((estimate) => {
    const [lower, upper] = estimateBounds(estimate);
    return { proposition: propositions.findIndex(({ id }) => id === estimate.proposition), lower, upper, estimate };
  });

// The bounds {lower, upper} that `constraints` put on the proposition `index` together (as when
// several markets bound it), or undefined if none do.
export function boundsOn(constraints, index) {
  const bounds = constraints.filter(({ proposition }) => proposition === index);
  if (bounds.length === 0) return undefined;
  return { lower: Math.max(...bounds.map(({ lower }) => lower)), upper: Math.min(...bounds.map(({ upper }) => upper)) };
}

const indicator = (atoms, index) => atoms.map(({ truths }) => (truths[index] ? 1 : 0));

// the linear constraints over atom probabilities: they sum to 1, and each constraint holds
function linearConstraints(atoms, constraints) {
  const total = { coefficients: atoms.map(() => 1), relation: "=", rhs: 1 };
  const bounds = constraints.flatMap(({ proposition, lower, upper }) => {
    const coefficients = indicator(atoms, proposition);
    if (lower === upper) return [{ coefficients, relation: "=", rhs: lower }];
    return [
      ...(lower > 0 ? [{ coefficients, relation: ">=", rhs: lower }] : []),
      ...(upper < 1 ? [{ coefficients, relation: "<=", rhs: upper }] : []),
    ];
  });
  return [total, ...bounds];
}

// the least and most probability `objective` (one coefficient per atom) can have, or null if the constraints are incoherent
function objectiveRange(atoms, constraints, objective) {
  const linear = linearConstraints(atoms, constraints);
  const max = solveLP(objective, linear);
  if (max.status !== "optimal") return null;
  const min = solveLP(objective.map((a) => -a), linear);
  return [clamp(-min.value), clamp(max.value)];
}

// rounding error can take a probability a hair outside [0, 1]
const clamp = (p) => Math.min(1, Math.max(0, p));

export const isCoherent = (atoms, constraints) => solveLP(atoms.map(() => 0), linearConstraints(atoms, constraints)).status === "optimal";

// The coherent range [min, max] of proposition `index` given the constraints on the others: the
// values its own credence can take, or null if the others are incoherent by themselves.
export function coherentInterval(atoms, constraints, index) {
  const others = constraints.filter(({ proposition }) => proposition !== index);
  return objectiveRange(atoms, others, indicator(atoms, index));
}

const coherentIntervals = (atoms, constraints, propositionCount) =>
  [...new Array(propositionCount).keys()].map((index) => coherentInterval(atoms, constraints, index));

// The coherent range of each of `propositionCount` propositions (see coherentInterval), or null if
// the constraints are incoherent.
export const coherentRanges = (atoms, constraints, propositionCount) =>
  isCoherent(atoms, constraints) ? coherentIntervals(atoms, constraints, propositionCount) : null;

// Whether a credence {lower, upper} is coherent with `interval`, its proposition's coherent range
// given the other constraints: whether they overlap (for a range, Pr may be anywhere within it).
export const fitsInterval = ({ lower, upper }, [min, max]) => lower <= max + 1e-9 && upper >= min - 1e-9;

// the least a range's bounds are apart, so that it stays a range (lower = upper is an exact credence)
const RANGE_GAP = 0.01;

// A credence with its bound `handle` ("lower" or "upper"; both, for an exact credence) moved to
// `value`, stopped where it would stop being coherent with `interval` (null: the other constraints
// are incoherent anyway, so it isn't stopped) and, for a range, RANGE_GAP short of the other bound.
export function movedCredence(credence, handle, value, interval) {
  const [min, max] = interval ?? [0, 1];
  const clamp = (p, low, high) => Math.min(high, Math.max(low, p));
  if (credence.lower === credence.upper) {
    const p = clamp(value, min, max);
    return { lower: p, upper: p };
  }
  if (handle === "lower") return { ...credence, lower: clamp(value, 0, Math.min(max, credence.upper - RANGE_GAP)) };
  return { ...credence, upper: clamp(value, Math.max(min, credence.lower + RANGE_GAP), 1) };
}

// an exact credence widened to a range around it, ±`width`, within [0, 1]
export const asRange = ({ lower, upper }, width = 0.1) => ({ lower: Math.max(0, lower - width), upper: Math.min(1, upper + width) });

// a range narrowed to an exact credence: its midpoint, moved into `interval` if it's coherent elsewhere
export const asExact = ({ lower, upper }, interval) => movedCredence({ lower: 0, upper: 0 }, "lower", (lower + upper) / 2, interval);

// A minimal incoherent subset of incoherent `constraints`: dropping any one of them makes the rest
// coherent. Found by dropping each constraint in turn and keeping it out if the rest stay incoherent.
export function minimalConflict(atoms, constraints) {
  return constraints.reduce((kept, constraint) => {
    const without = kept.filter((other) => other !== constraint);
    return isCoherent(atoms, without) ? kept : without;
  }, constraints);
}

// whether, in every atom, proposition `a` holding means proposition `b` holds
export const implies = (atoms, a, b) => atoms.every(({ truths }) => !truths[a] || truths[b]);

// The maximum-entropy distribution over worlds that satisfies coherent `constraints`, as the
// probability of each atom. Within an atom it's uniform over the atom's worlds, so it's the
// distribution over atoms closest (in relative entropy) to their sizes. Found by cyclic
// I-projection (Bregman's method): each constraint in turn rescales the atoms where its
// proposition holds until it's met, keeping a multiplier for each bound so that a bound that's
// no longer binding can be relaxed again.
export function maxEntropy(atoms, constraints, { sweeps = 2000, tolerance = 1e-12 } = {}) {
  const linear = linearConstraints(atoms, constraints);
  // atoms that no coherent distribution gives weight are out; every other atom gets some
  const support = atoms.map((_, a) => solveLP(atoms.map((_, b) => (a === b ? 1 : 0)), linear).value > 1e-9);
  const size = atoms.reduce((sum, atom, a) => sum + (support[a] ? atom.worlds : 0), 0);
  const p = atoms.map((atom, a) => (support[a] ? atom.worlds / size : 0));
  const bounds = halfSpaces(atoms, constraints).filter(({ inside }) => {
    const covered = atoms.filter((_, a) => support[a] && inside[a]).length;
    return covered > 0 && covered < support.filter(Boolean).length; // otherwise it holds whatever the weights
  });
  const multipliers = bounds.map(() => 0);
  for (let sweep = 0; sweep < sweeps; sweep++) {
    let largestStep = 0;
    bounds.forEach(({ inside, atLeast, isEquality }, k) => {
      const mass = p.reduce((sum, q, a) => sum + (inside[a] ? q : 0), 0);
      let step = Math.log((atLeast * (1 - mass)) / (mass * (1 - atLeast)));
      if (!isEquality) step = Math.max(step, -multipliers[k]);
      multipliers[k] += step;
      const scaled = p.map((q, a) => (inside[a] ? q * Math.exp(step) : q));
      const total = scaled.reduce((sum, q) => sum + q, 0);
      scaled.forEach((q, a) => (p[a] = q / total));
      largestStep = Math.max(largestStep, Math.abs(step));
    });
    if (largestStep < tolerance) break;
  }
  return p;
}

// each constraint as Pr(inside) ≥ atLeast (= with isEquality), with `inside` an indicator over atoms
function halfSpaces(atoms, constraints) {
  return constraints.flatMap(({ proposition, lower, upper }) => {
    const inside = atoms.map(({ truths }) => truths[proposition]);
    const outside = inside.map((holds) => !holds);
    if (lower === upper) return [{ inside, atLeast: lower, isEquality: true }];
    return [
      ...(lower > 0 ? [{ inside, atLeast: lower }] : []),
      ...(upper < 1 ? [{ inside: outside, atLeast: 1 - upper }] : []),
    ];
  });
}

// What `constraints` say about `propositionCount` propositions:
//   intervals: each one's coherent range given the constraints on the others (see coherentInterval);
//   ranges: the intervals, or null if the constraints are incoherent;
//   conflict: if they're incoherent, a minimal set of them that conflicts, else null;
//   implications: [a, b] for each proposition a in the conflict that implies another, b;
//   estimates: if `withMaxEntropy` and they're coherent, each one's max-entropy probability.
export function assess(atoms, constraints, propositionCount, withMaxEntropy) {
  const intervals = coherentIntervals(atoms, constraints, propositionCount);
  if (!isCoherent(atoms, constraints)) {
    const conflict = minimalConflict(atoms, constraints);
    const involved = [...new Set(conflict.map(({ proposition }) => proposition))];
    const implications = involved.flatMap((a) => involved.filter((b) => b !== a && implies(atoms, a, b)).map((b) => [a, b]));
    return { intervals, ranges: null, conflict, implications, estimates: null };
  }
  const estimates = withMaxEntropy ? propositionProbabilities(atoms, maxEntropy(atoms, constraints), propositionCount) : null;
  return { intervals, ranges: intervals, conflict: null, implications: [], estimates };
}

// the probability of each proposition under `atomProbabilities`
export const propositionProbabilities = (atoms, atomProbabilities, propositionCount) =>
  [...new Array(propositionCount).keys()].map((index) => atoms.reduce((sum, { truths }, a) => sum + (truths[index] ? atomProbabilities[a] : 0), 0));
