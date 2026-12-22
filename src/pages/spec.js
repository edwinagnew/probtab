import React, { useRef, useState } from "react";

import 'bootstrap/dist/css/bootstrap.min.css';
import 'vis-network/styles/vis-network.css';
import 'katex/dist/katex.min.css';

import '../styles/panel_styles.css';

import Form from "react-bootstrap/Form";

import { LandscapeContext, landscapeWithId, useLandscape } from "../landscapes";
import { MINE, collapseOf, indexOf } from "../speculate";
import { useSpeculation, maxClasses } from "../useSpeculation";
import { getGraphOptions, recentreOnceSlid } from "../utils";

import { CheckFormComp } from "../components/checkForm";
import { ClassGraphComp } from "../components/classGraph";
import { ControlButtonComp } from "../components/controlPanel";
import { CredencePanel } from "../components/credencePanel";
import { EdgeCredences, IncoherenceWarning } from "../components/credenceViews";
import { NavComp } from "../components/mainNav";
import { PresetsComp } from "../components/presets";

// arrow keys pan the graph only while the pointer is over it (vis-network focuses it then), so that
// elsewhere they still move the panel's sliders
const GRAPH_OPTIONS = { interaction: { ...getGraphOptions().interaction, keyboard: { enabled: true, bindToWindow: false } } };

const SpeculatePage = () => (
  <LandscapeContext.Provider value={landscapeWithId("boolean")}>
    <Speculate />
  </LandscapeContext.Provider>
);

// Inspect's graph of the classes the worlds are of, each inclusion as wide as its classes are likely
// different in the view chosen, beside the credences' panel (open at first, as the conditional world's is on Inspect).
const Speculate = () => {
  const graphRef = useRef();
  const [layoutKey, setLayoutKey] = useState(0);
  const [isPanelOpen, setPanelOpen] = useState(true);
  const { known, texTerms } = useLandscape();
  const speculation = useSpeculation();
  const { classes, propositions, views, view, shown } = speculation;
  const texOf = ({ classes: [a, b], relation }) => texTerms(a, b, relation);

  // what the views say about an edge's classes being equal, unless they're known to be or not
  const edgeSection = (edge) => {
    const collapse = collapseOf(edge);
    return collapse && <EdgeCredences index={indexOf(propositions, collapse)} propositions={propositions} views={views} shownView={view} texOf={texOf} mine={speculation} />;
  };

  return (
    <main>
      <div className={"everything-container speculate" + (isPanelOpen ? " world-open" : "")}>
        <NavComp />

        <CredencePanel speculation={speculation} texOf={texOf} onClose={() => setPanelOpen(false)} />

        <div className="inspect-stage" onTransitionEnd={recentreOnceSlid(graphRef)}>
          <div className="world-graph">
            {shown?.id === MINE && shown.assessment.conflict && (
              <div className="world-contradictions">
                <IncoherenceWarning view={shown} propositions={propositions} texOf={texOf} />
              </div>
            )}
            <ClassGraphComp tickedNodes={classes} onTick={speculation.tick} inclusions={known} graphRef={graphRef} layoutKey={layoutKey}
              edgeStyles={speculation.edgeStyles} edgeSection={edgeSection} options={GRAPH_OPTIONS} />
          </div>
        </div>

        <div className="inspect-controls">
          <ControlButtonComp graphRef={graphRef} onResetLayout={() => setLayoutKey((key) => key + 1)}>
            <Form.Check type="switch" id="credences-panel" className="world-switch" label="Credences" checked={isPanelOpen} onChange={(event) => setPanelOpen(event.target.checked)} />
          </ControlButtonComp>
          <PresetsComp onChoose={speculation.setClasses} />
          <CheckFormComp ticked={classes} changeFunc={speculation.tick} max={maxClasses} />
        </div>
      </div>
    </main>
  );
};

export default SpeculatePage;

export const Head = () => <title>Speculate | The Problematic Table</title>;
