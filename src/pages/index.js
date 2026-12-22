import React, { useMemo, useRef, useState } from "react";

import 'bootstrap/dist/css/bootstrap.min.css';
import 'vis-network/styles/vis-network.css';
import 'katex/dist/katex.min.css';

import '../styles/panel_styles.css';

import { useConditionalWorld } from "../conditionalWorld";
import { DEFAULT_LANDSCAPE, LandscapeContext, landscapeWithId, useLandscape } from "../landscapes";
import { MINE } from "../speculate";
import { useGraphEdges } from "../useGraphEdges";
import { CREDENCES, KNOWN, WORLD, useMode } from "../useMode";
import { useSpeculation } from "../useSpeculation";

import { CheckFormComp, useTickedClasses } from "../components/checkForm";
import { ClassGraphComp } from "../components/classGraph";
import { GraphCaption } from "../components/common";
import { ControlButtonComp } from "../components/controlPanel";
import { CredencePanel } from "../components/credencePanel";
import { IncoherenceWarning, edgeCredences } from "../components/credenceViews";
import { ContradictionWarnings } from "../components/hypotheses";
import { LandscapeSelect } from "../components/landscapeSelect";
import { NavComp } from "../components/mainNav";
import { ModeSwitch } from "../components/modeSwitch";
import { PresetsComp } from "../components/presets";
import { WorldPanel } from "../components/worldPanel";
import { useUrlParam, dropUrlParams, classesParam, landscapeParam } from "../urlState";
import { recentreOnceSlid } from "../utils";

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

// The landscape's classes and the relations between them, in one of three modes (useMode.js): the known
// relations alone; a conditional world, its hypotheses drawn on a panel beside the controls, and the main
// graph, to its right, showing what follows from them; or credences, on a panel there, each edge of the
// main graph coloured by how likely its classes are equal. Each mode keeps its state while another is shown.
const Inspect = ({ onChooseLandscape }) => {

  const graphRef = useRef();
  const hypothesisGraphRef = useRef();
  const landscape = useLandscape();
  const { classNames, defaultClasses, texTerms } = landscape;
  const isAvailable = (mode) => mode !== CREDENCES || landscape.credences !== null;

  const [layoutKey, setLayoutKey] = useState(0);
  const [tickedNodes, changeTicked, setTickedNodes] = useTickedClasses(defaultClasses);
  const [mode, setMode] = useMode(isAvailable);
  useUrlParam("classes", tickedNodes, setTickedNodes, useMemo(() => classesParam(classNames), [classNames]));
  const world = useConditionalWorld(tickedNodes, setTickedNodes, mode === WORLD);
  const graph = useGraphEdges(tickedNodes, world.inclusions, world.exclusions);
  const speculation = useSpeculation(tickedNodes, graph.edges, mode === CREDENCES);
  const hasOpenedWorld = useHasBeenTrue(mode === WORLD);
  const hasOpenedCredences = useHasBeenTrue(mode === CREDENCES);
  const texOf = ({ classes: [a, b], relation }) => texTerms(a, b, relation);
  const showsCredences = mode === CREDENCES && !speculation.tooMany;
  const close = () => setMode(KNOWN);

  return (
      <main>

        <div className={"everything-container" + (mode !== KNOWN ? " world-open" : "") + (mode === CREDENCES ? " credences-open" : "")}>
          <NavComp/>

          {hasOpenedWorld && (
            <WorldPanel world={world} tickedNodes={tickedNodes} onTick={changeTicked} graphRef={hypothesisGraphRef} layoutKey={layoutKey}
              isOpen={mode === WORLD} onClose={close}/>
          )}
          {hasOpenedCredences && (
            <CredencePanel speculation={speculation} classes={tickedNodes} texOf={texOf} isOpen={mode === CREDENCES} onClose={close}/>
          )}
          <div className={"turnstile world-turnstile" + (mode === WORLD ? " is-shown" : "")} aria-hidden="true">⊢</div>

          <div className="inspect-stage" onTransitionEnd={recentreOnceSlid(graphRef)}>
            {mode === WORLD && (
              <header className="world-header">
                <GraphCaption title="…then"/>
              </header>
            )}
            <div className="world-graph">
              {mode !== KNOWN && (
                <div className="world-contradictions">
                  {mode === WORLD && <ContradictionWarnings contradictions={world.contradictions} inclusions={world.inclusions}/>}
                  {showsCredences && speculation.shown?.id === MINE && speculation.shown.assessment.conflict && (
                    <IncoherenceWarning view={speculation.shown} propositions={speculation.propositions} texOf={texOf}/>
                  )}
                </div>
              )}
              <ClassGraphComp tickedNodes={tickedNodes} onTick={changeTicked} {...graph}
                graphRef={graphRef} layoutKey={layoutKey}
                edgeStyle={speculation.edgeStyle} edgeSection={showsCredences ? edgeCredences(speculation, texOf) : undefined}/>
            </div>
          </div>

          <div className="inspect-controls">
            <ControlButtonComp graphRef={graphRef} onResetLayout={() => setLayoutKey((key) => key + 1)}>
              <ModeSwitch mode={mode} onChange={setMode} isAvailable={isAvailable}/>
            </ControlButtonComp>
            <LandscapeSelect onChoose={onChooseLandscape}/>
            <PresetsComp onChoose={setTickedNodes}/>
            <CheckFormComp ticked={tickedNodes} changeFunc={changeTicked} max={mode === CREDENCES ? speculation.maxClasses : Infinity}/>
          </div>

        </div>

      </main>
  )
}

export default IndexPage

export const Head = () => <title>The Problematic Table</title>
