// Inspect's credences, kept in the URL while they apply: your credences, the view the graph is drawn in,
// and whether max-entropy estimates are listed. With them, everything that follows on the classes ticked,
// as long as there are at most maxClasses of them. They're the landscape's (landscape.credences), and none in a landscape without.

import { useMemo, useState } from "react";

import { asProposition, atomsOf, propositionOf, shownPropositions } from "./credences";
import { useLandscape } from "./landscapes";
import { credencesFrom, edgeStyle, mineView, presetView, startingCredence, viewChoices, withCollapses } from "./speculate";
import { useUrlParam, choiceParam, credencesParam, flagParam } from "./urlState";
import { useWorlds } from "./useWorlds";

// a landscape's credences when it has none: no statements, and only yours to view
const NO_CREDENCES = { maxClasses: 0, propositions: [], views: [] };

// `classes`: the classes ticked; `edges`: the main graph's (useGraphEdges). While `isApplied` is false, the credences are kept but nothing is worked out,
// and they're left out of the URL.
// Returns:
//   maxClasses: the most classes credences are worked out for
//   tooMany: how many classes there are past maxClasses (0 if none), while nothing is worked out
//   propositions: the statements the views may list, then the collapse of each edge drawn (speculate.js)
//   views: each preset's and yours (assessed), or null while the worlds are worked out
//   viewChoices: the views to choose from (speculate.js)
//   view, setView: the id of the view the graph is drawn in; shown: that view (or null)
//   edgeStyle: the edges' colours in it, for ClassGraphComp (null while there's no view shown)
//   credences, setCredence(proposition, credence | null), startFrom(view | null): yours
//   addStatement({classes, relation}): sets your credence in it to start with, once the worlds are worked out
//   withMaxEntropy, setWithMaxEntropy
export function useSpeculation(classes, edges, isApplied) {
  const { classNames, credences: knowledge } = useLandscape();
  const { maxClasses, propositions: curated, views: presets } = knowledge ?? NO_CREDENCES;
  const choices = useMemo(() => viewChoices(presets), [presets]);
  const viewParam = useMemo(() => choiceParam(choices.map(({ id }) => id)), [choices]);
  const [credences, setCredences] = useState({});
  const [view, setView] = useState(choices[0].id);
  const [withMaxEntropy, setWithMaxEntropy] = useState(false);

  const param = useMemo(() => credencesParam((id) => propositionOf(id, classNames) !== null), [classNames]);
  useUrlParam("view", isApplied && view !== choices[0].id ? view : null, setView, viewParam);
  useUrlParam("credences", isApplied && Object.keys(credences).length > 0 ? credences : null, setCredences, param);
  useUrlParam("maxent", (isApplied && withMaxEntropy) || null, setWithMaxEntropy, flagParam);

  const tooMany = Math.max(0, classes.length - maxClasses);
  const worlds = useWorlds(isApplied && !tooMany ? classes : null);
  // your credences in statements about classes not ticked are kept for when they are again
  const statements = useMemo(() => shownPropositions(curated, classes, Object.keys(credences)), [curated, classes, credences]);
  const propositions = useMemo(() => withCollapses(statements, edges), [statements, edges]);
  const atoms = useMemo(() => worlds && atomsOf(worlds, propositions), [worlds, propositions]);
  // the presets don't change as you move your sliders, so they're assessed apart from yours
  const presetViews = useMemo(() => atoms && presets.map((preset) => presetView(preset, propositions, atoms)), [presets, atoms, propositions]);
  const yours = useMemo(() => atoms && mineView(credences, propositions, atoms), [atoms, propositions, credences]);
  const views = atoms && [...presetViews, yours];
  const shown = views?.find(({ id }) => id === view) ?? null;
  const style = useMemo(() => shown && edgeStyle(propositions, shown), [propositions, shown]);

  const setCredence = ({ id }, credence) => setCredences(({ [id]: _, ...others }) => (credence ? { ...others, [id]: credence } : others));

  return {
    maxClasses,
    tooMany,
    propositions,
    views,
    viewChoices: choices,
    view,
    setView,
    shown,
    edgeStyle: style,
    credences,
    setCredence,
    startFrom: (preset) => setCredences(preset ? credencesFrom(preset, propositions) : {}),
    addStatement: (statement) => {
      const proposition = asProposition(statement);
      setCredence(proposition, startingCredence(credences, propositions, worlds, proposition));
    },
    withMaxEntropy,
    setWithMaxEntropy,
  };
}
