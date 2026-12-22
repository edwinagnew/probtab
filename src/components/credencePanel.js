import React from "react";

import Button from "react-bootstrap/Button";
import Form from "react-bootstrap/Form";
import ToggleButton from "react-bootstrap/ToggleButton";
import ToggleButtonGroup from "react-bootstrap/ToggleButtonGroup";

import credenceData from "../../knowledge/credences.json";
import { sameProposition } from "../credences";
import { EDGE_WIDTHS, MINE } from "../speculate";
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

// what an edge's width means: a wedge from the thinnest to the widest
const EdgeLegend = () => {
  const [thin, thick] = [EDGE_WIDTHS.min / 2, EDGE_WIDTHS.max / 2];
  return (
    <div className="edge-legend" title="An edge A ⊆ B is as wide as A ≠ B is likely (by max entropy)">
      <span>likely equal</span>
      <svg viewBox={`0 0 60 ${EDGE_WIDTHS.max}`} aria-hidden="true">
        <polygon points={`0,${thick - thin} 60,0 60,${EDGE_WIDTHS.max} 0,${thick + thin}`} />
      </svg>
      <span>likely different</span>
    </div>
  );
};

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

// The credences' panel, sliding in at the left of the Speculate page as the conditional world's does on
// Inspect's: the view the graph is drawn in, and the statements as that view has them, yours editable.
// `speculation` is from useSpeculation; texOf(proposition) is a proposition's TeX.
export const CredencePanel = ({ speculation: s, texOf, onClose }) => (
  <aside className="world-panel credence-panel" aria-label="Credences">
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
      <button className="world-close" title="Close the credences" aria-label="Close the credences" onClick={onClose}>×</button>
    </header>

    <div className="credence-body">
      {s.shown ? (
        <CredenceList statements={s.statements} view={s.shown} texOf={texOf} mine={s} showEstimate={s.withMaxEntropy} onRemove={s.removeStatement} />
      ) : (
        <p className="credence-loading">Working out the worlds of {s.classes.length} classes…</p>
      )}
      {s.view === MINE && (
        <div className="credence-tools">
          <StatementForm classes={s.classes} isListed={(proposition) => s.statements.some((other) => sameProposition(other, proposition))} onAdd={s.addStatement} />
          {s.views && <StartFrom presets={s.views.filter(({ id }) => id !== MINE)} onStart={s.startFrom} />}
        </div>
      )}
    </div>

    <footer className="credence-footer">
      <EdgeLegend />
      <Form.Check type="switch" id="max-entropy" className="credence-switch" label="Max entropy" title="List each statement's max-entropy estimate"
        checked={s.withMaxEntropy} onChange={(event) => s.setWithMaxEntropy(event.target.checked)} />
    </footer>
  </aside>
);
