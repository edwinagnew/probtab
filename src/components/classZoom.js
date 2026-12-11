import React, { useEffect } from "react";

import Button from "react-bootstrap/Button";
import { InlineTex } from "react-tex";

import { texName } from "../classes";
import { problems, problemRegions } from "../problems";

const texClass = (name) => "$$" + texName(name) + "$$";

const ProblemList = ({ problems, onSelect }) =>
  problems.length > 0 && (
    <div className="zoom-problems">
      {problems.map((problem) => (
        <button key={problem.name} className="problem-chip" title={problem.shortDescription} onClick={() => onSelect(problem)}>
          {problem.name}
        </button>
      ))}
    </div>
  );

// a class as a Venn-diagram region: complete problems along the top, smaller classes at the bottom
const Region = ({ region, onSelect }) => (
  <div className="zoom-region">
    <div className="zoom-region-name"><InlineTex texContent={texClass(region.name)} /></div>
    {region.complete.length > 0 && (
      <div className="zoom-complete">
        <div className="zoom-caption"><InlineTex texContent={texClass(region.name)} />-complete</div>
        <ProblemList problems={region.complete} onSelect={onSelect} />
      </div>
    )}
    <ProblemList problems={region.others} onSelect={onSelect} />
    {region.regions.length > 0 && (
      <div className="zoom-subregions">
        {region.regions.map((child) => <Region key={child.name} region={child} onSelect={onSelect} />)}
      </div>
    )}
  </div>
);

//the problems known to be in a class, drawn over the graph after zooming into it
export const ClassZoomComp = ({ name, inclusions, onClose, onSelectProblem }) => {
  useEffect(() => {
    const closeOnEscape = (event) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  const region = problemRegions(name, problems, inclusions);
  const isEmpty = region.complete.length + region.others.length + region.regions.length === 0;

  return (
    <div className="class-zoom">
      <Button variant="outline-dark" size="sm" className="zoom-back" onClick={onClose}>← Back to the graph</Button>
      {isEmpty ? (
        <div className="zoom-empty">No problems recorded for <InlineTex texContent={texClass(name)} /> yet.</div>
      ) : (
        <Region region={region} onSelect={onSelectProblem} />
      )}
    </div>
  );
};
