// Controls and notices for reasoning under hypotheses (conditionalWorld.js): choosing
// whether to draw hypotheses, and of which kind, and warning of contradictions.

import React from "react";

import { INCLUSION, EXCLUSION, edgeId, explainInclusion, explainExclusion } from "../relations";
import { MOVE } from "../conditionalWorld";
import { useLandscape } from "../landscapes";
import { SegmentedControl, WarningBanner } from "./common";
import { RichText } from "./details";

import "../styles/hypotheses_styles.css";

// the tools for the hypotheses' graph, as SegmentedControl's options: each one's symbol or icon, tooltip and class
const TOOLS = [
  { id: "move", value: MOVE, label: <svg viewBox="0 0 16 16" aria-label="Move"><path d="M8 1.5v13M1.5 8h13M6 3.5l2-2 2 2M6 12.5l2 2 2-2M3.5 6l-2 2 2 2M12.5 6l2 2-2 2" /></svg>, title: "Move: drag classes around", className: "hypothesis-tool-move" },
  { id: "inclusion", value: INCLUSION, label: INCLUSION, title: "Assume an inclusion: an arrow from A to B assumes A ⊆ B", className: "hypothesis-tool-inclusion" },
  { id: "exclusion", value: EXCLUSION, label: EXCLUSION, title: "Assume an exclusion: an arrow from A to B assumes A ⊄ B", className: "hypothesis-tool-exclusion" },
];

// a small palette of tools for the hypotheses' graph: moving classes, or drawing inclusions (⊆) or exclusions (⊄)
export const HypothesisTools = ({ tool, onChange }) => (
  <SegmentedControl name="hypothesis-tool" className="hypothesis-tools" options={TOOLS} value={tool} onChange={onChange} />
);

// what dragging on the hypotheses' graph does with `tool`
export const toolHint = (tool) =>
  tool === MOVE ? "Drag classes to move them" : "Draw inclusion (green) or exclusion (red) arrows to see what follows";

const lowerFirst = (text) => text.charAt(0).toLowerCase() + text.slice(1);

// whether the inclusions `explained` (by explainInclusion) are known or need the hypotheses
const provenance = (explained) => (explained.some(({ isHypothetical }) => isHypothetical) ? " (from your hypotheses)" : " (known)");

// X ⊆ Y, and whether it's known or needs the hypotheses, in TeX by `texRelation` (from the landscape)
const inclusionClause = (from, to, inclusions, texRelation) => texRelation(from, to) + provenance([explainInclusion(from, to, inclusions)]);

// X = Y, and whether it's known or needs the hypotheses, in TeX by `texRelation`
const equalityClause = ([a, b], inclusions, texRelation) =>
  texRelation(a, b, "=") + provenance([explainInclusion(a, b, inclusions), explainInclusion(b, a, inclusions)]);

// X ⊄ Y as assumed, or as known (outright, or from the strict inclusion Y ⊊ X), with why and its source, in TeX by `texRelation`
function exclusionClause(exclusion, inclusions, texRelation) {
  const strict = exclusion.strictInclusion;
  const claim = strict ? texRelation(strict.from, strict.to, "⊊") : texRelation(exclusion.from, exclusion.to, EXCLUSION);
  if (explainExclusion(exclusion, inclusions).isHypothetical) return claim + " (your hypothesis)";
  return claim + " (" + lowerFirst(exclusion.info) + "; " + exclusion.source + ")";
}

// X ≠ Y as known, with why and its source, in TeX by `texRelation`
const inequalityClause = ({ classes: [a, b], info, source }, texRelation) => texRelation(a, b, "≠") + " (" + lowerFirst(info) + "; " + source + ")";

// what a contradiction says: X ⊆ Y but X ⊄ Y, for an exclusion, or X = Y but X ≠ Y, for an inequality ({classes})
const contradictionText = (contradiction, inclusions, texRelation) =>
  contradiction.classes
    ? equalityClause(contradiction.classes, inclusions, texRelation) + " but " + inequalityClause(contradiction, texRelation)
    : inclusionClause(contradiction.from, contradiction.to, inclusions, texRelation) + " but " + exclusionClause(contradiction, inclusions, texRelation);

const contradictionKey = ({ classes, from, to }) => (classes ? classes.join("≠") : edgeId(from, to));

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
