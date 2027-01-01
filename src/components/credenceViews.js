// What the credences' views say, compactly: a row for each statement a view gives a credence in (or, in an
// edge's popup, for each view), with its coherent range as a bar and its value, editable in your view; the
// warning shown when your credences are incoherent; and the form adding a statement.

import React, { useState } from "react";
import { InlineTex } from "react-tex";

import Button from "react-bootstrap/Button";
import CloseButton from "react-bootstrap/CloseButton";
import Form from "react-bootstrap/Form";
import OverlayTrigger from "react-bootstrap/OverlayTrigger";
import Tooltip from "react-bootstrap/Tooltip";

import { RELATIONS, fitsInterval, movedCredence, asRange, asExact } from "../credences";
import { useLandscape } from "../landscapes";
import { AMBER, MINE, collapseOf, credenceIn, estimateSummary, indexOf, nearestPercent, percent } from "../speculate";
import { WarningBanner } from "./common";
import { CredenceSlider, CredenceBoxes } from "./credenceInputs";
import { RichText } from "./details";

import "../styles/credences_styles.css";

// a proposition in the landscape's TeX, with `before` and `after` it (as in Pr(A = B))
const PropositionTex = ({ proposition, before = "", after = "" }) => (
  <InlineTex texContent={"$$" + before + useLandscape().texProposition(proposition) + after + "$$"} />
);

// the max-entropy estimates' colour, for the lists' styles
const LIST_STYLE = { "--amber": AMBER };

// whether bounds [lower, upper] are a single value
const isPoint = ([lower, upper]) => lower === upper;

const percentRange = ([lower, upper]) => (percent(lower) === percent(upper) ? percent(lower) : percent(lower).replace("%", "") + "–" + percent(upper));

// a credence's bounds, as text: "12%", "≤ 15%", "≥ 13%" or "13–71%"
function boundsText([lower, upper]) {
  if (isPoint([lower, upper])) return percent(lower);
  if (lower === 0) return "≤ " + percent(upper);
  if (upper === 1) return "≥ " + percent(lower);
  return percentRange([lower, upper]);
}

const position = (p) => p * 100 + "%";

// A bar from 0 to 1 with `range` shaded, darker if `isGiven` (a dot, if it's a single value), and a tick at the max-entropy `estimate`
const RangeBar = ({ range, isGiven, estimate }) => (
  <div className="range-bar">
    {range && (isGiven && isPoint(range) ? (
      <div className="range-bar-point" style={{ left: position(range[0]) }} />
    ) : (
      <div className={"range-bar-range" + (isGiven ? " is-given" : "")} style={{ left: position(range[0]), width: position(range[1] - range[0]) }} />
    ))}
    {estimate !== undefined && <div className="range-bar-estimate" style={{ left: position(estimate) }} />}
  </div>
);

const EstimateText = ({ estimate }) => estimate !== undefined && <span className="credence-estimate" title="Max entropy">≈{percent(estimate)}</span>;

// where a view's bounds on a statement come from, one line for each estimate
const Sources = ({ sources }) => sources.map((estimate, i) => <div key={i}><RichText text={estimateSummary(estimate)} /></div>);

// A row's bar and value, as a view (not yours to edit) has them: its sources on hover
function ReadOnlyCredence({ credence: { range, isGiven, estimate, sources }, showEstimate }) {
  const showsEstimate = showEstimate && !(isGiven && isPoint(range)); // a value given exactly is its own
  const value = (
    <span className={"credence-value" + (isGiven ? " is-given" : "")}>
      {range ? (isGiven ? boundsText(range) : percentRange(range)) : "–"}
    </span>
  );
  return (
    <>
      <RangeBar range={range} isGiven={isGiven} estimate={showsEstimate ? estimate : undefined} />
      <span className="credence-values">
        {sources.length > 0 ? (
          <OverlayTrigger placement="left" delay={{ show: 150, hide: 0 }} overlay={<Tooltip><Sources sources={sources} /></Tooltip>}>
            {value}
          </OverlayTrigger>
        ) : value}
        {showsEstimate && <EstimateText estimate={estimate} />}
      </span>
      <span />
    </>
  );
}

// A row's bar and value as you have them, unset: its range, where clicking or dragging sets it (stopping
// at the edge of the `interval` your other credences allow), with a faint handle at its max-entropy estimate
function UnsetCredence({ label, credence: { range, estimate }, interval, setValue, showEstimate }) {
  const p = nearestPercent(estimate ?? (range ? (range[0] + range[1]) / 2 : 0.5));
  return (
    <>
      <CredenceSlider credence={{ lower: p, upper: p }} label={label} isUnset onMove={(_, moved) => setValue(movedCredence({ lower: p, upper: p }, "lower", moved, interval))}>
        <RangeBar range={range} estimate={showEstimate ? estimate : undefined} />
      </CredenceSlider>
      <span className="credence-values">
        <span className="credence-value">{range ? percentRange(range) : "–"}</span>
        {showEstimate && <EstimateText estimate={estimate} />}
      </span>
      <span />
    </>
  );
}

// A row's bar and value as you have them, set: a slider whose handles stop at the edge of the `interval`
// your other credences allow, boxes to type it in (marked if what's typed is outside that interval), a
// switch between an exact value and a range, and × to unset it.
function MineCredence({ label, credence, interval, value, setValue, showEstimate }) {
  if (!value) return <UnsetCredence label={label} credence={credence} interval={interval} setValue={setValue} showEstimate={showEstimate} />;
  const { estimate } = credence;
  const isRange = value.lower < value.upper;
  const isOutside = interval && !fitsInterval(value, interval);
  return (
    <>
      <CredenceSlider credence={value} label={label} onMove={(handle, p) => setValue(movedCredence(value, handle, p, interval))}>
        <RangeBar range={interval} estimate={showEstimate && isRange ? estimate : undefined} />
      </CredenceSlider>
      <span className={"credence-values" + (isOutside ? " is-outside" : "")} title={isOutside ? `Outside ${percentRange(interval)}, what your other credences allow` : undefined}>
        <CredenceBoxes credence={value} label={label} onMove={(handle, p) => setValue(movedCredence(value, handle, p, null))} />
        {showEstimate && isRange && <EstimateText estimate={estimate} />}
      </span>
      <span className="credence-actions">
        <Button variant="link" size="sm" className="credence-action" title={isRange ? "An exact value" : "A range"}
          onClick={() => setValue(isRange ? asExact(value, interval) : asRange(value))}>
          {isRange ? "exact" : "range"}
        </Button>
        <CloseButton className="credence-clear" aria-label={"Unset " + label} title="Unset" onClick={() => setValue(null)} />
      </span>
    </>
  );
}

// a statement's text, e.g. "P = NP", for labels
const plainText = ({ classes, relation }) => classes.join(" " + relation + " ");

// One row: `name` (a statement or a view), then what `view` says about `proposition`, its `index`th,
// editable if `mine` ({value, setValue}) is given.
const CredenceRow = ({ name, view, index, proposition, mine, showEstimate, className = "" }) => (
  <li className={"credence-row " + className}>
    <span className="credence-name">{name}</span>
    {mine ? (
      <MineCredence label={plainText(proposition)} credence={credenceIn(view, index)} interval={view.assessment.intervals[index]} showEstimate={showEstimate} {...mine} />
    ) : (
      <ReadOnlyCredence credence={credenceIn(view, index)} showEstimate={showEstimate} />
    )}
  </li>
);

// your credence in `proposition`, from `mine` ({credences, setCredence(proposition, value)}), for MineCredence
const mineControls = (mine, proposition) => ({ value: mine.credences[proposition.id], setValue: (value) => mine.setCredence(proposition, value) });

// The `indexes`th of the `propositions` `view` is of, as it has them, yours (`mine`) editable
export const CredenceList = ({ propositions, indexes, view, mine, showEstimate }) => (
  <ul className="credence-list" style={LIST_STYLE}>
    {indexes.map((index) => (
      <CredenceRow
        key={propositions[index].id}
        name={<PropositionTex proposition={propositions[index]} />}
        view={view}
        index={index}
        proposition={propositions[index]}
        mine={view.id === MINE ? mineControls(mine, propositions[index]) : null}
        showEstimate={showEstimate}
      />
    ))}
  </ul>
);

// the sources of a view's bounds on a statement, with links
const SourceLinks = ({ sources }) => (
  <li className="credence-sources">
    {sources.map((estimate, i) => (
      <div key={i}><RichText text={estimateSummary(estimate)} /> (<a href={estimate.source.url} title={estimate.source.text} target="_blank" rel="noreferrer">source</a>)</div>
    ))}
  </li>
);

// An edge's popup section, leading it: Pr(A = B), what each of `views` (null while they're worked out) says about proposition
// `index` of `propositions` (that the edge's classes are equal), with the max-entropy estimate and each
// value's sources, yours (`mine`) editable while it's the view shown.
const EdgeCredences = ({ index, propositions, views, shownView, mine }) => (
  <section className="edge-credences">
    <h6 className="problem-heading"><PropositionTex proposition={propositions[index]} before={"\\mathsf{Pr}("} after=")" /></h6>
    {views ? (
      <ul className="credence-list" style={LIST_STYLE}>
        {views.map((view) => {
          const { sources } = credenceIn(view, index);
          return (
            <React.Fragment key={view.id}>
              <CredenceRow
                name={view.name}
                className={view.id === shownView ? "is-shown" : ""}
                view={view}
                index={index}
                proposition={propositions[index]}
                mine={view.id === MINE && shownView === MINE ? mineControls(mine, propositions[index]) : null}
                showEstimate
              />
              {sources.length > 0 && <SourceLinks sources={sources} />}
            </React.Fragment>
          );
        })}
      </ul>
    ) : (
      <div className="text-muted small">Working out the worlds…</div>
    )}
  </section>
);

// An edge's popup section, for ClassGraphComp's edgeSection: what `speculation`'s views (useSpeculation)
// say about its classes being equal, unless they're known to be or not
export const edgeCredences = (speculation) => (edge) => {
  const collapse = collapseOf(edge);
  const { propositions, views, view } = speculation;
  return collapse && <EdgeCredences index={indexOf(propositions, collapse)} propositions={propositions} views={views} shownView={view} mine={speculation} />;
};

// "⚠ Incoherent: …", opening to the credences in `view` (yours) that conflict, and what implies what among them
export function IncoherenceWarning({ view, propositions }) {
  const { conflict, implications } = view.assessment;
  return (
    <WarningBanner title={`Incoherent: ${conflict.length} of your credences can't all hold`}>
      {conflict.map(({ proposition, lower, upper }) => (
        <div key={proposition}>
          <PropositionTex proposition={propositions[proposition]} before={"\\mathsf{Pr}("} after=")" /> {isPoint([lower, upper]) ? "= " : ""}{boundsText([lower, upper])}
        </div>
      ))}
      {implications.map(([a, b]) => (
        <div key={a + "-" + b}>
          <PropositionTex proposition={propositions[a]} /> implies <PropositionTex proposition={propositions[b]} />, so it can't be more probable.
        </div>
      ))}
    </WarningBanner>
  );
}

// "+ add statement", opening to a form adding "A = B" or "A ⊆ B" between two of `classes`: onAdd({classes, relation}).
// isListed(statement) says whether it's listed already, so it can't be added again.
export function StatementForm({ classes, isListed, onAdd }) {
  const [isOpen, setOpen] = useState(false);
  const [statement, setStatement] = useState({ from: classes[0], relation: RELATIONS[0], to: classes[1] });
  if (!isOpen) {
    return <Button variant="link" size="sm" className="credence-action" disabled={classes.length < 2} onClick={() => setOpen(true)}>+ add statement</Button>;
  }
  // the classes chosen, or others while those aren't among `classes` any more
  const from = classes.includes(statement.from) ? statement.from : classes[0];
  const to = classes.includes(statement.to) && statement.to !== from ? statement.to : classes.find((name) => name !== from);
  const proposed = { classes: [from, to], relation: statement.relation };
  const select = (field, options, label) => (
    <Form.Select size="sm" aria-label={label} value={{ from, to, relation: statement.relation }[field]} onChange={(event) => setStatement({ from, to, relation: statement.relation, [field]: event.target.value })}>
      {options.map((option) => <option key={option} value={option}>{option}</option>)}
    </Form.Select>
  );
  return (
    <Form className="statement-form" onSubmit={(event) => { event.preventDefault(); onAdd(proposed); setOpen(false); }}>
      {select("from", classes, "First class")}
      {select("relation", RELATIONS, "Relation")}
      {select("to", classes.filter((name) => name !== from), "Second class")}
      <Button type="submit" size="sm" variant="outline-secondary" disabled={isListed(proposed)}>Add</Button>
      <CloseButton aria-label="Cancel" onClick={() => setOpen(false)} />
    </Form>
  );
}
