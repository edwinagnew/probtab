import React, { Component } from 'react';

import { InlineTex } from 'react-tex';

import Accordion from 'react-bootstrap/Accordion';

import Offcanvas from 'react-bootstrap/Offcanvas';

import { makeTexSafe } from '../utils';

// Shows one class, or several equal classes merged into one node
export class NodeSidePaneComp extends Component {
    render() {
      const { selectedClasses, comp_dict, openPanel, closePanel } = this.props;
      const isMerged = selectedClasses.length > 1;

      return (
        <div>
          <Offcanvas show={openPanel} scroll={true} backdrop={false} onHide={closePanel} placement='end' id="offCanvasNodeComp">
            {selectedClasses.length > 0 ? (
              <>
                <Offcanvas.Header closeButton>
                  <Offcanvas.Title>{selectedClasses.join(" = ")}</Offcanvas.Title>
                  <br></br>
                  <div>({selectedClasses.map((name) => comp_dict[name].shortDescription).join(" = ")})</div>
                </Offcanvas.Header>
                <Offcanvas.Body>
                  {selectedClasses.map((name) => (
                    <div className="panel-container" key={name}>
                      {isMerged && <h5>{name}</h5>}
                      <ClassDetails cls={comp_dict[name]} />
                    </div>
                  ))}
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

  // e.g. ["PSPACE", "IP"] -> "\mathsf{PSPACE} = \mathsf{IP}"
  const texClasses = (names) => names.map((name) => "\\mathsf{" + makeTexSafe(name) + "}").join(" = ");

  export class EdgeSidePaneComp extends Component {
    render() {
      const { selectedEdge, edgeDict, openPanel, closePanel } = this.props;
      const edge = edgeDict[selectedEdge];
  
      const complicatedness_dict = {
        0: "Trivial",
        1: "Easy",
        2: "Medium",
        3: "Hard",
        4: "Very Hard"
      };
  
      return (
        <Offcanvas show={openPanel} scroll={true} backdrop={false} onHide={closePanel} placement='end' id="offCanvasEdgeComp">
          {edge ? (
            <>
              <Offcanvas.Header closeButton className="text-center">
                <InlineTex texContent={"$$" + texClasses(edge.from) + " \\subseteq " + texClasses(edge.to) + "$$"} />
              </Offcanvas.Header>
              <Offcanvas.Body>
                <div className="panel-container" style={{ margin: "10px" }}>
                  Follows from:
                  <Accordion alwaysOpen={true}>
                    {edge.path.map((step, index) => (
                      <Accordion.Item eventKey={index.toString()} key={index}>
                        <Accordion.Header>
                          <div>
                            <InlineTex texContent={"$$" + texClasses([step.from]) + (step.isEquality ? " = " : " \\subseteq ") + texClasses([step.to]) + "$$"} />
                          </div>
  
                          <div style={{ marginLeft: 'auto', marginRight: 0, fontSize: 'small' }}>{complicatedness_dict[step.complicatedness]}</div>
                        </Accordion.Header>
                        <Accordion.Body>
                          {step.info ? <InlineTex texContent={step.info} /> : "Follows from definitions. Why not read them?"}
                          <div className="small text-muted">Source: {step.source}</div>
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
  