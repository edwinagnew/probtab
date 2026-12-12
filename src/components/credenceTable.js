// The Speculate page's table: a row for each proposition, a column for each view (the presets, then
// yours), each cell showing the coherent range of the proposition's probability in that view.

import React from "react";
import { InlineTex } from "react-tex";

import Button from "react-bootstrap/Button";
import CloseButton from "react-bootstrap/CloseButton";
import Table from "react-bootstrap/Table";

import { boundsOn, fitsInterval, movedCredence, asRange, asExact } from "../credences";
import { CredenceSlider, CredenceBoxes } from "./credenceInputs";

const percent = (p) => (p > 0 && p < 0.005 ? "<1%" : Math.round(p * 100) + "%");

const percentRange = ([lower, upper]) => (percent(lower) === percent(upper) ? percent(lower) : percent(lower).replace("%", "") + "–" + percent(upper));

// a credence's bounds, as text: "12%", "≤ 15%", "≥ 13%" or "13–71%"
function boundsText({ lower, upper }) {
  if (lower === upper) return percent(lower);
  if (lower === 0) return "≤ " + percent(upper);
  if (upper === 1) return "≥ " + percent(lower);
  return percentRange([lower, upper]);
}

// TeX in a line of text
const Tex = ({ tex }) => <InlineTex texContent={"$$" + tex + "$$"} />;

const position = (p) => p * 100 + "%";

// A bar from 0 to 1 with the coherent `range` shaded (none if incoherent), the `credence` set
// ({lower, upper}) marked, and a tick at the max-entropy `estimate`.
const RangeBar = ({ range, credence, estimate }) => (
  <div className="range-bar">
    {range && <div className="range-bar-range" style={{ left: position(range[0]), width: position(range[1] - range[0]) }} />}
    {credence && credence.lower === credence.upper && <div className="range-bar-point" style={{ left: position(credence.lower) }} />}
    {credence && credence.lower < credence.upper && (
      <div className="range-bar-bounds" style={{ left: position(credence.lower), width: position(credence.upper - credence.lower) }} />
    )}
    {estimate !== undefined && <div className="range-bar-estimate" style={{ left: position(estimate) }} title={"Max entropy: " + percent(estimate)} />}
  </div>
);

// A cell's bar and its text: the credence set, if any, otherwise the range
const CredenceCell = ({ range, credence, estimate, children }) => (
  <td className="credence-cell">
    <div className="credence-cell-row">
      <RangeBar range={range} credence={credence} estimate={estimate} />
      <span className={credence ? "credence-value" : "credence-range"}>
        {credence ? boundsText(credence) : range ? percentRange(range) : "?"}
      </span>
    </div>
    {estimate !== undefined && <div className="credence-estimate">max ent. {percent(estimate)}</div>}
    {children}
  </td>
);

// Your credence in one proposition, before it's set: its range, and a button to set it
function UnsetCell({ range, estimate, setCredence }) {
  const suggestion = Math.round((estimate ?? (range ? (range[0] + range[1]) / 2 : 0.5)) * 100) / 100;
  return (
    <CredenceCell range={range} estimate={estimate}>
      <Button variant="link" size="sm" className="credence-set" onClick={() => setCredence({ lower: suggestion, upper: suggestion })}>
        set
      </Button>
    </CredenceCell>
  );
}

// Your credence in one proposition, once it's set: a slider over its bar, whose handles stop at the
// edge of the `interval` your other credences allow it; boxes to type it in, with a warning if what's
// typed falls outside that interval; a switch between an exact value and a range; and × to unset it.
function SetCell({ label, interval, credence, estimate, setCredence, clearCredence }) {
  const isRange = credence.lower < credence.upper;
  return (
    <td className="credence-cell">
      <div className="credence-cell-row">
        <CredenceSlider credence={credence} label={label} onMove={(handle, p) => setCredence(movedCredence(credence, handle, p, interval))}>
          <RangeBar range={interval} credence={isRange ? credence : undefined} estimate={estimate} />
        </CredenceSlider>
        <CredenceBoxes credence={credence} label={label} onMove={(handle, p) => setCredence(movedCredence(credence, handle, p, null))} />
      </div>
      {interval && !fitsInterval(credence, interval) && (
        <div className="credence-warning" role="alert">
          Outside {percentRange(interval)}, what your other credences allow.
        </div>
      )}
      <div className="credence-controls">
        <Button variant="link" size="sm" className="credence-mode" onClick={() => setCredence(isRange ? asExact(credence, interval) : asRange(credence))}>
          {isRange ? "exact value" : "range"}
        </Button>
        {estimate !== undefined && <span className="credence-estimate">max ent. {percent(estimate)}</span>}
        <CloseButton className="credence-clear" aria-label="Unset" title="Unset" onClick={clearCredence} />
      </div>
    </td>
  );
}

const YourCell = ({ credence, ...props }) => (credence ? <SetCell credence={credence} {...props} /> : <UnsetCell {...props} />);

// Why a view's credences are incoherent: the conflicting ones, and what implies what among them
function ConflictNotice({ assessment: { conflict, implications }, propositions, texOf }) {
  const credenceText = ({ proposition, lower, upper }) => (
    <li key={proposition}>
      <Tex tex={"\\Pr(" + texOf(propositions[proposition]) + ")"} /> {lower === upper ? "= " : ""}{boundsText({ lower, upper })}
    </li>
  );
  return (
    <div className="credence-conflict">
      <strong>Incoherent:</strong> these can't all hold.
      <ul>{conflict.map(credenceText)}</ul>
      {implications.map(([a, b]) => (
        <div key={a + "-" + b}>
          <Tex tex={texOf(propositions[a])} /> implies <Tex tex={texOf(propositions[b])} />, so it can't be more probable.
        </div>
      ))}
    </div>
  );
}

const CoherenceStatus = ({ assessment, propositions, texOf }) =>
  assessment.conflict ? <ConflictNotice assessment={assessment} propositions={propositions} texOf={texOf} /> : <div className="credence-coherent">Coherent</div>;

// `views`: [{id, name, constraints, assessment}], the last of them yours (its constraints by
// proposition id in `yours`); setYours(id, credence | null) changes yours. texOf(proposition) is its TeX.
// onRemove(id) takes out a proposition the reader `added`.
export function CredenceTable({ propositions, texOf, views, yours, setYours, onRemove }) {
  const yourView = views[views.length - 1];
  return (
    <Table responsive className="credence-table">
      <thead>
        <tr>
          <th />
          {views.map((view) => <th key={view.id}>{view.name}</th>)}
        </tr>
      </thead>
      <tbody>
        {propositions.map((proposition, index) => (
          <tr key={proposition.id}>
            <th scope="row" className="credence-proposition">
              <Tex tex={texOf(proposition)} />
              {proposition.added && <CloseButton className="credence-clear" aria-label="Remove statement" title="Remove statement" onClick={() => onRemove(proposition.id)} />}
            </th>
            {views.slice(0, -1).map((view) => (
              <CredenceCell key={view.id} range={view.assessment.ranges?.[index]} credence={boundsOn(view.constraints, index)} estimate={view.assessment.estimates?.[index]} />
            ))}
            <YourCell
              label={proposition.classes.join(" " + proposition.relation + " ")}
              range={yourView.assessment.ranges?.[index]}
              interval={yourView.assessment.intervals[index]}
              credence={yours[proposition.id]}
              estimate={yourView.assessment.estimates?.[index]}
              setCredence={(credence) => setYours(proposition.id, credence)}
              clearCredence={() => setYours(proposition.id, null)}
            />
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr>
          <th />
          {views.map((view) => (
            <td key={view.id}><CoherenceStatus assessment={view.assessment} propositions={propositions} texOf={texOf} /></td>
          ))}
        </tr>
      </tfoot>
    </Table>
  );
}
