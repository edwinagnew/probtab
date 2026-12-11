import React, { createContext, useContext, useState } from "react";

import Form from "react-bootstrap/Form";
import { InlineTex } from "react-tex";

import { classNames, texName } from "../classes";
import { problemRegions, subclassesWithProblems } from "../problems";
import { clickPoint } from "./details";
import { ZoomableDiagram } from "./zoomableDiagram";

const texClass = (name) => "$$" + texName(name) + "$$";

// within a tangle's region: what in it is also in the tangle's other regions, {[problem or class name]: [class names]}
const AlsoIn = createContext({});

// props greying out something also drawn in another of a tangle's regions, with where in a tooltip
const useAlsoIn = (name) => {
  const also = useContext(AlsoIn)[name];
  return also ? { className: " elsewhere", title: "also in " + also.join(", ") } : { className: "", title: undefined };
};

const ProblemList = ({ problems, open }) =>
  problems.length > 0 && (
    <div className="zoom-problems">
      {problems.map((problem) => <ProblemChip key={problem.name} problem={problem} open={open} />)}
    </div>
  );

const ProblemChip = ({ problem, open }) => {
  const also = useAlsoIn(problem.name);
  return (
    <button className={"problem-chip" + also.className} title={also.title ?? problem.shortDescription}
      onClick={(event) => open("problem", problem.name, clickPoint(event))}>
      {problem.name}
    </button>
  );
};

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

// the names of the classes a region stands for, each opening its class's popup
const RegionName = ({ names, open }) => {
  const also = useAlsoIn(names[0]);
  return (
    <div className={"zoom-region-name" + also.className} title={also.title}>
      {names.map((name, i) => (
        <React.Fragment key={name}>
          {i > 0 && <InlineTex texContent="$$=$$" />}
          <button className="zoom-class-name" aria-label={name} onClick={(event) => open("class", name, clickPoint(event))}>
            <InlineTex texContent={texClass(name)} />
          </button>
        </React.Fragment>
      ))}
    </div>
  );
};

// what's drawn in part of the diagram: its problems, then the smaller classes inside it
const Area = ({ area, open }) => (
  <>
    <ProblemList problems={area.others} open={open} />
    <MoreProblems problems={area.more} open={open} />
    {area.parts.length > 0 && (
      <div className="zoom-subregions">
        {area.parts.map((part) => <Part key={partKey(part)} part={part} open={open} />)}
      </div>
    )}
  </>
);

const partKey = (part) => (part.kind === "region" ? part.names : (part.sides ?? part.parts).map(partKey)).join("=");

// a class's name, complete problems along the top (as a cap), and the rest of what's in it
const RegionContents = ({ region, open }) => (
  <>
    <RegionName names={region.names} open={open} />
    {region.complete.length > 0 && (
      <div className="zoom-complete">
        <ProblemList problems={region.complete} open={open} />
        <div className="zoom-caption">complete</div>
      </div>
    )}
    <Area area={region} open={open} />
  </>
);

const Region = ({ region, open }) => (
  <div className="zoom-region">
    <RegionContents region={region} open={open} />
  </div>
);

// two overlapping boxes, in three columns: the first class only, both, the second class only
const Overlap = ({ overlap, open }) => (
  <div className="zoom-overlap">
    <div className="zoom-overlap-box first" />
    <div className="zoom-overlap-box second" />
    <div className="zoom-overlap-side first"><RegionContents region={overlap.sides[0]} open={open} /></div>
    <div className="zoom-overlap-both"><Area area={overlap.both} open={open} /></div>
    <div className="zoom-overlap-side second"><RegionContents region={overlap.sides[1]} open={open} /></div>
  </div>
);

// regions that overlap more than boxes can show, drawn apart, each greying what's also in the others
const Tangle = ({ tangle, open }) => {
  const outer = useContext(AlsoIn);
  return (
    <div className="zoom-tangle">
      {tangle.parts.map((part) => (
        <AlsoIn.Provider key={partKey(part)} value={{ ...outer, ...part.alsoIn }}>
          <Part part={part} open={open} />
        </AlsoIn.Provider>
      ))}
    </div>
  );
};

const Part = ({ part, open }) => {
  if (part.kind === "overlap") return <Overlap overlap={part} open={open} />;
  if (part.kind === "tangle") return <Tangle tangle={part} open={open} />;
  return <Region region={part} open={open} />;
};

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
  const region = problemRegions(name, inclusions, subclasses.filter((other) => shown.includes(other)));
  const isEmpty = region.complete.length + region.others.length + region.more.length + region.parts.length === 0;

  return (
    <>
      <SubclassToggles name={name} subclasses={subclasses} shown={shown} setShown={setShown} />
      {isEmpty ? (
        <div className="zoom-empty">No problems recorded for <InlineTex texContent={texClass(name)} /> yet.</div>
      ) : (
        <ZoomableDiagram>
          <div className="zoom-diagram"><Region region={region} open={open} /></div>
        </ZoomableDiagram>
      )}
    </>
  );
};
