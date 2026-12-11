// Controls and notices for reasoning under hypotheses: choosing which kind of
// hypothesis to draw, listing hypotheses, and warning of contradictions.

import React from "react";

import ToggleButton from "react-bootstrap/ToggleButton";
import ToggleButtonGroup from "react-bootstrap/ToggleButtonGroup";

import { INCLUSION, EXCLUSION, cheapestPath, isHypotheticalStep } from "../relations";
import { hypothesisColour } from "../utils";
import { RichText, texRelation } from "./details";

import "../styles/hypotheses_styles.css";

const KIND_NAMES = { [INCLUSION]: "inclusion", [EXCLUSION]: "exclusion" };

// a segmented toggle between drawing inclusions (⊆) and exclusions (⊄)
export const HypothesisKindToggle = ({ kind, onChange }) => (
  <ToggleButtonGroup type="radio" name="hypothesis-kind" size="sm" className="hypothesis-kind" value={kind} onChange={onChange}>
    {[INCLUSION, EXCLUSION].map((option) => (
      <ToggleButton key={option} id={"hypothesis-kind-" + KIND_NAMES[option]} value={option} variant="outline-secondary"
        className={"hypothesis-kind-" + KIND_NAMES[option]}>
        {option} {KIND_NAMES[option]}
      </ToggleButton>
    ))}
  </ToggleButtonGroup>
);

// hypotheses ({from, kind, to}) in a line, each in its colour, e.g. "Also assuming: NP ⊆ P, P ⊄ NC"
export const HypothesisList = ({ label, hypotheses }) => (
  <small className="hypothesis-list">
    {label}{" "}
    {hypotheses.map(({ from, kind, to }, index) => (
      <React.Fragment key={from + kind + to}>
        {index > 0 && ", "}
        <span style={{ color: hypothesisColour(kind) }}>{from} {kind} {to}</span>
      </React.Fragment>
    ))}
  </small>
);

const lowerFirst = (text) => text.charAt(0).toLowerCase() + text.slice(1);

// X ⊆ Y, and whether it's known or needs the hypotheses
function inclusionClause(from, to, inclusions) {
  const hypothetical = cheapestPath(from, to, inclusions).some(isHypotheticalStep);
  return texRelation(from, to) + (hypothetical ? " (from your hypotheses)" : " (known)");
}

// X ⊄ Y as assumed, or as the strict inclusion Y ⊊ X it's known from, with why and its source
function exclusionClause(exclusion) {
  const strict = exclusion.strictInclusion;
  if (!strict) return texRelation(exclusion.from, exclusion.to, EXCLUSION) + " (your hypothesis)";
  return texRelation(strict.from, strict.to, "⊊") + " (" + lowerFirst(exclusion.info) + "; " + exclusion.source + ")";
}

// A warning for each exclusion X ⊄ Y in `contradictions` (assumed or known), where X ⊆ Y follows from `inclusions` too
export const ContradictionWarnings = ({ contradictions, inclusions }) =>
  contradictions.length > 0 && (
    <div className="contradictions" role="alert">
      {contradictions.map((exclusion) => (
        <div key={exclusion.from + EXCLUSION + exclusion.to}>
          <b>Contradiction:</b>{" "}
          <RichText text={inclusionClause(exclusion.from, exclusion.to, inclusions) + " but " + exclusionClause(exclusion)} />
        </div>
      ))}
    </div>
  );
