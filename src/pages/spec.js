import React, { useMemo, useState } from "react";

import 'bootstrap/dist/css/bootstrap.min.css';
import 'katex/dist/katex.min.css';

import '../styles/speculate_styles.css';

import Button from "react-bootstrap/Button";
import ButtonGroup from "react-bootstrap/ButtonGroup";
import Form from "react-bootstrap/Form";
import { InlineTex } from "react-tex";

import credenceData from "../../knowledge/credences.json";
import { atomsOf, assess, boundsOn, estimateBounds, presetConstraints, propositionOf, propositionId, sameProposition, shownPropositions, classSetKey } from "../credences";
import { landscapeWithId } from "../landscapes";
import { useUrlParam, credencesParam, classesParam, listParam, flagParam } from "../urlState";
import { useWorlds } from "../useWorlds";

import { CredenceTable } from "../components/credenceTable";
import { RichText } from "../components/details";
import { NavComp } from "../components/mainNav";
import { ClassChips, StatementForm } from "../components/worldControls";

const NOTE_URL = "https://github.com/edwinagnew/probtab/blob/cleanup/docs/speculate.md";
const MIN_CLASSES = 2;

const { defaultClasses, maxClasses, propositions: curated } = credenceData;
const landscape = landscapeWithId("boolean");
const allClasses = landscape.classNames;
const texOf = ({ classes: [a, b], relation }) => landscape.texTerms(a, b, relation);
const texList = (classes) => classes.map((name) => "$$" + landscape.texName(name) + "$$").join(", ");

const isPropositionId = (id) => propositionOf(id, allClasses) !== null;
const urlParams = {
  classes: classesParam(allClasses),
  statements: listParam(isPropositionId),
  credences: credencesParam(isPropositionId),
};

// what each preset says about `propositions`, leaving out what it says about any not shown
const presetsFor = (propositions) =>
  credenceData.views.map((view) => ({ ...view, constraints: presetConstraints(view, propositions).filter(({ proposition }) => proposition >= 0) }));

// your credences ({[id]: {lower, upper}}) on `propositions` as constraints
const constraintsOf = (yours, propositions) =>
  propositions.flatMap(({ id }, index) => (yours[id] ? [{ proposition: index, ...yours[id] }] : []));

// a preset's constraints as your credences, one per proposition
const credencesFrom = ({ constraints }, propositions) =>
  Object.fromEntries(propositions.flatMap(({ id }, index) => {
    const bounds = boundsOn(constraints, index);
    return bounds ? [[id, bounds]] : [];
  }));

// a view with what its constraints say about `propositions` (see assess in credences.js)
const assessed = (view, atoms, propositions, withMaxEntropy) => ({ ...view, assessment: assess(atoms, view.constraints, propositions.length, withMaxEntropy) });

// the entries of `object` whose keys `keep` accepts
const filterKeys = (object, keep) => Object.fromEntries(Object.entries(object).filter(([key]) => keep(key)));

const SpeculatePage = () => {
  const [classes, setClasses] = useState(defaultClasses);
  const [added, setAdded] = useState([]); // ids of the statements added to the curated ones
  const [yours, setYours] = useState({});
  const [withMaxEntropy, setWithMaxEntropy] = useState(false);
  useUrlParam("classes", classSetKey(classes) === classSetKey(defaultClasses) ? null : classes, setClasses, urlParams.classes);
  useUrlParam("statements", added.length > 0 ? added : null, setAdded, urlParams.statements);
  useUrlParam("credences", Object.keys(yours).length > 0 ? yours : null, setYours, urlParams.credences);
  useUrlParam("maxent", withMaxEntropy || null, setWithMaxEntropy, flagParam);

  const worlds = useWorlds(classes);
  const propositions = useMemo(() => shownPropositions(curated, classes, added), [classes, added]);
  const presets = useMemo(() => presetsFor(propositions), [propositions]);
  const atoms = useMemo(() => worlds && atomsOf(worlds, propositions), [worlds, propositions]);

  // the presets don't change as you move your sliders, so they're assessed apart from yours
  const presetViews = useMemo(() => atoms && presets.map((view) => assessed(view, atoms, propositions, withMaxEntropy)), [atoms, presets, propositions, withMaxEntropy]);
  const yourView = useMemo(
    () => atoms && assessed({ id: "you", name: "You", constraints: constraintsOf(yours, propositions) }, atoms, propositions, withMaxEntropy),
    [atoms, propositions, yours, withMaxEntropy],
  );
  const views = atoms && [...presetViews, yourView];

  const setYourCredence = (id, credence) =>
    setYours(({ [id]: _, ...others }) => (credence ? { ...others, [id]: credence } : others));

  // without a class, the statements about it go, and your credences in them
  const removeClass = (name) => {
    const remaining = classes.filter((other) => other !== name);
    const isStillShown = (id) => propositionOf(id, remaining) !== null;
    setClasses(remaining);
    setAdded(added.filter(isStillShown));
    setYours(filterKeys(yours, isStillShown));
  };
  const addStatement = (proposition) => setAdded([...added, propositionId(proposition)]);
  const removeStatement = (id) => {
    setAdded(added.filter((other) => other !== id));
    setYourCredence(id, null);
  };

  return (
    <main>
      <NavComp />
      <div className="speculate">
        <div className="speculate-column">
          <h1>Speculate</h1>
          <p>
            How sure are you that <InlineTex texContent={"$$" + landscape.texTerms("P", "NP", "≠") + "$$"} />? Whether it holds is a
            mathematical fact, so classical probability gives it 0 or 1.
            Here a credence is instead a probability over <em>worlds</em>: the ways the classes{" "}
            <InlineTex texContent={texList(classes)} /> could relate to each other that nothing proved so far rules out.
            {worlds && ` There are ${worlds.length.toLocaleString()} of them.`}
          </p>
          <p>
            Set your credences in some of the statements below, each as a value or a range. Every other statement then gets the range of
            probabilities coherent with them: for instance <InlineTex texContent={"$$" + landscape.texTerms("P", "NP", "=") + "$$"} /> implies{" "}
            <InlineTex texContent={"$$" + landscape.texTerms("NP", "coNP", "=") + "$$"} />, so the second must be at least as probable. Compare with what theorists answered in a poll and what prediction markets imply.{" "}
            <a href={NOTE_URL}>How it works</a>.
          </p>

          <div className="speculate-controls">
            <span>Worlds of</span>
            <ClassChips
              classes={classes}
              allClasses={allClasses}
              min={MIN_CLASSES}
              max={maxClasses}
              texName={landscape.texName}
              onAdd={(name) => setClasses([...classes, name])}
              onRemove={removeClass}
            />
          </div>
          <div className="speculate-controls">
            <span>Start from</span>
            <ButtonGroup size="sm">
              <Button variant="outline-secondary" onClick={() => setYours({})}>Blank</Button>
              {presets.map((preset) => (
                <Button key={preset.id} variant="outline-secondary" onClick={() => setYours(credencesFrom(preset, propositions))}>{preset.name}</Button>
              ))}
            </ButtonGroup>
            <Form.Check
              type="switch"
              id="max-entropy"
              label="Max-entropy point estimates"
              checked={withMaxEntropy}
              onChange={(event) => setWithMaxEntropy(event.target.checked)}
            />
          </div>
          {withMaxEntropy && (
            <p className="speculate-caveat">
              Max entropy picks the coherent distribution that's as uniform as possible over the worlds: one coherent
              completion, not a belief. It depends on how the possibilities are carved up: with other classes there
              are other worlds, and other numbers. The ranges don't.
            </p>
          )}
        </div>

        <div className="speculate-table">
          {views ? (
            <CredenceTable propositions={propositions} texOf={texOf} views={views} yours={yours} setYours={setYourCredence} onRemove={removeStatement} />
          ) : (
            <p className="speculate-loading">Working out the worlds of {classes.length} classes…</p>
          )}
        </div>
        <div className="speculate-column">
          <StatementForm classes={classes} isShown={(proposition) => propositions.some((other) => sameProposition(other, proposition))} onAdd={addStatement} />
        </div>

        <div className="speculate-column">
          <h2>Where the presets come from</h2>
          {credenceData.views.map((preset) => <PresetSources key={preset.id} preset={preset} />)}
        </div>
      </div>
    </main>
  );
};

// a preset's description, and each of its estimates with its source
const PresetSources = ({ preset }) => (
  <section className="preset-sources">
    <h3>{preset.name}</h3>
    <div className="preset-description"><RichText text={preset.description} /></div>
    <ul>
      {preset.estimates.map((estimate, i) => (
        <li key={i}>
          <InlineTex texContent={"$$" + texOf(propositionOf(estimate.proposition, allClasses)) + "$$"} />:{" "}
          <RichText text={estimateText(estimate)} /> <a href={estimate.source.url}>{estimate.source.text}</a>
        </li>
      ))}
    </ul>
  </section>
);

const percent = (p) => Math.round(p * 1000) / 10 + "%";

// what an estimate says, and the bounds it gives
function estimateText(estimate) {
  const [lower, upper] = estimateBounds(estimate);
  const bounds = lower === upper ? percent(lower) : `between ${percent(lower)} and ${percent(upper)}`;
  const { poll, market } = estimate;
  if (poll) return `“${poll.question}” ${poll.agree} of ${poll.respondents} agreed, so ${bounds}.`;
  const cents = (price) => Math.round(price * 1000) / 10 + "¢";
  return `proved by ${market.by} ${cents(market.provedTrue)}, disproved by then ${cents(market.provedFalse)}, so ${bounds}.`;
}

export default SpeculatePage;

export const Head = () => <title>Speculate | The Problematic Table</title>;
