import React, { useState, useRef, useMemo } from "react";

import 'bootstrap/dist/css/bootstrap.min.css';
import 'vis-network/styles/vis-network.css';
import 'katex/dist/katex.min.css';

import '../styles/panel_styles.css';
import '../styles/spec_styles.css';

import Button from 'react-bootstrap/Button';

import { comp_dict, known, conditionals } from "../classes";
import { deriveInclusions } from "../relations";

import { CheckFormComp, useTickedClasses } from "../components/checkForm";
import { ClassGraphComp, HYPOTHETICAL_COLOUR } from "../components/classGraph";
import { ControlButtonComp } from "../components/controlPanel";
import { NavComp } from "../components/mainNav";
import { PresetsComp } from "../components/presets";
import { useUrlParam, classesParam, hypothesesParam } from "../urlState";

// whether both ends of a hypothesis are ticked, so it can be drawn
const isShownAmong = (ticked) => ({ from, to }) => ticked.includes(from) && ticked.includes(to);

// adds a hypothesis unless it's already there
const withHypothesis = (hypotheses, { from, to }) =>
    hypotheses.some((other) => other.from === from && other.to === to) ? hypotheses : [...hypotheses, { from, to }];

//left: the known landscape, where hypotheses are drawn as arrows. right: everything that follows from them
const SpecPage = () => {

    const hypothesisGraphRef = useRef();
    const consequenceGraphRef = useRef();

    const [tickedNodes, changeTicked, setTickedNodes] = useTickedClasses(["P", "NP", "BPP", "PSPACE", "EXP"]); //these are the default selected nodes for now
    const [layoutKey, setLayoutKey] = useState(0);
    const [hypotheses, setHypotheses] = useState([]); //drawn inclusions, as {from, to}
    useUrlParam("classes", tickedNodes, setTickedNodes, classesParam);
    useUrlParam("hypotheses", hypotheses, setHypotheses, hypothesesParam);

    const consequences = useMemo(() => deriveInclusions(known, hypotheses, conditionals), [hypotheses]);

    //hypotheses with an unticked end still hold, but can't be drawn, so they're listed instead
    const isShown = isShownAmong(tickedNodes);
    const hiddenHypotheses = hypotheses.filter((hypothesis) => !isShown(hypothesis));

    const hypothesisEdges = useMemo(() => hypotheses.filter(isShownAmong(tickedNodes)).map(({ from, to }) => (
        { id: "hypothesis_" + from + "_" + to, from, to, color: HYPOTHETICAL_COLOUR, arrowEnds: ["to"], dashes: true }
    )), [hypotheses, tickedNodes]);

    const drawingOptions = {
        manipulation: {
            enabled: false,
            addEdge: ({ from, to }, callback) => {
                if (from !== to) {
                    setHypotheses((prevHypotheses) => withHypothesis(prevHypotheses, { from, to }));
                }
                callback(null); //hypotheses are drawn from state, not by vis
            },
        },
    };

    return (
        <main>

            <div className="everything-container">
                <NavComp />

                <div className="spec-mid">
                    <p className="spec-caption">Hypotheses — draw an arrow A → B to assume A ⊆ B</p>
                    <ClassGraphComp tickedNodes={tickedNodes} onTick={changeTicked} inclusions={known} graphRef={hypothesisGraphRef} layoutKey={layoutKey} extraEdges={hypothesisEdges} options={drawingOptions} />
                </div>

                <div className="spec-right">
                    <p className="spec-caption">Consequences</p>
                    <ClassGraphComp tickedNodes={tickedNodes} onTick={changeTicked} inclusions={consequences} graphRef={consequenceGraphRef} layoutKey={layoutKey} />
                </div>

                <PresetsComp onChoose={setTickedNodes} />
                <CheckFormComp comp_dict={comp_dict} ticked={tickedNodes} changeFunc={changeTicked} />
                <ControlButtonComp graphRef={consequenceGraphRef} onResetLayout={() => setLayoutKey((key) => key + 1)}>
                    <Button onClick={() => hypothesisGraphRef.current.addEdgeMode()}>Draw hypothesis</Button>
                    <Button onClick={() => setHypotheses([])}>Clear hypotheses</Button>
                    {hiddenHypotheses.length > 0 && (
                        <small className="hidden-hypotheses">
                            Also assuming: {hiddenHypotheses.map(({ from, to }) => from + " ⊆ " + to).join(", ")}
                        </small>
                    )}
                </ControlButtonComp>

            </div>

        </main>
    )
}

export default SpecPage
