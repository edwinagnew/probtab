// Inspect's credences (docs/speculate.md): the presets' views and yours, what each says about the
// statements listed and the inclusions drawn, and how an inclusion's edge is coloured from it.

import { ramp } from "./colours";
import { asProposition, assess, atomsOf, boundsOn, presetConstraints, sameProposition } from "./credences";
import { HYPOTHETICAL_EXCLUSION_COLOUR, HYPOTHETICAL_INCLUSION_COLOUR } from "./utils";

export const MINE = "mine";

// The proposition A = B for an edge A ⊆ B from graphEdges that may or may not be strict: null for an
// equality, or an inclusion known to be strict, whose classes are known to be equal or not.
export const collapseOf = ({ from, to, isEquality, strict }) =>
  isEquality || strict ? null : asProposition({ classes: [from, to], relation: "=" });

export const indexOf = (propositions, proposition) => propositions.findIndex((other) => sameProposition(other, proposition));

// `statements` followed by the collapse of each of `edges` that no statement says already
export function withCollapses(statements, edges) {
  const propositions = [...statements];
  for (const collapse of edges.map(collapseOf)) {
    if (collapse && indexOf(propositions, collapse) < 0) propositions.push(collapse);
  }
  return propositions;
}

// a view with what its constraints say about `propositions` over `atoms`, max-entropy estimates included
const assessed = (view, constraints, propositions, atoms) => ({ ...view, constraints, assessment: assess(atoms, constraints, propositions.length, true) });

// a preset from credences.json as a view of `propositions`, leaving out what it says about any others
export const presetView = (preset, propositions, atoms) =>
  assessed(preset, presetConstraints(preset, propositions).filter(({ proposition }) => proposition >= 0), propositions, atoms);

// your credences ({[id]: {lower, upper}}) as a view of `propositions`
export const mineView = (credences, propositions, atoms) =>
  assessed({ id: MINE, name: "Mine" }, propositions.flatMap(({ id }, index) => (credences[id] ? [{ proposition: index, ...credences[id] }] : [])), propositions, atoms);

// A preset's credences, one per proposition it bounds, as yours ({[id]: {lower, upper}})
export const credencesFrom = (view, propositions) =>
  Object.fromEntries(propositions.flatMap(({ id }, index) => {
    const bounds = boundsOn(view.constraints, index);
    return bounds ? [[id, bounds]] : [];
  }));

// What `view` says about proposition `index`: the bounds [lower, upper] it gives it, if it gives any
// (`isGiven`), otherwise its coherent range (null if the view is incoherent); its max-entropy
// estimate, if coherent; and the estimates (from credences.json) the bounds come from.
export function credenceIn(view, index) {
  const given = boundsOn(view.constraints, index);
  return {
    range: given ? [given.lower, given.upper] : view.assessment.ranges?.[index] ?? null,
    isGiven: Boolean(given),
    estimate: view.assessment.estimates?.[index],
    sources: view.constraints.filter(({ proposition, estimate }) => proposition === index && estimate).map(({ estimate }) => estimate),
  };
}

// the colour of an even chance, and of max-entropy estimates
export const AMBER = "#b07a2a";

// An edge's colour, from red for classes surely different, through amber, to green for classes surely equal:
// the conditional world's colours for exclusions and inclusions
export const EQUALITY_RAMP = [HYPOTHETICAL_EXCLUSION_COLOUR, AMBER, HYPOTHETICAL_INCLUSION_COLOUR];
export const equalityColour = (probability) => ramp(EQUALITY_RAMP, probability);

export const percent = (p) => (p > 0 && p < 0.005 ? "<1%" : Math.round(p * 100) + "%");

const NO_STYLES = {};

// How `view` has `edges` drawn, as vis-network options by edge id: each inclusion that may be strict
// coloured by how likely its classes are equal (by max entropy), with that as its tooltip. Those known to be
// strict or equal are left black, as are all while `view` is incoherent.
export function edgeStyles(edges, propositions, view) {
  const { estimates } = view.assessment;
  if (!estimates) return NO_STYLES;
  return Object.fromEntries(edges.flatMap((edge) => {
    const collapse = collapseOf(edge);
    const estimate = collapse ? estimates[indexOf(propositions, collapse)] : undefined;
    return estimate === undefined ? [] : [[edge.id, { color: equalityColour(estimate), title: `${edge.from} = ${edge.to}: ${percent(estimate)}` }]];
  }));
}

// the indexes of the propositions `view` gives bounds on: the statements it lists
export const givenIndexes = (view, propositions) => propositions.flatMap((_, index) => (boundsOn(view.constraints, index) ? [index] : []));

// A credence to start yours in `proposition` at: its max-entropy estimate given your other `credences` on
// `worlds`, to the nearest percent, or an even chance while they're incoherent
export function startingCredence(credences, propositions, worlds, proposition) {
  const listed = indexOf(propositions, proposition) >= 0 ? propositions : [...propositions, proposition];
  const { estimates } = mineView(credences, listed, atomsOf(worlds, listed)).assessment;
  const p = Math.round((estimates?.[indexOf(listed, proposition)] ?? 0.5) * 100) / 100;
  return { lower: p, upper: p };
}

const cents = (price) => Math.round(price * 1000) / 10 + "¢";

// what an estimate (credences.json) says, in short, as RichText: its source and figures
export function estimateSummary({ poll, market, source }) {
  if (poll) return `${source.short}: ${percent(poll.agree / poll.respondents)} of ${poll.respondents} said yes to ${poll.question}`;
  return `${source.short}: ${cents(market.provedTrue)} on proved by ${market.by}, ${cents(market.provedFalse)} on disproved`;
}
