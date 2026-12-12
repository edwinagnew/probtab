// Controls and notices for reasoning under hypotheses (conditionalWorld.js): choosing
// whether to draw hypotheses, and of which kind, listing hypotheses, and warning of contradictions.

import React from "react";

import ToggleButton from "react-bootstrap/ToggleButton";
import ToggleButtonGroup from "react-bootstrap/ToggleButtonGroup";

import { INCLUSION, EXCLUSION, cheapestPath, isHypotheticalStep } from "../relations";
import { MOVE } from "../conditionalWorld";
import { hypothesisColour } from "../utils";
import { useLandscape } from "../landscapes";
import { RichText } from "./details";

import "../styles/hypotheses_styles.css";

// the tools for the hypotheses' graph: each one's name (for its class), symbol or icon, and tooltip
const TOOLS = [
  { tool: MOVE, name: "move", label: <svg viewBox="0 0 16 16" aria-label="Move"><path d="M8 1.5v13M1.5 8h13M6 3.5l2-2 2 2M6 12.5l2 2 2-2M3.5 6l-2 2 2 2M12.5 6l2 2-2 2" /></svg>, tip: "Move: drag classes around" },
  { tool: INCLUSION, name: "inclusion", label: INCLUSION, tip: "Assume an inclusion: an arrow from A to B assumes A ⊆ B" },
  { tool: EXCLUSION, name: "exclusion", label: EXCLUSION, tip: "Assume an exclusion: an arrow from A to B assumes A ⊄ B" },
];

// what a graph shows, at its top
export const GraphCaption = ({ title, subtitle }) => (
  <div className="graph-caption">
    <div className="graph-caption-title">{title}</div>
    {subtitle && <div className="graph-caption-subtitle">{subtitle}</div>}
  </div>
);

// a small palette of tools for the hypotheses' graph: moving classes, or drawing inclusions (⊆) or exclusions (⊄)
export const HypothesisTools = ({ tool, onChange }) => (
  <ToggleButtonGroup type="radio" name="hypothesis-tool" size="sm" className="hypothesis-tools" value={tool} onChange={onChange}>
    {TOOLS.map(({ tool: option, name, label, tip }) => (
      <ToggleButton key={name} id={"hypothesis-tool-" + name} value={option} variant="outline-secondary" className={"hypothesis-tool-" + name} title={tip}>
        {label}
      </ToggleButton>
    ))}
  </ToggleButtonGroup>
);

// what dragging on the hypotheses' graph does with `tool`
export const toolHint = (tool) =>
  tool === MOVE ? "Drag classes to move them" : "Draw inclusion (green) or exclusion (red) arrows to see what follows";

// hypotheses ({from, kind, to}) in a line, each in its colour, e.g. "Also assuming: NP ⊆ P, P ⊄ NC",
// and with a × calling onRemove(hypothesis), if it's given
export const HypothesisList = ({ label, hypotheses, onRemove }) => (
  <small className="hypothesis-list">
    {label}{" "}
    {hypotheses.map((hypothesis, index) => {
      const { from, kind, to } = hypothesis;
      const name = from + " " + kind + " " + to;
      return (
        <React.Fragment key={from + kind + to}>
          {index > 0 && ", "}
          <span style={{ color: hypothesisColour(kind) }}>{name}</span>
          {onRemove && (
            <button className="hypothesis-list-remove" title={"Remove " + name} aria-label={"Remove " + name} onClick={() => onRemove(hypothesis)}>×</button>
          )}
        </React.Fragment>
      );
    })}
  </small>
);

const lowerFirst = (text) => text.charAt(0).toLowerCase() + text.slice(1);

// X ⊆ Y, and whether it's known or needs the hypotheses, in TeX by `texRelation` (from the landscape)
function inclusionClause(from, to, inclusions, texRelation) {
  const hypothetical = cheapestPath(from, to, inclusions).some(isHypotheticalStep);
  return texRelation(from, to) + (hypothetical ? " (from your hypotheses)" : " (known)");
}

// X ⊄ Y as assumed, or as the strict inclusion Y ⊊ X it's known from, with why and its source, in TeX by `texRelation`
function exclusionClause(exclusion, texRelation) {
  const strict = exclusion.strictInclusion;
  if (!strict) return texRelation(exclusion.from, exclusion.to, EXCLUSION) + " (your hypothesis)";
  return texRelation(strict.from, strict.to, "⊊") + " (" + lowerFirst(exclusion.info) + "; " + exclusion.source + ")";
}

// A warning for each exclusion X ⊄ Y in `contradictions` (assumed or known), where X ⊆ Y follows from `inclusions` too
export const ContradictionWarnings = ({ contradictions, inclusions }) => {
  const { texRelation } = useLandscape();
  return contradictions.length > 0 && (
    <div className="contradictions" role="alert">
      {contradictions.map((exclusion) => (
        <div key={exclusion.from + EXCLUSION + exclusion.to}>
          <b>Contradiction:</b>{" "}
          <RichText text={inclusionClause(exclusion.from, exclusion.to, inclusions, texRelation) + " but " + exclusionClause(exclusion, texRelation)} />
        </div>
      ))}
    </div>
  );
};
