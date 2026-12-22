// The Speculate page's views (docs/speculate.md): the presets' credences and yours, what each says
// about the statements listed and the inclusions drawn, and how an inclusion's edge is drawn from it.

import { assess, boundsOn, presetConstraints, sameProposition } from "./credences";

export const MINE = "mine";

// The proposition A = B for an edge A ⊆ B from graphEdges that may or may not be strict: null for an
// equality, or an inclusion known to be strict, whose classes are known to be equal or not.
export const collapseOf = ({ from, to, isEquality, strict }) =>
  isEquality || strict ? null : { id: from + "=" + to, classes: [from, to], relation: "=" };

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

// edges' widths, in pixels: thin for classes likely equal, thick for classes likely different
export const EDGE_WIDTHS = { min: 1, max: 6 };

// the width for classes equal with `probability`: thinner by its square root, so that differences among
// small probabilities, where most estimates are, still show
export const collapseWidth = (probability) => EDGE_WIDTHS.max - (EDGE_WIDTHS.max - EDGE_WIDTHS.min) * Math.sqrt(probability);

export const percent = (p) => (p > 0 && p < 0.005 ? "<1%" : Math.round(p * 100) + "%");

// How `view` has the inclusion edges among `edges` drawn, as vis-network options by edge id: each one
// that may be strict as thick as its classes are likely different (by max entropy), with that as its
// tooltip; each known to be strict at the widest. Edges are left as they are while `view` is incoherent.
export function edgeStyles(edges, propositions, view) {
  return Object.fromEntries(edges.flatMap((edge) => {
    if (edge.strict) return [[edge.id, { width: EDGE_WIDTHS.max }]];
    const collapse = collapseOf(edge);
    const estimate = collapse ? view.assessment.estimates?.[indexOf(propositions, collapse)] : undefined;
    if (estimate === undefined) return [];
    return [[edge.id, { width: collapseWidth(estimate), title: `${edge.from} = ${edge.to}: ${percent(estimate)}` }]];
  }));
}

const cents = (price) => Math.round(price * 1000) / 10 + "¢";

// what an estimate (credences.json) says, in short, as RichText: its source and figures
export function estimateSummary({ poll, market, source }) {
  if (poll) return `${source.short}: ${percent(poll.agree / poll.respondents)} of ${poll.respondents} said yes to ${poll.question}`;
  return `${source.short}: ${cents(market.provedTrue)} on proved by ${market.by}, ${cents(market.provedFalse)} on disproved`;
}
