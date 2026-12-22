// What popups show: a class, a problem, or why an edge holds.

import React from 'react';

import { InlineTex } from 'react-tex';

import Accordion from 'react-bootstrap/Accordion';
import Button from 'react-bootstrap/Button';

import { HYPOTHETICAL_INCLUSION_COLOUR, HYPOTHETICAL_EXCLUSION_COLOUR } from "../utils";
import { INCLUSION, EXCLUSION } from "../relations";
import { useLandscape } from "../landscapes";
import { SmallGraph } from './smallGraph';

import '../styles/mention_styles.css';

// ⊆, or = for a step that is half of an equality
const stepRelation = (step) => (step.isEquality ? "=" : INCLUSION);

const escapeHtml = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;");
// a URL may hold parentheses in pairs, as many DOIs do: 10.1016/S0022-0000(70)80006-X
const withLinks = (html) => html.replace(/\[([^[\]]+)\]\((https?:(?:[^()\s]|\([^()\s]*\))+)\)/g, '<a href="$2" target="_blank" rel="noreferrer">$1</a>');

// text with $$TeX$$ and markdown-style [links](https://...). InlineTex renders the
// text outside the TeX as HTML, so that is escaped before the links are made.
export const RichText = ({ text }) => (
  <InlineTex texContent={text.split(/(\$\$.*?\$\$)/).map((part, i) => (i % 2 ? part : withLinks(escapeHtml(part)))).join("")} />
);

// where a click happened, for opening a popup beside it (in a window of its own, if shift was held)
export const clickPoint = (event) => ({ x: event.clientX, y: event.clientY, separate: event.shiftKey });

// a description of class `name`, with a button just after each other class it mentions:
// one adding it to the graph, or (if it's drawn already) opening it
const Described = ({ text, name, ticked, onMention }) =>
  useLandscape().splitAtMentions(text, [name]).map(({ text, mention }, index) => (
    <React.Fragment key={index}>
      <RichText text={text} />
      {mention && <MentionButton name={mention} drawn={ticked.includes(mention)} onMention={onMention} />}
    </React.Fragment>
  ));

// tiny line icons, drawn in the text colour: a plus, and a box with an arrow leaving it (a popup)
const mentionIcons = {
  add: <path d="M8 2.5v11M2.5 8h11" />,
  open: <path d="M13.5 9v4.5h-11v-11H7M10 2.5h3.5V6M13.5 2.5 7.5 8.5" />,
};

// a tiny icon button after a name: "add" it to the graph, or "open" its popup
const IconButton = ({ icon, label, onClick }) => (
  <button className="mention" title={label} aria-label={label} onClick={(event) => onClick(clickPoint(event))}>
    <svg viewBox="0 0 16 16" aria-hidden="true">{mentionIcons[icon]}</svg>
  </button>
);

const MentionButton = ({ name, drawn, onMention }) => (
  <IconButton icon={drawn ? "open" : "add"} label={(drawn ? "Open " : "Add to the graph: ") + name} onClick={(point) => onMention(name, point)} />
);

// a class's definitions, problems and notes. open(kind, key, point) opens another popup
export const ClassDetails = ({ name, ticked, onMention, open }) => {
  const cls = useLandscape().comp_dict[name];
  const describe = (text) => <Described text={text} name={name} ticked={ticked} onMention={onMention} />;

  return (
    <>
      <Button variant="outline-dark" size="sm" className="float-end ms-2" onClick={(event) => open("zoom", name, clickPoint(event))}>Zoom in</Button>
      <div className="text-muted mb-2">{cls.shortDescription}</div>
      <div>Informally: {describe(cls.informalDefinition)}</div>
      <br></br>
      <div style={{ whiteSpace: "pre-line" }}>Formally: {describe(cls.formalDefinition)}</div>
      <br></br>
      <ClassProblems name={name} open={open} />
      <div>Notes:</div>
      <ul>
        {cls.extraInfos.map((info, index) => (
          <li key={index}>
            {describe(info)}
          </li>
        ))}
      </ul>
      {cls.source && <div className="small text-muted">Adapted from the <a href={cls.source.url} target="_blank" rel="noreferrer">{cls.source.name}</a>.</div>}
    </>
  );
};

// the problems recorded as complete for, or in, a class
const ClassProblems = ({ name, open }) => {
  const { problemFacts, terms } = useLandscape();
  const facts = problemFacts(name);
  return facts.length > 0 && (
    <>
      <div>{terms.problems}</div>
      <ul>
        {facts.map(({ problem, fact }) => (
          <li key={problem.name}>
            {problem.name}
            <IconButton icon="open" label={"Open " + problem.name} onClick={(point) => open("problem", problem.name, point)} />
            {fact.kind === "complete" && " (complete)"}: {problem.shortDescription}
          </li>
        ))}
      </ul>
    </>
  );
};

// an example instance of a problem, drawn if it's a graph
const Example = ({ label, text, graph }) => (
  <div className="problem-example">
    <div className="problem-example-label">{label}</div>
    {graph && <SmallGraph graph={graph} />}
    <RichText text={text} />
  </div>
);

// A problem: what it asks, examples, and which classes it's known to be in. A decision problem's examples
// are a yes and a no instance; a family of polynomials has `instances` ([{label, text}]) instead, its first few polynomials.
export const ProblemDetails = ({ problem }) => (
  <>
    <div className="text-muted small mb-2">{problem.shortDescription}</div>
    <RichText text={problem.description} />
    {(problem.examples || problem.instances) && (
      <>
        <h6 className="problem-heading">Examples</h6>
        <div className="problem-examples">
          {problem.examples ? (
            <>
              <Example label="Yes" text={problem.examples.yes} graph={problem.examples.yesGraph} />
              <Example label="No" text={problem.examples.no} graph={problem.examples.noGraph} />
            </>
          ) : problem.instances.map(({ label, text }) => <Example key={label} label={label} text={text} />)}
        </div>
      </>
    )}
    <h6 className="problem-heading">Complexity</h6>
    {problem.facts.map((fact) => (
      <div key={fact.class} className="problem-fact">
        <b><FactClaim fact={fact} /></b>{" "}
        {fact.info && <RichText text={fact.info} />}
        <div className="small text-muted">Source: <RichText text={fact.source} /></div>
      </div>
    ))}
  </>
);

// e.g. "Complete for NP."
const FactClaim = ({ fact }) => {
  const { terms, texClass } = useLandscape();
  return <InlineTex texContent={terms[fact.kind] + " " + texClass(fact.class) + "."} />;
};

// why a step of a path holds
const StepExplanation = ({ step }) => {
  const { texRelation } = useLandscape();
  if (step.derivedBy) {
    const premises = step.derivedBy.if.map(([from, to]) => texRelation(from, to)).join(" and ");
    return <RichText text={"Since " + premises + ": " + step.info} />;
  }
  if (step.info) return <RichText text={step.info} />;
  return step.complicatedness === 0 ? "Follows from definitions. Why not read them?" : "See the source.";
};

const COMPLICATEDNESS = ["Trivial", "Easy", "Medium", "Hard", "Very Hard"];

// a step's label ([text, colour]): how hard it is, or, in the conditional world, whether it is
// assumed, implied by what is, or known, in the colour of the edges it's drawn as
const inclusionLabel = (step) =>
  step.isHypothesis ? ["Hypothesis", HYPOTHETICAL_INCLUSION_COLOUR]
  : step.derivedBy ? ["Implied", HYPOTHETICAL_INCLUSION_COLOUR]
  : [COMPLICATEDNESS[step.complicatedness]];
const exclusionLabel = (explanation) =>
  explanation.exclusion.isHypothesis ? ["Hypothesis", HYPOTHETICAL_EXCLUSION_COLOUR]
  : explanation.isHypothetical ? ["Implied", HYPOTHETICAL_EXCLUSION_COLOUR]
  : [COMPLICATEDNESS[explanation.exclusion.complicatedness] ?? "Known"];

// one step of an explanation: a relation (in TeX), labelled, expanding to why it holds
const StepItem = ({ eventKey, tex, label: [text, colour], children }) => (
  <Accordion.Item eventKey={eventKey}>
    <Accordion.Header>
      <div>
        <InlineTex texContent={tex} />
      </div>
      <div className="step-label" style={colour ? { color: colour } : undefined}>{text}</div>
    </Accordion.Header>
    <Accordion.Body>{children}</Accordion.Body>
  </Accordion.Item>
);

const Source = ({ source }) => source && <div className="small text-muted">Source: <RichText text={source} /></div>;

const InclusionItem = ({ eventKey, step }) => (
  <StepItem eventKey={eventKey} tex={useLandscape().texRelation(step.from, step.to, stepRelation(step))} label={inclusionLabel(step)}>
    <StepExplanation step={step} />
    <Source source={step.source} />
  </StepItem>
);

// the steps of one chain of inclusions, each expanding to its explanation
const Steps = ({ path }) => (
  <Accordion alwaysOpen={true}>
    {path.map((step, index) => <InclusionItem eventKey={index.toString()} key={index} step={step} />)}
  </Accordion>
);

// an exclusion, expanding to what it follows from, or why it's assumed or known
const ExclusionItem = ({ eventKey, explanation }) => {
  const { from, to, exclusion, source } = explanation;
  const strict = exclusion.strictInclusion;
  const { texRelation } = useLandscape();
  return (
    <StepItem eventKey={eventKey} tex={texRelation(from, to, EXCLUSION)} label={exclusionLabel(explanation)}>
      {source ? <ExclusionDetails explanation={explanation} />
        : <RichText text={(strict ? texRelation(strict.from, strict.to, "⊊") + ". " : "") + exclusion.info} />}
      {!source && <Source source={exclusion.source} />}
    </StepItem>
  );
};

// a conditional theorem, as used to refute its premise: "A ⊆ B ⇒ X ⊆ Y"
const ConditionalItem = ({ eventKey, conditional, conclusion }) => {
  const [[from, to]] = conditional.if;
  const { texTerms } = useLandscape();
  return (
    <StepItem eventKey={eventKey} tex={"$$" + texTerms(from, to) + " \\Rightarrow " + texTerms(conclusion.from, conclusion.to) + "$$"} label={["Known"]}>
      <RichText text={conditional.info} />
      <Source source={conditional.source} />
    </StepItem>
  );
};

// the argument for a derived exclusion X' ⊄ Y', in a line: what it follows from, in the landscape's TeX
function exclusionArgument({ source, paths, conditional }, texRelation) {
  const excluded = texRelation(source.from, source.to, EXCLUSION);
  if (conditional) {
    const [[from, to]] = conditional.if;
    return "Follows from " + excluded + ", as " + texRelation(from, to) + " would imply " + texRelation(source.from, source.to) + ":";
  }
  const widenings = paths.filter((path) => path.length > 0).map((path) => texRelation(path[0].from, path[path.length - 1].to));
  return "Follows from " + [excluded, ...widenings].join(" and ") + ":";
}

// why an exclusion holds: assumed or known outright, or the exclusion it follows from
// and the inclusions (or the conditional theorem) that take it there
const ExclusionDetails = ({ explanation }) => {
  const { texRelation } = useLandscape();
  if (!explanation.source) {
    return (
      <>
        Follows from:
        <Accordion alwaysOpen={true}><ExclusionItem eventKey="0" explanation={explanation} /></Accordion>
      </>
    );
  }
  return (
    <>
      <RichText text={exclusionArgument(explanation, texRelation)} />
      <ExclusionSteps explanation={explanation} />
    </>
  );
};

// the steps a derived exclusion follows from: the exclusion it widens or refutes with, then the inclusions or the conditional theorem
const ExclusionSteps = ({ explanation: { source, paths, conditional } }) => (
  <Accordion alwaysOpen={true}>
    <ExclusionItem eventKey="source" explanation={source} />
    {(paths ?? []).flat().map((step, index) => <InclusionItem eventKey={index.toString()} key={index} step={step} />)}
    {conditional && <ConditionalItem eventKey="conditional" conditional={conditional} conclusion={source} />}
  </Accordion>
);

// Why an inclusion A ⊆ B is strict (`explanation`, of B ⊄ A), as its own step under the inclusion's:
// B ⊄ A known outright, or the steps it follows from
const StrictNote = ({ explanation }) => {
  const { texRelation } = useLandscape();
  const exclusion = <InlineTex texContent={texRelation(explanation.from, explanation.to, EXCLUSION)} />;
  return (
    <div className="edge-strict">
      {explanation.source ? (
        <>
          <div>Strict, as {exclusion}, which follows from:</div>
          <ExclusionSteps explanation={explanation} />
        </>
      ) : (
        <>
          <div>Strict, as {exclusion}:</div>
          <Accordion alwaysOpen={true}><ExclusionItem eventKey="strict" explanation={explanation} /></Accordion>
        </>
      )}
    </div>
  );
};

// EdgeDetails folded away under "Why" and the edge's `title`, for a popup that leads with something else
export const FoldedEdgeDetails = ({ edge, title }) => (
  <Accordion className="why-fold">
    <Accordion.Item eventKey="why">
      <Accordion.Header>Why&nbsp;{title}</Accordion.Header>
      <Accordion.Body><EdgeDetails edge={edge} /></Accordion.Body>
    </Accordion.Item>
  </Accordion>
);

// why an edge holds, and if it's known to be strict, why; an equality proved as two inclusions shows each under its own heading
export const EdgeDetails = ({ edge }) => {
  const { texRelation } = useLandscape();
  return edge.isExclusion ? (
    <ExclusionDetails explanation={edge.explanation} />
  ) : edge.parts.length === 1 ? (
    <>
      Follows from:
      <Steps path={edge.path} />
      {edge.strict && <StrictNote explanation={edge.strict} />}
    </>
  ) : (
    edge.parts.map((part) => (
      <div key={part.from} className="edge-part">
        <InlineTex texContent={texRelation(part.from, part.to)} /> follows from:
        <Steps path={part.path} />
      </div>
    ))
  );
};
