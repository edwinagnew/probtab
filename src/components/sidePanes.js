import React, { Component } from 'react';

import { InlineTex } from 'react-tex';

import Accordion from 'react-bootstrap/Accordion';

import Offcanvas from 'react-bootstrap/Offcanvas';
import Button from 'react-bootstrap/Button';

import { texName, mentionedClasses } from '../classes';
import { problemFacts } from '../problems';

export class NodeSidePaneComp extends Component {
    render() {
      const { selectedNode, comp_dict, closePanel, ticked, onMention, zoomInto, selectProblem } = this.props;

      return (
        <div>
          <Offcanvas show={selectedNode !== ""} scroll={true} backdrop={false} onHide={closePanel} placement='end' id="offCanvasNodeComp">
            {comp_dict[selectedNode] ? (
              <>
                <Offcanvas.Header closeButton>
                  <Offcanvas.Title><InlineTex texContent={"$$" + texName(selectedNode) + "$$"} /></Offcanvas.Title>
                  <br></br>
                  <div>({comp_dict[selectedNode].shortDescription})</div>
                  <Button variant="outline-dark" size="sm" className="ms-auto me-2" onClick={() => zoomInto(selectedNode)}>Zoom in</Button>
                </Offcanvas.Header>
                <Offcanvas.Body>
                  <div className="panel-container">
                    <ClassDetails name={selectedNode} cls={comp_dict[selectedNode]} ticked={ticked} onMention={onMention} selectProblem={selectProblem} />
                  </div>
                </Offcanvas.Body>
              </>
            ) : (
              <Offcanvas.Header closeButton>
                <Offcanvas.Title>You're not supposed to see this!</Offcanvas.Title>
              </Offcanvas.Header>
            )}
          </Offcanvas>
        </div>
      );
    }
  }

  // a description of class `name`, with a button for each other class it mentions:
  // "+" adds it to the graph, "✓" (already drawn) goes to it
  const Described = ({ text, name, ticked, onMention }) => (
    <>
      <RichText text={text} />
      {mentionedClasses(text).filter((other) => other !== name).map((other) => {
        const drawn = ticked.includes(other);
        return (
          <Button key={other} variant={drawn ? "outline-secondary" : "outline-dark"} size="sm" className="mention-button"
            title={drawn ? "Go to it" : "Add to the graph"} onClick={() => onMention(other)}>
            {drawn ? "✓ " : "+ "}<InlineTex texContent={"$$" + texName(other) + "$$"} />
          </Button>
        );
      })}
    </>
  );

  const ClassDetails = ({ name, cls, ticked, onMention, selectProblem }) => {
    const describe = (text) => <Described text={text} name={name} ticked={ticked} onMention={onMention} />;

    return (
      <>
        <div>Informally: {describe(cls.informalDefinition)}</div>
        <br></br>
        <div style={{ whiteSpace: "pre-line" }}>Formally: {describe(cls.formalDefinition)}</div>
        <br></br>
        <ClassProblems name={name} selectProblem={selectProblem} />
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
  const ClassProblems = ({ name, selectProblem }) => {
    const facts = problemFacts(name);
    return facts.length > 0 && (
      <>
        <div>Includes:</div>
        <ul>
          {facts.map(({ problem, fact }) => (
            <li key={problem.name}>
              <button className="problem-chip" onClick={() => selectProblem(problem)}>{problem.name}</button>
              {fact.kind === "complete" && " (complete)"}: {problem.shortDescription}
            </li>
          ))}
        </ul>
      </>
    );
  };

  //a problem, and what's known about which classes it's in
  export const ProblemSidePaneComp = ({ problem, closePanel }) => (
    <Offcanvas show={problem !== null} scroll={true} backdrop={false} onHide={closePanel} placement='end' id="offCanvasProblemComp">
      {problem && (
        <>
          <Offcanvas.Header closeButton>
            <Offcanvas.Title>{problem.name}</Offcanvas.Title>
            <br></br>
            <div>({problem.shortDescription})</div>
          </Offcanvas.Header>
          <Offcanvas.Body>
            <div className="panel-container">
              <RichText text={problem.description} />
              <ul className="mt-3">
                {problem.facts.map((fact) => (
                  <li key={fact.class}>
                    <InlineTex texContent={(fact.kind === "complete" ? "Complete for $$" : "In $$") + texName(fact.class) + "$$" + (fact.info ? ". " : ".")} />
                    {fact.info && <RichText text={fact.info} />}
                    <div className="small text-muted">Source: <RichText text={fact.source} /></div>
                  </li>
                ))}
              </ul>
            </div>
          </Offcanvas.Body>
        </>
      )}
    </Offcanvas>
  );

  // e.g. texRelation("P", "NP") -> "$$\mathsf{P} \subseteq \mathsf{NP}$$"
  const texRelation = (from, to, isEquality) =>
    "$$" + texName(from) + (isEquality ? " = " : " \\subseteq ") + texName(to) + "$$";

  // text with $$TeX$$ and markdown-style [links](https://...)
  const RichText = ({ text }) => (
    <InlineTex texContent={text.replace(/\[([^[\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noreferrer">$1</a>')} />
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

  export class EdgeSidePaneComp extends Component {
    render() {
      const { edge, closePanel } = this.props;

      const complicatedness_dict = {
        0: "Trivial",
        1: "Easy",
        2: "Medium",
        3: "Hard",
        4: "Very Hard"
      };

      return (
        <Offcanvas show={edge !== undefined} scroll={true} backdrop={false} onHide={closePanel} placement='end' id="offCanvasEdgeComp">
          {edge ? (
            <>
              <Offcanvas.Header closeButton className="text-center">
                <InlineTex texContent={texRelation(edge.from, edge.to, edge.isEquality)} />
              </Offcanvas.Header>
              <Offcanvas.Body>
                <div className="panel-container" style={{ margin: "10px" }}>
                  Follows from:
                  <Accordion alwaysOpen={true}>
                    {edge.path.map((step, index) => (
                      <Accordion.Item eventKey={index.toString()} key={index}>
                        <Accordion.Header>
                          <div>
                            <InlineTex texContent={texRelation(step.from, step.to, step.isEquality)} />
                          </div>

                          <div style={{ marginLeft: 'auto', marginRight: 0, fontSize: 'small' }}>{complicatedness_dict[step.complicatedness]}</div>
                        </Accordion.Header>
                        <Accordion.Body>
                          <StepExplanation step={step} />
                          {step.source && <div className="small text-muted">Source: <RichText text={step.source} /></div>}
                        </Accordion.Body>
                      </Accordion.Item>
                    ))}
                  </Accordion>
                </div>
              </Offcanvas.Body>
            </>
          ) : (
            <Offcanvas.Header closeButton>
              <Offcanvas.Title>You're not supposed to see this!</Offcanvas.Title>
            </Offcanvas.Header>
          )}
        </Offcanvas>
      );
    }
  }
