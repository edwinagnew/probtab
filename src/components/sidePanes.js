import React, { Component } from 'react';

import { InlineTex } from 'react-tex';

import Accordion from 'react-bootstrap/Accordion';

import Offcanvas from 'react-bootstrap/Offcanvas';

import { makeTexSafe } from '../utils';

export class NodeSidePaneComp extends Component {
    render() {
      const { selectedNode, comp_dict, closePanel } = this.props;

      return (
        <div>
          <Offcanvas show={selectedNode !== ""} scroll={true} backdrop={false} onHide={closePanel} placement='end' id="offCanvasNodeComp">
            {comp_dict[selectedNode] ? (
              <>
                <Offcanvas.Header closeButton>
                  <Offcanvas.Title>{selectedNode}</Offcanvas.Title>
                  <br></br>
                  <div>({comp_dict[selectedNode].shortDescription})</div>
                </Offcanvas.Header>
                <Offcanvas.Body>
                  <div className="panel-container">
                    <ClassDetails cls={comp_dict[selectedNode]} />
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

  const ClassDetails = ({ cls }) => (
    <>
      <div>Informally: {cls.informalDefinition}</div>
      <br></br>
      <div style={{ whiteSpace: "pre-line" }}>Formally: <InlineTex texContent={cls.formalDefinition} /></div>
      <br></br>
      <div>Includes:</div>
      <ul>
        {cls.includes.map((inc, index) => (
          <li key={index}>{inc}</li>
        ))}
      </ul>
      <div>Notes:</div>
      <ul>
        {cls.extraInfos.map((info, index) => (
          <li key={index}>
            <InlineTex texContent={info} />
          </li>
        ))}
      </ul>
      {cls.source && <div className="small text-muted">Adapted from the <a href={cls.source.url}>{cls.source.name}</a>.</div>}
    </>
  );

  // e.g. texRelation("P", "NP") -> "$$\mathsf{P} \subseteq \mathsf{NP}$$"
  const texRelation = (from, to, isEquality) =>
    "$$\\mathsf{" + makeTexSafe(from) + "}" + (isEquality ? " = " : " \\subseteq ") + "\\mathsf{" + makeTexSafe(to) + "}$$";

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
                          {step.info ? <InlineTex texContent={step.info} /> : "Follows from definitions. Why not read them?"}
                          {step.source && <div className="small text-muted">Source: {step.source}</div>}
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
