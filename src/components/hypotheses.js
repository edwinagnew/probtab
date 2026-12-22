// Controls and notices for reasoning under hypotheses (conditionalWorld.js): choosing
// whether to draw hypotheses, and of which kind, and warning of contradictions.

import React, { useState } from "react";

import ToggleButton from "react-bootstrap/ToggleButton";
import ToggleButtonGroup from "react-bootstrap/ToggleButtonGroup";

import { INCLUSION, EXCLUSION, cheapestPath, isHypotheticalStep } from "../relations";
import { MOVE } from "../conditionalWorld";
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

const lowerFirst = (text) => text.charAt(0).toLowerCase() + text.slice(1);

// whether the chains of inclusions `paths` are known or need the hypotheses
const provenance = (paths) => (paths.flat().some(isHypotheticalStep) ? " (from your hypotheses)" : " (known)");

// X ⊆ Y, and whether it's known or needs the hypotheses, in TeX by `texRelation` (from the landscape)
const inclusionClause = (from, to, inclusions, texRelation) => texRelation(from, to) + provenance([cheapestPath(from, to, inclusions)]);

// X = Y, and whether it's known or needs the hypotheses, in TeX by `texRelation`
const equalityClause = ([a, b], inclusions, texRelation) =>
  texRelation(a, b, "=") + provenance([cheapestPath(a, b, inclusions), cheapestPath(b, a, inclusions)]);

// X ⊄ Y as assumed, or as known (outright, or from the strict inclusion Y ⊊ X), with why and its source, in TeX by `texRelation`
function exclusionClause(exclusion, texRelation) {
  const strict = exclusion.strictInclusion;
  const claim = strict ? texRelation(strict.from, strict.to, "⊊") : texRelation(exclusion.from, exclusion.to, EXCLUSION);
  if (exclusion.isHypothesis) return claim + " (your hypothesis)";
  return claim + " (" + lowerFirst(exclusion.info) + "; " + exclusion.source + ")";
}

// X ≠ Y as known, with why and its source, in TeX by `texRelation`
const inequalityClause = ({ classes: [a, b], info, source }, texRelation) => texRelation(a, b, "≠") + " (" + lowerFirst(info) + "; " + source + ")";

// what a contradiction says: X ⊆ Y but X ⊄ Y, for an exclusion, or X = Y but X ≠ Y, for an inequality ({classes})
const contradictionText = (contradiction, inclusions, texRelation) =>
  contradiction.classes
    ? equalityClause(contradiction.classes, inclusions, texRelation) + " but " + inequalityClause(contradiction, texRelation)
    : inclusionClause(contradiction.from, contradiction.to, inclusions, texRelation) + " but " + exclusionClause(contradiction, texRelation);

const contradictionKey = ({ classes, from, to }) => (classes ? classes.join("≠") : from + EXCLUSION + to);

// a compact warning, "⚠ " and its `title`, which opens to `children`
export const WarningBanner = ({ title, children }) => {
  const [isOpen, setOpen] = useState(false);
  return (
    <div className="contradictions" role="alert">
      <button className="contradictions-toggle" aria-expanded={isOpen} onClick={() => setOpen(!isOpen)}>
        ⚠ {title} <span className="contradictions-caret">{isOpen ? "▴" : "▾"}</span>
      </button>
      {isOpen && <div className="contradictions-list">{children}</div>}
    </div>
  );
};

// A banner counting the contradictions, which opens to a warning for each exclusion X ⊄ Y in `contradictions`
// (assumed or known) where X ⊆ Y follows from `inclusions` too, and each inequality X ≠ Y in them where X = Y follows
export const ContradictionWarnings = ({ contradictions, inclusions }) => {
  const { texRelation } = useLandscape();
  const count = contradictions.length;
  return count > 0 && (
    <WarningBanner title={`Contradicts ${count} known result${count > 1 ? "s" : ""}`}>
      {contradictions.map((contradiction) => (
        <div key={contradictionKey(contradiction)}>
          <RichText text={contradictionText(contradiction, inclusions, texRelation)} />
        </div>
      ))}
    </WarningBanner>
  );
};
