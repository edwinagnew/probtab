import React, { useLayoutEffect, useMemo, useRef, useState } from "react";

import Form from "react-bootstrap/Form";
import { InlineTex } from "react-tex";

import { layoutZoom } from "../eulerLayout";
import { useLandscape } from "../landscapes";
import { problemZones, subclassesWithProblems } from "../problems";
import { clickPoint } from "./details";
import { ZoomableDiagram } from "./zoomableDiagram";

// a class's name, in TeX
const ClassTex = ({ name }) => <InlineTex texContent={useLandscape().texClass(name)} />;

const ProblemChip = ({ problem, open }) => (
  <button className="problem-chip" title={problem.shortDescription} onClick={(event) => open("problem", problem.name, clickPoint(event))}>
    {problem.name}
  </button>
);

const MoreButton = ({ count, title, onClick }) => (
  <button className="zoom-more" title={title} onClick={onClick}>+{count} more</button>
);

const MORE_TITLE = "Problems known to be in smaller classes that aren't shown";

// the names of the classes a shape stands for, each opening its class's popup
const ClassNames = ({ names, open }) => (
  <div className="zoom-region-name">
    {names.map((name, i) => (
      <React.Fragment key={name}>
        {i > 0 && <InlineTex texContent="$$=$$" />}
        <button className="zoom-class-name" aria-label={name} onClick={(event) => open("class", name, clickPoint(event))}>
          <ClassTex name={name} />
        </button>
      </React.Fragment>
    ))}
  </div>
);

// the non-empty sublists of a list
const sublists = (items) => items.reduce((lists, item) => [...lists, ...lists.map((list) => [...list, item])], [[]]).slice(1);

// What the layout needs measured, each [key, element], whichever subclasses are shown: every problem, every name
// a class's shape could have (PP, PostBQP or PP = PostBQP), and every "+N more". `diagram` is the
// zoomed-in class's with all its subclasses shown, and `problems` all the landscape's.
const measured = (diagram, problems) => [
  ...problems.map((problem) => ["problem " + problem.name, <ProblemChip problem={problem} open={() => {}} />]),
  ...[diagram.outer, ...diagram.shapes].flatMap((shape) => sublists(shape.names)).map((names) => ["names " + names.join("="), <ClassNames names={names} open={() => {}} />]),
  ...problems.map((_, i) => ["more " + (i + 1), <MoreButton count={i + 1} />]),
];

// how many problems a diagram holds
const problemCount = ({ outer, shapes, zones }) =>
  [outer, ...shapes].reduce((sum, shape) => sum + shape.complete.length, 0) + zones.reduce((sum, zone) => sum + zone.problems.length + zone.more.length, 0);

// The size of each of `elements` ([key, element]) as drawn, measured out of sight, as eulerLayout() takes them:
// [sizes, the elements to render to measure them]. `sizes` is null until they're measured, and they're measured
// again once fonts (KaTeX's) have loaded.
function useSizes(elements) {
  const ref = useRef(null);
  const [measures, setMeasures] = useState(null);
  const keys = elements.map(([key]) => key).join("\n");
  useLayoutEffect(() => {
    let isCurrent = true;
    const measure = () => {
      if (!isCurrent) return;
      const boxes = [...ref.current.children].map((element) => [element.dataset.key, { width: element.offsetWidth + 1, height: element.offsetHeight }]);
      const next = Object.fromEntries(boxes);
      setMeasures((previous) => (JSON.stringify(previous) === JSON.stringify(next) ? previous : next)); // unchanged: no new layout
    };
    measure();
    document.fonts.ready.then(measure);
    return () => {
      isCurrent = false;
    };
  }, [keys]);
  const sizes = useMemo(
    () =>
      measures && {
        problem: (problem) => measures["problem " + problem.name],
        names: (names) => measures["names " + names.join("=")],
        more: (count) => measures["more " + count],
      },
    [measures]
  );
  const measuring = (
    <div className="zoom-measure" ref={ref} aria-hidden="true">
      {elements.map(([key, element]) => <div key={key} data-key={key}>{element}</div>)}
    </div>
  );
  return [sizes, measuring];
}

// an item placed in the diagram, centred on (x, y)
const at = ({ x, y }) => ({ left: x, top: y });

// a class's complete problems, wrapped into rows
const CompleteBlock = ({ item, open }) => (
  <div className="zoom-complete" style={{ left: item.x - item.width / 2, top: item.y - item.height / 2, width: item.width, height: item.height }}>
    {item.chips.map((chip) => (
      <div key={chip.problem.name} className="zoom-item" style={at(chip)}><ProblemChip problem={chip.problem} open={open} /></div>
    ))}
  </div>
);

const PlacedItem = ({ item, open, reveal }) => {
  if (item.kind === "complete") return <CompleteBlock item={item} open={open} />;
  return (
    <div className="zoom-item" style={at(item)}>
      {item.kind === "name" && <ClassNames names={item.names} open={open} />}
      {item.kind === "problem" && <ProblemChip problem={item.problem} open={open} />}
      {item.kind === "more" && <MoreButton count={item.problems.length} title={MORE_TITLE} onClick={() => reveal(item.problems)} />}
    </div>
  );
};

const itemKey = (item) => item.kind + " " + (item.problem?.name ?? item.names?.join("=") ?? item.shape ?? item.group);

// the names of the classes the k-th ellipse stands for
const shapeNames = ({ shapes, outer }, k) => (shapes[k] ?? outer).names;

// the shapes and the classes' names and problems placed by eulerLayout()
// says what the complete problems' colour means, under the diagram
const CompleteLegend = () => (
  <div className="zoom-caption">
    <span className="zoom-legend-complete">Problem</span>: complete for the innermost class around it
  </div>
);

const EulerDiagram = ({ layout, open, reveal }) => (
  <div className="zoom-diagram" style={{ width: layout.width, height: layout.height }}>
    <svg className="zoom-shapes" width={layout.width} height={layout.height}>
      {layout.ellipses.map(({ cx, cy, rx, ry }, k) => <ellipse key={k} cx={cx} cy={cy} rx={rx} ry={ry} aria-label={shapeNames(layout.diagram, k).join(" = ")} />)}
    </svg>
    {layout.placed.map((item) => <PlacedItem key={itemKey(item)} item={item} open={open} reveal={reveal} />)}
  </div>
);

// the innermost of the shapes (indices) a zone is, by name
const innermost = (shapes, zone) =>
  zone.filter((k) => !zone.some((j) => shapes[j].within.includes(k))).map((k) => shapes[k].names[0]);

// problems whose zone had no room in the diagram, behind a "+N more" saying where they belong
const Unplaced = ({ diagram, unplaced, open }) => {
  const [expanded, setExpanded] = useState(false);
  const classes = innermost(diagram.shapes, unplaced.shapes);
  const where = classes.length > 0 ? "In " + classes.join(" and ") : "In none of the classes shown";
  return expanded ? (
    <div className="zoom-unplaced">
      <span className="zoom-caption">{where}:</span>
      {unplaced.problems.map((problem) => <ProblemChip key={problem.name} problem={problem} open={open} />)}
    </div>
  ) : (
    <MoreButton count={unplaced.problems.length} title={where + ", but there's no room to draw them there"} onClick={() => setExpanded(true)} />
  );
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
            <ClassTex name={name} />
          </button>
        );
      })}
    </div>
  );

// the problems known to be in a class, as an Euler diagram, starting with the smaller classes that are on the graph
export const ClassZoomComp = ({ name, inclusions, ticked, open }) => {
  const landscape = useLandscape();
  const { problems } = landscape;
  const subclasses = subclassesWithProblems(name, landscape, inclusions);
  const [shown, setShown] = useState(() => subclasses.filter((other) => ticked.includes(other)));
  const [revealed, setRevealed] = useState([]); // problems whose "+N more" has been clicked
  const drawn = useMemo(() => subclassesWithProblems(name, landscape, inclusions).filter((other) => shown.includes(other)), [name, landscape, inclusions, shown]);
  const everything = problemZones(name, problems, inclusions, subclasses);
  const [sizes, measuring] = useSizes(measured(everything, problems));
  const layout = useMemo(() => {
    const isRevealed = (zone) => zone.more.every((problem) => revealed.includes(problem));
    return sizes && layoutZoom((classes) => problemZones(name, problems, inclusions, classes), drawn, sizes, isRevealed);
  }, [name, problems, inclusions, drawn, sizes, revealed]);

  return (
    <>
      <SubclassToggles name={name} subclasses={subclasses} shown={shown} setShown={setShown} />
      {problemCount(everything) === 0 ? (
        <div className="zoom-empty">No problems recorded for <ClassTex name={name} /> yet.</div>
      ) : (
        layout && (
          <ZoomableDiagram>
            <EulerDiagram layout={layout} open={open} reveal={(more) => setRevealed([...revealed, ...more])} />
            {layout.placed.some((item) => item.kind === "complete") && <CompleteLegend />}
            {layout.unplaced.map((unplaced) => (
              <Unplaced key={unplaced.problems.map((problem) => problem.name).join()} diagram={layout.diagram} unplaced={unplaced} open={open} />
            ))}
            {layout.undrawn.length > 0 && (
              <div className="zoom-caption">
                Not drawn, as there's no room for them alongside the rest:{" "}
                {layout.undrawn.map((other, i) => (
                  <React.Fragment key={other}>
                    {i > 0 && ", "}
                    <ClassTex name={other} />
                  </React.Fragment>
                ))}
              </div>
            )}
          </ZoomableDiagram>
        )
      )}
      {measuring}
    </>
  );
};
