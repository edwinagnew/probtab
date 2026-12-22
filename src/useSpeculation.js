// Inspect's credences, kept in the URL while they apply: your credences, the view the graph is drawn in,
// and whether max-entropy estimates are listed. With them, everything that follows on the classes ticked,
// as long as there are at most maxClasses of them.

import { useMemo, useState } from "react";

import credenceData from "../knowledge/credences.json";
import { atomsOf, propositionId, propositionOf, shownPropositions } from "./credences";
import { graphEdges } from "./graphEdges";
import { useLandscape } from "./landscapes";
import { MINE, credencesFrom, edgeStyles, mineView, presetView, startingCredence, withCollapses } from "./speculate";
import { useUrlParam, choiceParam, credencesParam, flagParam } from "./urlState";
import { useWorlds } from "./useWorlds";

const { maxClasses, propositions: curated, views: presets } = credenceData;

export { maxClasses };

// whether credences are of `landscape`'s classes: the Boolean ones, which credences.json is about
export const hasCredences = (landscape) => landscape.id === "boolean";

const VIEW_IDS = [...presets.map(({ id }) => id), MINE];
const viewParam = choiceParam(VIEW_IDS);

const NO_STYLES = {};

// `classes`: the classes ticked. While `isApplied` is false, the credences are kept but nothing is worked out,
// and they're left out of the URL.
// Returns:
//   tooMany: how many classes there are past maxClasses (0 if none), while nothing is worked out
//   propositions: the statements the views may list, then the collapse of each edge drawn (speculate.js)
//   views: each preset's and yours (assessed), or null while the worlds are worked out
//   view, setView: the id of the view the graph is drawn in; shown: that view (or null)
//   edgeStyles: the edges' colours in it, for ClassGraphComp
//   credences, setCredence(proposition, credence | null), startFrom(view | null): yours
//   addStatement({classes, relation}): sets your credence in it to start with, once the worlds are worked out
//   withMaxEntropy, setWithMaxEntropy
export function useSpeculation(classes, isApplied) {
  const { classNames, known, separations } = useLandscape();
  const [credences, setCredences] = useState({});
  const [view, setView] = useState(VIEW_IDS[0]);
  const [withMaxEntropy, setWithMaxEntropy] = useState(false);

  const param = useMemo(() => credencesParam((id) => propositionOf(id, classNames) !== null), [classNames]);
  useUrlParam("view", isApplied && view !== VIEW_IDS[0] ? view : null, setView, viewParam);
  useUrlParam("credences", isApplied && Object.keys(credences).length > 0 ? credences : null, setCredences, param);
  useUrlParam("maxent", (isApplied && withMaxEntropy) || null, setWithMaxEntropy, flagParam);

  const tooMany = Math.max(0, classes.length - maxClasses);
  const worlds = useWorlds(isApplied && !tooMany ? classes : null);
  // your credences in statements about classes not ticked are kept for when they are again
  const statements = useMemo(() => shownPropositions(curated, classes, Object.keys(credences)), [classes, credences]);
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

  const setCredence = ({ id }, credence) => setCredences(({ [id]: _, ...others }) => (credence ? { ...others, [id]: credence } : others));

  return {
    tooMany,
    propositions,
    views,
    view,
    setView,
    shown,
    edgeStyles: styles,
    credences,
    setCredence,
    startFrom: (preset) => setCredences(preset ? credencesFrom(preset, propositions) : {}),
    addStatement: (statement) => {
      const proposition = { ...statement, id: propositionId(statement) };
      setCredence(proposition, startingCredence(credences, propositions, worlds, proposition));
    },
    withMaxEntropy,
    setWithMaxEntropy,
  };
}
