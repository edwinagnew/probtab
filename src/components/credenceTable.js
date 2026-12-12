// The Speculate page's table: a row for each proposition, a column for each view (the presets, then
// yours), each cell showing the coherent range of the proposition's probability in that view.

import React from "react";
import { InlineTex } from "react-tex";

import Button from "react-bootstrap/Button";
import CloseButton from "react-bootstrap/CloseButton";
import Form from "react-bootstrap/Form";
import Table from "react-bootstrap/Table";

import { boundsOn } from "../credences";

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

// Your credence in one proposition: a slider once it's set, else a button to set it
function YourCell({ range, credence, estimate, setCredence, clearCredence }) {
  const suggestion = estimate ?? (range ? (range[0] + range[1]) / 2 : 0.5);
  return (
    <CredenceCell range={range} credence={credence} estimate={estimate}>
      {!credence && (
        <Button variant="link" size="sm" className="credence-set" onClick={() => setCredence(Math.round(suggestion * 100) / 100)}>
          set
        </Button>
      )}
      {credence && (
        <div className="credence-controls">
          {credence.lower === credence.upper ? (
            <Form.Range min={0} max={100} step={1} value={Math.round(credence.lower * 100)} onChange={(event) => setCredence(event.target.value / 100)} />
          ) : (
            <span className="credence-note">a bound</span>
          )}
          <CloseButton className="credence-clear" aria-label="Unset" title="Unset" onClick={clearCredence} />
        </div>
      )}
    </CredenceCell>
  );
}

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
export function CredenceTable({ propositions, texOf, views, yours, setYours }) {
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
            <th scope="row" className="credence-proposition"><Tex tex={texOf(proposition)} /></th>
            {views.slice(0, -1).map((view) => (
              <CredenceCell key={view.id} range={view.assessment.ranges?.[index]} credence={boundsOn(view.constraints, index)} estimate={view.assessment.estimates?.[index]} />
            ))}
            <YourCell
              range={yourView.assessment.ranges?.[index]}
              credence={yours[proposition.id]}
              estimate={yourView.assessment.estimates?.[index]}
              setCredence={(p) => setYours(proposition.id, { lower: p, upper: p })}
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
