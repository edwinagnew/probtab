// Reasoning under hypotheses: the hypotheses drawn ({from, kind, to}, with kind ⊆ or ⊄),
// kept in the URL as hypotheses=, and everything that follows from them and what is known.

import { useMemo, useState } from "react";

import { useLandscape } from "./landscapes";
import { INCLUSION, EXCLUSION, assumed, deriveInclusions, deriveExclusions, contradictions } from "./relations";
import { edgeId } from "./graphEdges";
import { hypothesisColour } from "./utils";
import { useUrlParam, hypothesesParam } from "./urlState";

// the tool that drags classes around instead of drawing hypotheses
export const MOVE = "move";

// what is known in a landscape, with no hypotheses applied
const knownWorld = ({ known, separations }) => ({ inclusions: known, exclusions: separations, contradictions: [] });

const ofKind = (kind) => (hypothesis) => hypothesis.kind === kind;

// The inclusions and exclusions that follow from `hypotheses` and what is known in the landscape, and the
// exclusions (assumed or known) that the inclusions contradict
function consequences(hypotheses, { known, knownSeparations, conditionals }) {
    const inclusions = deriveInclusions(known, hypotheses.filter(ofKind(INCLUSION)), conditionals);
    // known exclusions first, so that those that are known are explained as known
    const assumedExclusions = [...knownSeparations, ...hypotheses.filter(ofKind(EXCLUSION)).map(assumed)];
    const conflicts = contradictions(inclusions, assumedExclusions);
    // nothing is derived from a contradicted exclusion, as anything would follow from it
    const isContradicted = (exclusion) => conflicts.some(({ from, to }) => from === exclusion.from && to === exclusion.to);
    const exclusions = deriveExclusions(inclusions, assumedExclusions.filter((exclusion) => !isContradicted(exclusion)), conditionals);
    return { inclusions, exclusions, contradictions: conflicts };
}

// whether both ends of a hypothesis are ticked, so it can be drawn
const isShownAmong = (ticked) => ({ from, to }) => ticked.includes(from) && ticked.includes(to);

// removes the hypothesis about `from` and `to`, in that order
const withoutHypothesis = (hypotheses, { from, to }) => hypotheses.filter((hypothesis) => hypothesis.from !== from || hypothesis.to !== to);

// adds a hypothesis, replacing any other about the same two classes in the same order
const withHypothesis = (hypotheses, hypothesis) => [...withoutHypothesis(hypotheses, hypothesis), hypothesis];

// a drawn hypothesis: a dashed arrow in its colour, slashed for an exclusion
const hypothesisEdge = ({ from, kind, to }) => (
    { id: "hypothesis" + edgeId(from, to), from, to, color: hypothesisColour(kind), arrowEnds: ["to"], dashes: true, slashed: kind === EXCLUSION }
);

// The hypotheses, the tool drawing them (⊆, ⊄ or MOVE), and what follows, among the ticked classes of the landscape shown.
// While `isApplied` is false the hypotheses are kept but don't apply, and like no hypotheses at all,
// they're left out of the URL.
// Returns:
//   inclusions, exclusions, contradictions: what follows
//   hypothesisEdges: the hypotheses that can be drawn among the ticked classes, as vis-network edges
//   hiddenHypotheses: those that can't, as one of their classes isn't ticked
//   drawHypothesis(from, to): assumes from (tool) to; null while the tool is MOVE
//   removeHypothesis({from, to}): drops the hypothesis from `from` to `to` (or its edge)
export function useConditionalWorld(tickedNodes, isApplied = true) {
    const [hypotheses, setHypotheses] = useState([]);
    const [tool, setTool] = useState(INCLUSION);
    const landscape = useLandscape();
    const param = useMemo(() => hypothesesParam(landscape.classNames), [landscape]);
    useUrlParam("hypotheses", isApplied && hypotheses.length > 0 ? hypotheses : null, setHypotheses, param);

    const world = useMemo(() => (isApplied ? consequences(hypotheses, landscape) : knownWorld(landscape)), [isApplied, hypotheses, landscape]);
    const hypothesisEdges = useMemo(() => hypotheses.filter(isShownAmong(tickedNodes)).map(hypothesisEdge), [hypotheses, tickedNodes]);
    const isShown = isShownAmong(tickedNodes);

    return {
        ...world,
        hypothesisEdges,
        hiddenHypotheses: hypotheses.filter((hypothesis) => !isShown(hypothesis)),
        tool,
        setTool,
        drawHypothesis: tool === MOVE ? null : (from, to) => setHypotheses((previous) => withHypothesis(previous, { from, kind: tool, to })),
        removeHypothesis: (hypothesis) => setHypotheses((previous) => withoutHypothesis(previous, hypothesis)),
        clearHypotheses: () => setHypotheses([]),
    };
}
