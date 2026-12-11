import React, { useState, useRef, useMemo } from "react";

import 'bootstrap/dist/css/bootstrap.min.css';
import 'vis-network/styles/vis-network.css';
import 'katex/dist/katex.min.css';

import '../styles/panel_styles.css';
import '../styles/spec_styles.css';

import Button from 'react-bootstrap/Button';

import { known, knownSeparations, conditionals } from "../classes";
import { INCLUSION, EXCLUSION, assumed, deriveInclusions, deriveExclusions, contradictions } from "../relations";
import { edgeId } from "../graphEdges";

import { CheckFormComp, useTickedClasses } from "../components/checkForm";
import { ClassGraphComp } from "../components/classGraph";
import { HypothesisKindToggle, HypothesisList, ContradictionWarnings } from "../components/hypotheses";
import { hypothesisColour } from "../utils";
import { ControlButtonComp } from "../components/controlPanel";
import { NavComp } from "../components/mainNav";
import { PresetsComp } from "../components/presets";
import { useUrlParam, classesParam, hypothesesParam } from "../urlState";

// whether both ends of a hypothesis are ticked, so it can be drawn
const isShownAmong = (ticked) => ({ from, to }) => ticked.includes(from) && ticked.includes(to);

// adds a hypothesis, replacing any other about the same two classes in the same order
const withHypothesis = (hypotheses, hypothesis) => [
    ...hypotheses.filter(({ from, to }) => from !== hypothesis.from || to !== hypothesis.to),
    hypothesis,
];

const ofKind = (kind) => (hypothesis) => hypothesis.kind === kind;

// a drawn hypothesis: a dashed arrow in its colour, slashed for an exclusion
const hypothesisEdge = ({ from, kind, to }) => (
    { id: "hypothesis" + edgeId(from, to), from, to, color: hypothesisColour(kind), arrowEnds: ["to"], dashes: true, slashed: kind === EXCLUSION }
);

//left: the known landscape, where hypotheses are drawn as arrows. right: everything that follows from them
// what one of the two graphs shows, at its top
const SpecCaption = ({ title, subtitle }) => (
    <div className="spec-caption">
        <div className="spec-caption-title">{title}</div>
        {subtitle && <div className="spec-caption-subtitle">{subtitle}</div>}
    </div>
);

const SpecPage = () => {

    const hypothesisGraphRef = useRef();
    const consequenceGraphRef = useRef();

    const [tickedNodes, changeTicked, setTickedNodes] = useTickedClasses(["P", "NP", "BPP", "PSPACE", "EXP"]); //these are the default selected nodes for now
    const [layoutKey, setLayoutKey] = useState(0);
    const [hypotheses, setHypotheses] = useState([]); //drawn hypotheses, as {from, kind, to}
    const [kind, setKind] = useState(INCLUSION); //the kind of hypothesis drawn next
    useUrlParam("classes", tickedNodes, setTickedNodes, classesParam);
    useUrlParam("hypotheses", hypotheses, setHypotheses, hypothesesParam);

    const inclusions = useMemo(() => deriveInclusions(known, hypotheses.filter(ofKind(INCLUSION)), conditionals), [hypotheses]);
    // known exclusions first, so that those that are known are explained as known
    const assumedExclusions = useMemo(() => [...knownSeparations, ...hypotheses.filter(ofKind(EXCLUSION)).map(assumed)], [hypotheses]);
    const conflicts = useMemo(() => contradictions(inclusions, assumedExclusions), [inclusions, assumedExclusions]);
    // nothing is derived from a contradicted exclusion, as anything would follow from it
    const exclusions = useMemo(() => {
        const isContradicted = (exclusion) => conflicts.some(({ from, to }) => from === exclusion.from && to === exclusion.to);
        return deriveExclusions(inclusions, assumedExclusions.filter((exclusion) => !isContradicted(exclusion)), conditionals);
    }, [inclusions, assumedExclusions, conflicts]);

    //hypotheses with an unticked end still hold, but can't be drawn, so they're listed instead
    const isShown = isShownAmong(tickedNodes);
    const hiddenHypotheses = hypotheses.filter((hypothesis) => !isShown(hypothesis));

    const hypothesisEdges = useMemo(() => hypotheses.filter(isShownAmong(tickedNodes)).map(hypothesisEdge), [hypotheses, tickedNodes]);

    const drawHypothesis = (from, to) => setHypotheses((prevHypotheses) => withHypothesis(prevHypotheses, { from, kind, to }));

    return (
        <main>

            <div className="everything-container">
                <NavComp />

                <div className="spec-mid">
                    <SpecCaption title="Hypotheses" subtitle={"Drag from A to B to assume A " + kind + " B"} />
                    <div className="spec-kind-toggle">
                        <HypothesisKindToggle kind={kind} onChange={setKind} />
                    </div>
                    <ClassGraphComp tickedNodes={tickedNodes} onTick={changeTicked} inclusions={known} graphRef={hypothesisGraphRef} layoutKey={layoutKey} extraEdges={hypothesisEdges} onDrawEdge={drawHypothesis} />
                </div>

                <div className="spec-turnstile" aria-hidden="true">⊢</div>

                <div className="spec-right">
                    <SpecCaption title="Implications" />
                    <div className="spec-contradictions">
                        <ContradictionWarnings contradictions={conflicts} inclusions={inclusions} />
                    </div>
                    <ClassGraphComp tickedNodes={tickedNodes} onTick={changeTicked} inclusions={inclusions} exclusions={exclusions} graphRef={consequenceGraphRef} layoutKey={layoutKey} />
                </div>

                <PresetsComp onChoose={setTickedNodes} />
                <CheckFormComp ticked={tickedNodes} changeFunc={changeTicked} />
                <ControlButtonComp graphRef={consequenceGraphRef} onResetLayout={() => setLayoutKey((key) => key + 1)}>
                    <Button onClick={() => setHypotheses([])}>Clear hypotheses</Button>
                    {hiddenHypotheses.length > 0 && (
                        <div className="spec-hidden-hypotheses">
                            <HypothesisList label="Also assuming:" hypotheses={hiddenHypotheses} />
                        </div>
                    )}
                </ControlButtonComp>

            </div>

        </main>
    )
}

export default SpecPage
