import React, { useMemo, useState, useRef } from "react";

import 'bootstrap/dist/css/bootstrap.min.css';
import 'vis-network/styles/vis-network.css';
import 'katex/dist/katex.min.css';

import '../styles/panel_styles.css';
import '../styles/spec_styles.css';

import Button from 'react-bootstrap/Button';

import { useLandscape } from "../landscapes";
import { useConditionalWorld } from "../conditionalWorld";

import { CheckFormComp, useTickedClasses } from "../components/checkForm";
import { ClassGraphComp } from "../components/classGraph";
import { GraphCaption, HypothesisTools, HypothesisList, ContradictionWarnings, toolHint } from "../components/hypotheses";
import { ControlButtonComp } from "../components/controlPanel";
import { NavComp } from "../components/mainNav";
import { PresetsComp } from "../components/presets";
import { useUrlParam, classesParam } from "../urlState";

//left: the known landscape, where hypotheses are drawn as arrows. right: everything that follows from them

const SpecPage = () => {

    const hypothesisGraphRef = useRef();
    const consequenceGraphRef = useRef();

    const [tickedNodes, changeTicked, setTickedNodes] = useTickedClasses(["P", "NP", "BPP", "PSPACE", "EXP"]); //these are the default selected nodes for now
    const [layoutKey, setLayoutKey] = useState(0);
    const { known, classNames } = useLandscape();
    useUrlParam("classes", tickedNodes, setTickedNodes, useMemo(() => classesParam(classNames), [classNames]));
    const world = useConditionalWorld(tickedNodes);

    return (
        <main>

            <div className="everything-container">
                <NavComp />

                <div className="spec-mid">
                    <GraphCaption title="Hypotheses" subtitle={toolHint(world.tool)} />
                    <div className="spec-tools">
                        <HypothesisTools tool={world.tool} onChange={world.setTool} />
                    </div>
                    <ClassGraphComp tickedNodes={tickedNodes} onTick={changeTicked} inclusions={known} graphRef={hypothesisGraphRef} layoutKey={layoutKey} extraEdges={world.hypothesisEdges} onDrawEdge={world.drawHypothesis} onRemoveEdge={world.removeHypothesis} />
                </div>

                <div className="turnstile spec-turnstile" aria-hidden="true">⊢</div>

                <div className="spec-right">
                    <GraphCaption title="Implications" />
                    <div className="spec-contradictions">
                        <ContradictionWarnings contradictions={world.contradictions} inclusions={world.inclusions} />
                    </div>
                    <ClassGraphComp tickedNodes={tickedNodes} onTick={changeTicked} inclusions={world.inclusions} exclusions={world.exclusions} graphRef={consequenceGraphRef} layoutKey={layoutKey} />
                </div>

                <PresetsComp onChoose={setTickedNodes} />
                <CheckFormComp ticked={tickedNodes} changeFunc={changeTicked} />
                <ControlButtonComp graphRef={consequenceGraphRef} onResetLayout={() => setLayoutKey((key) => key + 1)}>
                    <Button onClick={world.clearHypotheses}>Clear hypotheses</Button>
                    {world.hiddenHypotheses.length > 0 && (
                        <div className="spec-hidden-hypotheses">
                            <HypothesisList label="Also assuming:" hypotheses={world.hiddenHypotheses} onRemove={world.removeHypothesis} />
                        </div>
                    )}
                </ControlButtonComp>

            </div>

        </main>
    )
}

export default SpecPage
