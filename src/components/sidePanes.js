import React, { Component } from 'react';

import { InlineTex } from 'react-tex';

import Accordion from 'react-bootstrap/Accordion';

import Offcanvas from 'react-bootstrap/Offcanvas';
import Button from 'react-bootstrap/Button';

import { texName, mentionedClasses } from '../classes';

export class NodeSidePaneComp extends Component {
    render() {
      const { selectedNode, comp_dict, closePanel, ticked, addClasses } = this.props;

      return (
        <div>
          <Offcanvas show={selectedNode !== ""} scroll={true} backdrop={false} onHide={closePanel} placement='end' id="offCanvasNodeComp">
            {comp_dict[selectedNode] ? (
              <>
                <Offcanvas.Header closeButton>
                  <Offcanvas.Title><InlineTex texContent={"$$" + texName(selectedNode) + "$$"} /></Offcanvas.Title>
                  <br></br>
                  <div>({comp_dict[selectedNode].shortDescription})</div>
                </Offcanvas.Header>
                <Offcanvas.Body>
                  <div className="panel-container">
                    <ClassDetails name={selectedNode} cls={comp_dict[selectedNode]} ticked={ticked} addClasses={addClasses} />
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

  // a description of class `name`, with buttons adding the other classes it mentions to the graph
  const Described = ({ text, name, ticked, addClasses }) => (
    <>
      <RichText text={text} />
      {mentionedClasses(text).filter((other) => other !== name && !ticked.includes(other)).map((other) => (
        <Button key={other} variant="outline-dark" size="sm" className="mention-button" title="Add to the graph" onClick={() => addClasses([other])}>
          + <InlineTex texContent={"$$" + texName(other) + "$$"} />
        </Button>
      ))}
    </>
  );

  const ClassDetails = ({ name, cls, ticked, addClasses }) => {
    const describe = (text) => <Described text={text} name={name} ticked={ticked} addClasses={addClasses} />;

    return (
      <>
        <div>Informally: {describe(cls.informalDefinition)}</div>
        <br></br>
        <div style={{ whiteSpace: "pre-line" }}>Formally: {describe(cls.formalDefinition)}</div>
        <br></br>
        {cls.includes.length > 0 && (
          <>
            <div>Includes:</div>
            <ul>
              {cls.includes.map((inc, index) => (
                <li key={index}>{inc}</li>
              ))}
            </ul>
          </>
        )}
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
