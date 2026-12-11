// What popups show: a class, a problem, or why an edge holds.

import React from 'react';

import { InlineTex } from 'react-tex';

import Accordion from 'react-bootstrap/Accordion';
import Button from 'react-bootstrap/Button';

import { comp_dict, texName, mentionedClasses } from '../classes';
import { problemFacts } from '../problems';

const texClass = (name) => "$$" + texName(name) + "$$";

// e.g. texRelation("P", "NP") -> "$$\mathsf{P} \subseteq \mathsf{NP}$$"
export const texRelation = (from, to, isEquality) =>
  "$$" + texName(from) + (isEquality ? " = " : " \\subseteq ") + texName(to) + "$$";

// text with $$TeX$$ and markdown-style [links](https://...)
export const RichText = ({ text }) => (
  <InlineTex texContent={text.replace(/\[([^[\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noreferrer">$1</a>')} />
);

// where a click happened, for opening a popup beside it
const clickPoint = (event) => ({ x: event.clientX, y: event.clientY });

// a popup's title for a class, e.g. "NP (Nondeterministic polynomial time)"
export const ClassTitle = ({ name }) => (
  <><InlineTex texContent={texClass(name)} /> <span className="text-muted small">({comp_dict[name].shortDescription})</span></>
);

// a description of class `name`, with a button for each other class it mentions:
// "+" adds it to the graph, "✓" (already drawn) opens it
const Described = ({ text, name, ticked, onMention }) => (
  <>
    <RichText text={text} />
    {mentionedClasses(text).filter((other) => other !== name).map((other) => {
      const drawn = ticked.includes(other);
      return (
        <Button key={other} variant={drawn ? "outline-secondary" : "outline-dark"} size="sm" className="mention-button"
          title={drawn ? "Open it" : "Add to the graph"} onClick={(event) => onMention(other, clickPoint(event))}>
          {drawn ? "✓ " : "+ "}<InlineTex texContent={texClass(other)} />
        </Button>
      );
    })}
  </>
);

// a class's definitions, problems and notes. open(kind, key, point) opens another popup
export const ClassDetails = ({ name, ticked, onMention, open }) => {
  const cls = comp_dict[name];
  const describe = (text) => <Described text={text} name={name} ticked={ticked} onMention={onMention} />;

  return (
    <>
      <Button variant="outline-dark" size="sm" className="float-end ms-2" onClick={(event) => open("zoom", name, clickPoint(event))}>Zoom in</Button>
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
      {cls.source && <div className="small text-muted">Adapted from the <a href={cls.source.url}>{cls.source.name}</a>.</div>}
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
            <button className="problem-chip" onClick={(event) => open("problem", problem.name, clickPoint(event))}>{problem.name}</button>
            {fact.kind === "complete" && " (complete)"}: {problem.shortDescription}
          </li>
        ))}
      </ul>
    </>
  );
};

// a problem, and what's known about which classes it's in
export const ProblemDetails = ({ problem }) => (
  <>
    <div className="text-muted small mb-2">{problem.shortDescription}</div>
    <RichText text={problem.description} />
    <ul className="mt-3">
      {problem.facts.map((fact) => (
        <li key={fact.class}>
          <InlineTex texContent={(fact.kind === "complete" ? "Complete for " : "In ") + texClass(fact.class) + (fact.info ? ". " : ".")} />
          {fact.info && <RichText text={fact.info} />}
          <div className="small text-muted">Source: <RichText text={fact.source} /></div>
        </li>
      ))}
    </ul>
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
export const EdgeDetails = ({ edge }) => (
  <>
    Follows from:
    <Accordion alwaysOpen={true}>
      {edge.path.map((step, index) => (
        <Accordion.Item eventKey={index.toString()} key={index}>
          <Accordion.Header>
            <div>
              <InlineTex texContent={texRelation(step.from, step.to, step.isEquality)} />
            </div>

            <div style={{ marginLeft: 'auto', marginRight: 0, fontSize: 'small' }}>{COMPLICATEDNESS[step.complicatedness]}</div>
          </Accordion.Header>
          <Accordion.Body>
            <StepExplanation step={step} />
            {step.source && <div className="small text-muted">Source: <RichText text={step.source} /></div>}
          </Accordion.Body>
        </Accordion.Item>
      ))}
    </Accordion>
  </>
);
