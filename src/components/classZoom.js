import React, { useState } from "react";

import Form from "react-bootstrap/Form";
import { InlineTex } from "react-tex";

import { classNames, texName } from "../classes";
import { problemRegions, subclassesWithProblems } from "../problems";
import { clickPoint } from "./details";

const texClass = (name) => "$$" + texName(name) + "$$";

const ProblemList = ({ problems, open }) =>
  problems.length > 0 && (
    <div className="zoom-problems">
      {problems.map((problem) => (
        <button key={problem.name} className="problem-chip" title={problem.shortDescription}
          onClick={(event) => open("problem", problem.name, clickPoint(event))}>
          {problem.name}
        </button>
      ))}
    </div>
  );

// problems known to be in smaller classes that aren't shown, behind a "+N more" button
const MoreProblems = ({ problems, open }) => {
  const [expanded, setExpanded] = useState(false);
  if (problems.length === 0) return null;
  return expanded ? (
    <ProblemList problems={problems} open={open} />
  ) : (
    <button className="zoom-more" title="Problems known to be in smaller classes that aren't shown" onClick={() => setExpanded(true)}>
      +{problems.length} more
    </button>
  );
};

// a class as a Venn-diagram region: complete problems along the top, smaller classes at the bottom
const Region = ({ region, open }) => (
  <div className="zoom-region">
    <div className="zoom-region-name"><InlineTex texContent={"$$" + region.names.map(texName).join(" = ") + "$$"} /></div>
    {region.complete.length > 0 && (
      <div className="zoom-complete">
        <ProblemList problems={region.complete} open={open} />
        <div className="zoom-caption">complete</div>
      </div>
    )}
    <ProblemList problems={region.others} open={open} />
    <MoreProblems problems={region.more} open={open} />
    {region.regions.length > 0 && (
      <div className="zoom-subregions">
        {region.regions.map((child) => <Region key={child.names.join("=")} region={child} open={open} />)}
      </div>
    )}
  </div>
);

// chips choosing which smaller classes to draw inside the zoomed-in class
const SubclassToggles = ({ name, subclasses, shown, setShown }) =>
  subclasses.length > 0 && (
    <div className="zoom-toggles">
      <span className="zoom-caption">Show inside:</span>
      <Form.Check type="switch" id={"zoom-show-all-" + name} className="zoom-show-all" label="All" aria-label="Show all"
        checked={shown.length === subclasses.length} onChange={(event) => setShown(event.target.checked ? subclasses : [])} />
      {subclasses.map((name) => {
        const isShown = shown.includes(name);
        return (
          <button key={name} className={"zoom-toggle" + (isShown ? " shown" : "")} aria-pressed={isShown} aria-label={name}
            onClick={() => setShown(isShown ? shown.filter((other) => other !== name) : [...shown, name])}>
            <InlineTex texContent={texClass(name)} />
          </button>
        );
      })}
    </div>
  );

//the problems known to be in a class, as a Venn diagram, starting with the smaller classes that are on the graph
export const ClassZoomComp = ({ name, inclusions, ticked, open }) => {
  const subclasses = subclassesWithProblems(name, classNames, inclusions);
  const [shown, setShown] = useState(() => subclasses.filter((other) => ticked.includes(other)));
  const region = problemRegions(name, inclusions, shown);
  const isEmpty = region.complete.length + region.others.length + region.regions.length === 0;

  return (
    <>
      <SubclassToggles name={name} subclasses={subclasses} shown={shown} setShown={setShown} />
      {isEmpty ? (
        <div className="zoom-empty">No problems recorded for <InlineTex texContent={texClass(name)} /> yet.</div>
      ) : (
        <div className="zoom-diagram"><Region region={region} open={open} /></div>
      )}
    </>
  );
};
