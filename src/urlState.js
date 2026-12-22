// Keeps a page's selections in its URL (e.g. ?classes=P,NP,BQP), so a view can be
// bookmarked or shared. Unknown classes in a URL are ignored.

import { useEffect, useRef } from "react";

import { INCLUSION, EXCLUSION } from "./relations";

const SEPARATOR = ",";

const unique = (items, key = (item) => item) => items.filter((item, i) => items.findIndex((other) => key(other) === key(item)) === i);

// a landscape's id; the default landscape is left out of the URL (see useUrlParam)
export const landscapeParam = {
  format: (id) => id,
  parse: (param) => param,
};

// a list, as e.g. "P,NP,BQP", of the items `isItem` accepts, each once
export const listParam = (isItem) => ({
  format: (items) => items.join(SEPARATOR),
  parse: (param) => unique(param.split(SEPARATOR).map((item) => item.trim()).filter(isItem)),
});

// the ticked classes, among `classNames`
export const classesParam = (classNames) => listParam((name) => classNames.includes(name));

// one of `choices`, the first if the URL has none of them
export const choiceParam = (choices) => ({
  format: (choice) => choice,
  parse: (param) => (choices.includes(param) ? param : choices[0]),
});

// a switch that's on, as "1"; it's left out of the URL when it's off (see useUrlParam)
export const flagParam = {
  format: () => "1",
  parse: (param) => param === "1",
};

// hypotheses as e.g. "NP⊆P,P⊄NC", at most one for each ordered pair of classes among `classNames`
export const hypothesesParam = (classNames) => ({
  format: (hypotheses) => hypotheses.map(({ from, kind, to }) => from + kind + to).join(SEPARATOR),
  parse: (param) => unique(param.split(SEPARATOR).map((text) => parseHypothesis(text, classNames)).filter(Boolean), ({ from, to }) => JSON.stringify([from, to])),
});

// e.g. "NP⊆P" -> {from: "NP", kind: "⊆", to: "P"}; null unless it relates two different classes among `classNames`
function parseHypothesis(text, classNames) {
  const kind = [INCLUSION, EXCLUSION].find((symbol) => text.includes(symbol));
  const names = kind ? text.split(kind).map((name) => name.trim()) : [];
  if (names.length !== 2 || !names.every((name) => classNames.includes(name)) || names[0] === names[1]) return null;
  const [from, to] = names;
  return { from, kind, to };
}

// a probability to three decimal places, as in "0.121"
const formatProbability = (p) => String(Number(p.toFixed(3)));

// credences ({[id]: {lower, upper}}) on propositions with ids `isId` accepts, as e.g. "P=NP:0.12,NP=coNP:0-0.146"
export const credencesParam = (isId) => ({
  format: (credences) => Object.entries(credences)
    .map(([id, { lower, upper }]) => id + ":" + (lower === upper ? formatProbability(lower) : formatProbability(lower) + "-" + formatProbability(upper)))
    .join(SEPARATOR),
  parse: (param) => Object.fromEntries(param.split(SEPARATOR).map((text) => parseCredence(text, isId)).filter(Boolean)),
});

// e.g. "P=NP:0.12" -> ["P=NP", {lower: 0.12, upper: 0.12}]; null unless it's a probability, or a range of them, for an id `isId` accepts
function parseCredence(text, isId) {
  const [id, value = ""] = text.split(":");
  const [lower, upper = lower] = value.split("-").map((part) => (part.trim() === "" ? NaN : Number(part)));
  const isProbability = (p) => p >= 0 && p <= 1; // false for NaN
  if (!isId(id) || !isProbability(lower) || !isProbability(upper) || lower > upper) return null;
  return [id, { lower, upper }];
}

// leaves the parameters `keys` out of the URL, without adding to the history
export function dropUrlParams(keys) {
  const url = new URL(window.location.href);
  keys.forEach((key) => url.searchParams.delete(key));
  window.history.replaceState(window.history.state, "", url);
}

// Once the page has loaded, restores `value` from the URL parameter `key` if there is one;
// after that, writes `value` to the URL whenever it changes, without adding to the history.
// A null `value` leaves the parameter out of the URL.
export function useUrlParam(key, value, restore, { parse, format }) {
  const isFirstRun = useRef(true);

  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get(key);
    if (param !== null) restore(parse(param));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- only on load

  useEffect(() => {
    if (isFirstRun.current) {
      isFirstRun.current = false; // the value on load is the default, not a change
      return;
    }
    const url = new URL(window.location.href);
    if (value === null) url.searchParams.delete(key);
    else url.searchParams.set(key, format(value));
    window.history.replaceState(window.history.state, "", url);
  }, [key, value, format]);
}
