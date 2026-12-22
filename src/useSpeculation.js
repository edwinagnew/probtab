// The Speculate page's state, kept in the URL: the classes the worlds are of (at most maxClasses), the
// statements added to the curated ones, your credences, the view the graph is drawn in, and whether
// max-entropy estimates are listed. With it, everything the page shows that follows from them.

import { useMemo, useState } from "react";

import credenceData from "../knowledge/credences.json";
import { atomsOf, classSetKey, propositionId, propositionOf, shownPropositions } from "./credences";
import { graphEdges } from "./graphEdges";
import { useLandscape } from "./landscapes";
import { MINE, credencesFrom, edgeStyles, mineView, presetView, withCollapses } from "./speculate";
import { useUrlParam, choiceParam, classesParam, credencesParam, flagParam, listParam } from "./urlState";
import { useWorlds } from "./useWorlds";

const { defaultClasses, maxClasses, propositions: curated, views: presets } = credenceData;

export { maxClasses };

const VIEW_IDS = [...presets.map(({ id }) => id), MINE];
const viewParam = choiceParam(VIEW_IDS);

// the entries of `object` whose keys `keep` accepts
const filterKeys = (object, keep) => Object.fromEntries(Object.entries(object).filter(([key]) => keep(key)));

const NO_STYLES = {};

// Returns:
//   classes, setClasses(classes), tick(classes, checked): the classes, as CheckFormComp ticks them
//   statements: the propositions listed; propositions: them, then the collapse of each edge drawn (speculate.js)
//   views: each preset's and yours (assessed), or null while the worlds are worked out
//   view, setView: the id of the view the graph is drawn in; shown: that view (or null)
//   edgeStyles: the edges' widths in it, for ClassGraphComp
//   credences, setCredence(proposition, credence | null), startFrom(view | null): yours
//   addStatement(proposition), removeStatement(id)
//   withMaxEntropy, setWithMaxEntropy
export function useSpeculation() {
  const { classNames, known, separations } = useLandscape();
  const [classes, setClassesOnly] = useState(defaultClasses);
  const [added, setAdded] = useState([]); // ids of the statements added to the curated ones
  const [credences, setCredences] = useState({});
  const [view, setView] = useState(VIEW_IDS[0]);
  const [withMaxEntropy, setWithMaxEntropy] = useState(false);

  const params = useMemo(() => {
    const isPropositionId = (id) => propositionOf(id, classNames) !== null;
    return { classes: classesParam(classNames), statements: listParam(isPropositionId), credences: credencesParam(isPropositionId) };
  }, [classNames]);
  useUrlParam("classes", classSetKey(classes) === classSetKey(defaultClasses) ? null : classes, setClassesOnly, params.classes);
  useUrlParam("view", view === VIEW_IDS[0] ? null : view, setView, viewParam);
  useUrlParam("statements", added.length > 0 ? added : null, setAdded, params.statements);
  useUrlParam("credences", Object.keys(credences).length > 0 ? credences : null, setCredences, params.credences);
  useUrlParam("maxent", withMaxEntropy || null, setWithMaxEntropy, flagParam);

  // without a class, the statements about it go, and your credences in them
  const setClasses = (next) => {
    if (next.length > maxClasses) return;
    const isStillShown = (id) => propositionOf(id, next) !== null;
    setClassesOnly(next);
    setAdded((ids) => ids.filter(isStillShown));
    setCredences((all) => filterKeys(all, isStillShown));
  };
  const tick = (names, checked) => setClasses(checked ? [...new Set([...classes, ...names])] : classes.filter((name) => !names.includes(name)));

  const worlds = useWorlds(classes);
  const statements = useMemo(() => shownPropositions(curated, classes, added), [classes, added]);
  const edges = useMemo(
    () => graphEdges(classNames, classNames.filter((name) => classes.includes(name)), known, separations),
    [classNames, classes, known, separations],
  );
  const propositions = useMemo(() => withCollapses(statements, edges), [statements, edges]);
  const atoms = useMemo(() => worlds && atomsOf(worlds, propositions), [worlds, propositions]);
  // the presets don't change as you move your sliders, so they're assessed apart from yours
  const presetViews = useMemo(() => atoms && presets.map((preset) => presetView(preset, propositions, atoms)), [atoms, propositions]);
  const yours = useMemo(() => atoms && mineView(credences, propositions, atoms), [atoms, propositions, credences]);
  const views = atoms && [...presetViews, yours];
  const shown = views?.find(({ id }) => id === view) ?? null;
  const styles = useMemo(() => (shown ? edgeStyles(edges, propositions, shown) : NO_STYLES), [edges, propositions, shown]);

  // a credence in a proposition that isn't listed (an edge's collapse) lists it
  const setCredence = (proposition, credence) => {
    const { id } = proposition;
    setCredences(({ [id]: _, ...others }) => (credence ? { ...others, [id]: credence } : others));
    if (credence && !statements.includes(proposition)) setAdded((ids) => [...ids, id]);
  };

  return {
    classes,
    setClasses,
    tick,
    statements,
    propositions,
    views,
    view,
    setView,
    shown,
    edgeStyles: styles,
    credences,
    setCredence,
    startFrom: (preset) => setCredences(preset ? credencesFrom(preset, propositions) : {}),
    addStatement: (proposition) => setAdded((ids) => [...ids, propositionId(proposition)]),
    removeStatement: (id) => {
      setAdded((ids) => ids.filter((other) => other !== id));
      setCredences(({ [id]: _, ...others }) => others);
    },
    withMaxEntropy,
    setWithMaxEntropy,
  };
}
