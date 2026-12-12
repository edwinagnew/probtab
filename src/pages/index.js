import React, { useMemo, useRef, useState } from "react";

import 'bootstrap/dist/css/bootstrap.min.css';
import 'vis-network/styles/vis-network.css';
import 'katex/dist/katex.min.css';

import '../styles/panel_styles.css';

import Form from 'react-bootstrap/Form';

import { useConditionalWorld } from "../conditionalWorld";
import { DEFAULT_LANDSCAPE, LandscapeContext, landscapeWithId, useLandscape } from "../landscapes";

import { CheckFormComp, useTickedClasses } from "../components/checkForm";
import { ClassGraphComp } from "../components/classGraph";
import { ControlButtonComp } from "../components/controlPanel";
import { ContradictionWarnings, GraphCaption } from "../components/hypotheses";
import { LandscapeSelect } from "../components/landscapeSelect";
import { NavComp } from "../components/mainNav";
import { PresetsComp } from "../components/presets";
import { WorldPanel } from "../components/worldPanel";
import { useUrlParam, dropUrlParams, classesParam, flagParam, landscapeParam } from "../urlState";
import { recentreGraph } from "../utils";

// whether `value` has ever been true
function useHasBeenTrue(value) {
  const [hasBeen, setHasBeen] = useState(value);
  if (value && !hasBeen) setHasBeen(true);
  return hasBeen;
}

// The landscape chosen (kept in the URL as landscape=, unless it's the default), shown afresh whenever
// it changes: its classes and hypotheses mean nothing in another landscape, so they're dropped.
const IndexPage = () => {
  const [landscapeId, setLandscapeId] = useState(DEFAULT_LANDSCAPE.id);
  useUrlParam("landscape", landscapeId === DEFAULT_LANDSCAPE.id ? null : landscapeId, setLandscapeId, landscapeParam);
  const landscape = landscapeWithId(landscapeId) ?? DEFAULT_LANDSCAPE;

  const chooseLandscape = (id) => {
    dropUrlParams(["classes", "hypotheses"]);
    setLandscapeId(id);
  };

  return (
    <LandscapeContext.Provider value={landscape}>
      <Inspect key={landscape.id} onChooseLandscape={chooseLandscape}/>
    </LandscapeContext.Provider>
  );
};

// The landscape's classes and the relations between them. With the conditional world open, hypotheses
// are drawn on a panel beside the controls, and the main graph, to its right, shows what follows from them.
const Inspect = ({ onChooseLandscape }) => {

  const graphRef = useRef();
  const hypothesisGraphRef = useRef();
  const { classNames, defaultClasses } = useLandscape();

  const [layoutKey, setLayoutKey] = useState(0);
  const [tickedNodes, changeTicked, setTickedNodes] = useTickedClasses(defaultClasses);
  const [isWorldOpen, setWorldOpen] = useState(false);
  useUrlParam("classes", tickedNodes, setTickedNodes, useMemo(() => classesParam(classNames), [classNames]));
  useUrlParam("world", isWorldOpen || null, setWorldOpen, flagParam);
  const world = useConditionalWorld(tickedNodes, setTickedNodes, isWorldOpen);
  const hasOpenedWorld = useHasBeenTrue(isWorldOpen);

  // vis-network keeps its zoom in proportion to the canvas's width as the stage resizes, so once
  // the stage has slid to make room for the conditional world, or taken it back, the graph is fitted to it
  const fitOnceSettled = (event) => {
    if (event.target === event.currentTarget && event.propertyName === "left" && graphRef.current) recentreGraph(graphRef.current);
  };

  return (
      <main>

        <div className={"everything-container" + (isWorldOpen ? " world-open" : "")}>
          <NavComp/>

          {hasOpenedWorld && (
            <WorldPanel world={world} tickedNodes={tickedNodes} onTick={changeTicked} graphRef={hypothesisGraphRef} layoutKey={layoutKey}
              onClose={() => setWorldOpen(false)}/>
          )}
          <div className="turnstile world-turnstile" aria-hidden="true">⊢</div>

          <div className="inspect-stage" onTransitionEnd={fitOnceSettled}>
            {isWorldOpen && (
              <header className="world-header">
                <GraphCaption title="…then"/>
              </header>
            )}
            <div className="world-graph">
              {isWorldOpen && (
                <div className="world-contradictions">
                  <ContradictionWarnings contradictions={world.contradictions} inclusions={world.inclusions}/>
                </div>
              )}
              <ClassGraphComp tickedNodes={tickedNodes} onTick={changeTicked} inclusions={world.inclusions} exclusions={world.exclusions}
                graphRef={graphRef} layoutKey={layoutKey}/>
            </div>
          </div>

          <div className="inspect-controls">
            <ControlButtonComp graphRef={graphRef} onResetLayout={() => setLayoutKey((key) => key + 1)}>
              <Form.Check type="switch" id="conditional-world" className="world-switch" label="Conditional world" checked={isWorldOpen} onChange={(event) => setWorldOpen(event.target.checked)} />
            </ControlButtonComp>
            <LandscapeSelect onChoose={onChooseLandscape}/>
            <PresetsComp onChoose={setTickedNodes}/>
            <CheckFormComp ticked={tickedNodes} changeFunc={changeTicked}/>
          </div>

        </div>

      </main>
  )
}

export default IndexPage

export const Head = () => <title>The Problematic Table</title>
