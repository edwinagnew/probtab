import React from "react";

import Button from "react-bootstrap/Button";
import Form from "react-bootstrap/Form";
import ToggleButton from "react-bootstrap/ToggleButton";
import ToggleButtonGroup from "react-bootstrap/ToggleButtonGroup";

import credenceData from "../../knowledge/credences.json";
import { sameProposition } from "../credences";
import { MINE, equalityColour, givenIndexes } from "../speculate";
import { maxClasses } from "../useSpeculation";
import { CredenceList, StatementForm } from "./credenceViews";
import { GraphCaption } from "./hypotheses";

import "../styles/world_styles.css";
import "../styles/speculate_styles.css";

const NOTE_URL = "https://github.com/edwinagnew/probtab/blob/cleanup/docs/speculate.md";

// the views to choose from, each with a hint of where its credences come from
const VIEWS = [...credenceData.views.map(({ id, name, summary }) => ({ id, name, hint: summary })), { id: MINE, name: "Mine", hint: "Set a few credences: the rest follow" }];

const ViewToggle = ({ view, onChange }) => (
  <ToggleButtonGroup type="radio" name="credence-view" size="sm" className="view-toggle" value={view} onChange={onChange}>
    {VIEWS.map(({ id, name }) => (
      <ToggleButton key={id} id={"credence-view-" + id} value={id} variant="outline-secondary">{name}</ToggleButton>
    ))}
  </ToggleButtonGroup>
);

// the edges' colours from 0 to 1, as a CSS gradient through enough of them to follow their ramp
const EDGE_GRADIENT = `linear-gradient(to right, ${Array.from({ length: 9 }, (_, i) => equalityColour(i / 8)).join(", ")})`;

// what an edge's colour means
const EdgeLegend = () => (
  <div className="edge-legend" title="An edge A ⊆ B is coloured by how likely A = B is (by max entropy)">
    <span>likely different</span>
    <span className="edge-legend-ramp" style={{ background: EDGE_GRADIENT }} aria-hidden="true" />
    <span>likely equal</span>
  </div>
);

// copying a preset's credences as yours, or clearing them
const StartFrom = ({ presets, onStart }) => (
  <span className="credence-start">
    copy
    {presets.map((preset) => (
      <Button key={preset.id} variant="link" size="sm" className="credence-action" onClick={() => onStart(preset)}>{preset.name}</Button>
    ))}
    ·
    <Button variant="link" size="sm" className="credence-action" onClick={() => onStart(null)}>clear</Button>
  </span>
);

// The statements the view shown gives credences in, yours editable, and in yours, the tools to add more
function CredenceBody({ speculation: s, classes, texOf }) {
  if (s.tooMany) return <p className="credence-note">Credences work with up to {maxClasses} classes: untick {s.tooMany}</p>;
  if (!s.shown) return <p className="credence-note">Working out the worlds of {classes.length} classes…</p>;
  const indexes = givenIndexes(s.shown, s.propositions);
  return (
    <>
      {indexes.length > 0 ? (
        <CredenceList propositions={s.propositions} indexes={indexes} view={s.shown} texOf={texOf} mine={s} showEstimate={s.withMaxEntropy} />
      ) : (
        s.view === MINE && <p className="credence-note">Click an edge to set your credence</p>
      )}
      {s.view === MINE && (
        <div className="credence-tools">
          <StatementForm classes={classes} isListed={(statement) => s.propositions.some((other) => s.credences[other.id] && sameProposition(other, statement))} onAdd={s.addStatement} />
          <StartFrom presets={s.views.filter(({ id }) => id !== MINE)} onStart={s.startFrom} />
        </div>
      )}
    </>
  );
}

// The credences' panel, sliding in at the left of Inspect in its credences mode, as the conditional
// world's does: the view the graph is drawn in, and the statements that view gives credences in.
// `speculation` is from useSpeculation, on `classes`; texOf(proposition) is a proposition's TeX.
export const CredencePanel = ({ speculation: s, classes, texOf, isOpen, onClose }) => (
  <aside className={"world-panel credence-panel" + (isOpen ? " is-open" : "")} aria-label="Credences">
    <header className="world-header">
      <GraphCaption
        title={<ViewToggle view={s.view} onChange={s.setView} />}
        subtitle={<>
          {VIEWS.find(({ id }) => id === s.view).hint}
          <a className="credence-info" href={NOTE_URL} target="_blank" rel="noreferrer" title="How it works" aria-label="How it works">
            <svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.5" /><path d="M8 7v4.5M8 4.6v.1" /></svg>
          </a>
        </>}
      />
      <button className="world-close" title="Back to the known classes" aria-label="Close the credences" onClick={onClose}>×</button>
    </header>

    <div className="credence-body">
      <CredenceBody speculation={s} classes={classes} texOf={texOf} />
    </div>

    <footer className="credence-footer">
      <EdgeLegend />
      <Form.Check type="switch" id="max-entropy" className="credence-switch" label="Max entropy" title="List each statement's max-entropy estimate"
        checked={s.withMaxEntropy} onChange={(event) => s.setWithMaxEntropy(event.target.checked)} />
    </footer>
  </aside>
);
