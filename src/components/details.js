// What popups show: a class, a problem, or why an edge holds.

import React from 'react';

import { InlineTex } from 'react-tex';

import Accordion from 'react-bootstrap/Accordion';
import Button from 'react-bootstrap/Button';

import { comp_dict, texName, splitAtMentions } from '../classes';
import { HYPOTHETICAL_COLOUR } from "../utils";
import { problemFacts } from '../problems';
import { SmallGraph } from './smallGraph';

import '../styles/mention_styles.css';

const texClass = (name) => "$$" + texName(name) + "$$";

// e.g. texRelation("P", "NP") -> "$$\mathsf{P} \subseteq \mathsf{NP}$$"
export const texRelation = (from, to, isEquality) =>
  "$$" + texName(from) + (isEquality ? " = " : " \\subseteq ") + texName(to) + "$$";

const escapeHtml = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const withLinks = (html) => html.replace(/\[([^[\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noreferrer">$1</a>');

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
  splitAtMentions(text, [name]).map(({ text, mention }, index) => (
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
  const cls = comp_dict[name];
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
  const facts = problemFacts(name);
  return facts.length > 0 && (
    <>
      <div>Includes:</div>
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

// a problem: what it asks, a yes and a no instance, and which classes it's known to be in
export const ProblemDetails = ({ problem }) => (
  <>
    <div className="text-muted small mb-2">{problem.shortDescription}</div>
    <RichText text={problem.description} />
    {problem.examples && (
      <>
        <h6 className="problem-heading">Examples</h6>
        <div className="problem-examples">
          <Example label="Yes" text={problem.examples.yes} graph={problem.examples.yesGraph} />
          <Example label="No" text={problem.examples.no} graph={problem.examples.noGraph} />
        </div>
      </>
    )}
    <h6 className="problem-heading">Complexity</h6>
    {problem.facts.map((fact) => (
      <div key={fact.class} className="problem-fact">
        <b><InlineTex texContent={(fact.kind === "complete" ? "Complete for " : "In ") + texClass(fact.class) + "."} /></b>{" "}
        {fact.info && <RichText text={fact.info} />}
        <div className="small text-muted">Source: <RichText text={fact.source} /></div>
      </div>
    ))}
  </>
);

// why a step of a path holds
const StepExplanation = ({ step }) => {
  if (step.derivedBy) {
    const premises = step.derivedBy.if.map(([from, to]) => texRelation(from, to, false)).join(" and ");
    return <RichText text={"Since " + premises + ": " + step.info} />;
  }
  if (step.info) return <RichText text={step.info} />;
  return step.complicatedness === 0 ? "Follows from definitions. Why not read them?" : "See the source.";
};

const COMPLICATEDNESS = ["Trivial", "Easy", "Medium", "Hard", "Very Hard"];

// the chain of results an edge follows from
// how hard a step is, or, on Speculate, that it's assumed or follows from what is (in the hypotheses' colour)
const StepLabel = ({ step }) => {
  const hypothetical = step.isHypothesis || step.derivedBy;
  return (
    <div className="step-label" style={hypothetical ? { color: HYPOTHETICAL_COLOUR } : undefined}>
      {step.isHypothesis ? "Hypothesis" : step.derivedBy ? "Implied" : COMPLICATEDNESS[step.complicatedness]}
    </div>
  );
};

// the steps of one chain of inclusions, each expanding to its explanation
const Steps = ({ path }) => (
  <Accordion alwaysOpen={true}>
    {path.map((step, index) => (
      <Accordion.Item eventKey={index.toString()} key={index}>
        <Accordion.Header>
          <div>
            <InlineTex texContent={texRelation(step.from, step.to, step.isEquality)} />
          </div>
          <StepLabel step={step} />
        </Accordion.Header>
        <Accordion.Body>
          <StepExplanation step={step} />
          {step.source && <div className="small text-muted">Source: <RichText text={step.source} /></div>}
        </Accordion.Body>
      </Accordion.Item>
    ))}
  </Accordion>
);

// why an edge holds; an equality proved as two inclusions shows each under its own heading
export const EdgeDetails = ({ edge }) =>
  edge.parts.length === 1 ? (
    <>
      Follows from:
      <Steps path={edge.path} />
    </>
  ) : (
    edge.parts.map((part) => (
      <div key={part.from} className="edge-part">
        <InlineTex texContent={texRelation(part.from, part.to, false)} /> follows from:
        <Steps path={part.path} />
      </div>
    ))
  );
