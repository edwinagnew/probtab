import React, { useEffect, useMemo, useState } from "react";

import 'bootstrap/dist/css/bootstrap.min.css';
import 'katex/dist/katex.min.css';

import '../styles/speculate_styles.css';

import Button from "react-bootstrap/Button";
import ButtonGroup from "react-bootstrap/ButtonGroup";
import Form from "react-bootstrap/Form";
import { InlineTex } from "react-tex";

import booleanData from "../../knowledge/comp_classes.json";
import credenceData from "../../knowledge/credences.json";
import { worldsOver, atomsOf, assess, boundsOn, estimateBounds, presetConstraints } from "../credences";
import { landscapeWithId } from "../landscapes";
import { useUrlParam, credencesParam, flagParam } from "../urlState";

import { CredenceTable } from "../components/credenceTable";
import { RichText } from "../components/details";
import { NavComp } from "../components/mainNav";

const NOTE_URL = "https://github.com/edwinagnew/probtab/blob/cleanup/docs/speculate.md";

const { worldClasses, propositions } = credenceData;
const landscape = landscapeWithId("boolean");
const texOf = ({ classes: [a, b], relation }) => landscape.texTerms(a, b, relation);
const classList = worldClasses.map((name) => "$$" + landscape.texName(name) + "$$").join(", ");

const presets = credenceData.views.map((view) => ({ ...view, constraints: presetConstraints(view, propositions) }));
const credencesUrlParam = credencesParam(propositions.map(({ id }) => id));

// your credences ({[id]: {lower, upper}}) as constraints
const constraintsOf = (yours) =>
  Object.entries(yours).map(([id, bounds]) => ({ proposition: propositions.findIndex((proposition) => proposition.id === id), ...bounds }));

// a preset's constraints as your credences, one per proposition
const credencesFrom = ({ constraints }) =>
  Object.fromEntries(propositions.flatMap(({ id }, index) => {
    const bounds = boundsOn(constraints, index);
    return bounds ? [[id, bounds]] : [];
  }));

// a view with what its constraints say (see assess in credences.js)
const assessed = (view, atoms, withMaxEntropy) => ({ ...view, assessment: assess(atoms, view.constraints, propositions.length, withMaxEntropy) });

// The worlds' atoms, worked out once the page has loaded (it takes a moment, and needn't hold up
// the first paint), and how many worlds there are.
function useAtoms() {
  const [result, setResult] = useState(null);
  useEffect(() => {
    const timer = setTimeout(() => {
      const worlds = worldsOver(booleanData.relations, worldClasses);
      setResult({ atoms: atomsOf(worlds, propositions), worldCount: worlds.length });
    });
    return () => clearTimeout(timer);
  }, []);
  return result;
}

const SpeculatePage = () => {
  const [yours, setYours] = useState({});
  const [withMaxEntropy, setWithMaxEntropy] = useState(false);
  useUrlParam("credences", Object.keys(yours).length > 0 ? yours : null, setYours, credencesUrlParam);
  useUrlParam("maxent", withMaxEntropy || null, setWithMaxEntropy, flagParam);
  const result = useAtoms();

  // the presets don't change as you move your sliders, so they're assessed apart from yours
  const presetViews = useMemo(() => result && presets.map((view) => assessed(view, result.atoms, withMaxEntropy)), [result, withMaxEntropy]);
  const yourView = useMemo(
    () => result && assessed({ id: "you", name: "You", constraints: constraintsOf(yours) }, result.atoms, withMaxEntropy),
    [result, yours, withMaxEntropy],
  );
  const views = result && [...presetViews, yourView];

  const setYourCredence = (id, credence) =>
    setYours(({ [id]: _, ...others }) => (credence ? { ...others, [id]: credence } : others));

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
            <InlineTex texContent={classList} /> could relate to each other that nothing proved so far rules out.
            {result && ` There are ${result.worldCount.toLocaleString()} of them.`}
          </p>
          <p>
            Set your credences in some of the statements below. Every other statement then gets the range of
            probabilities coherent with them: for instance <InlineTex texContent={"$$" + landscape.texTerms("P", "NP", "=") + "$$"} /> implies{" "}
            <InlineTex texContent={"$$" + landscape.texTerms("NP", "coNP", "=") + "$$"} />, so the second must be at least as probable. Compare with what theorists answered in a poll and what prediction markets imply.{" "}
            <a href={NOTE_URL}>How it works</a>.
          </p>

          <div className="speculate-controls">
            <span>Start from</span>
            <ButtonGroup size="sm">
              <Button variant="outline-secondary" onClick={() => setYours({})}>Blank</Button>
              {presets.map((preset) => (
                <Button key={preset.id} variant="outline-secondary" onClick={() => setYours(credencesFrom(preset))}>{preset.name}</Button>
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
              would be other worlds, and other numbers. The ranges don't.
            </p>
          )}
        </div>

        <div className="speculate-table">
          {views ? (
            <CredenceTable propositions={propositions} texOf={texOf} views={views} yours={yours} setYours={setYourCredence} />
          ) : (
            <p className="speculate-loading">Working out the worlds…</p>
          )}
        </div>

        <div className="speculate-column">
          <h2>Where the presets come from</h2>
          {presets.map((preset) => <PresetSources key={preset.id} preset={preset} />)}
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
          <InlineTex texContent={"$$" + texOf(propositions.find(({ id }) => id === estimate.proposition)) + "$$"} />:{" "}
          <RichText text={estimateText(estimate)} /> <a href={estimate.source.url}>{estimate.source.text}</a>
          {estimate.reasoning && <div className="preset-reasoning"><RichText text={estimate.reasoning} /></div>}
        </li>
      ))}
    </ul>
  </section>
);

const percent = (p) => Math.round(p * 1000) / 10 + "%";

// what an estimate says, and the bounds it gives
function estimateText(estimate) {
  const [lower, upper] = estimateBounds(estimate);
  const bounds = lower === upper ? percent(lower) : lower === 0 ? "at most " + percent(upper) : `between ${percent(lower)} and ${percent(upper)}`;
  const { poll, market } = estimate;
  if (poll) return `“${poll.question}” ${poll.agree} of ${poll.respondents} agreed, so ${bounds}.`;
  const cents = (price) => Math.round(price * 1000) / 10 + "¢";
  return `proved by ${market.by} ${cents(market.provedTrue)}, disproved by then ${cents(market.provedFalse)}, so ${bounds}.`;
}

export default SpeculatePage;

export const Head = () => <title>Speculate | The Problematic Table</title>;
