// Keeps a page's selections in its URL (e.g. ?classes=P,NP,BQP), so a view can be
// bookmarked or shared. Unknown classes in a URL are ignored.

import { useEffect, useRef } from "react";

import { classNames } from "./classes";
import { INCLUSION, EXCLUSION } from "./relations";

const SEPARATOR = ",";

const known = (name) => classNames.includes(name);
const unique = (items, key = (item) => item) => items.filter((item, i) => items.findIndex((other) => key(other) === key(item)) === i);

export const classesParam = {
  format: (classes) => classes.join(SEPARATOR),
  parse: (param) => unique(param.split(SEPARATOR).map((name) => name.trim()).filter(known)),
};

// a switch that's on, as "1"; it's left out of the URL when it's off (see useUrlParam)
export const flagParam = {
  format: () => "1",
  parse: (param) => param === "1",
};

// hypotheses as e.g. "NP⊆P,P⊄NC", at most one for each ordered pair of classes
export const hypothesesParam = {
  format: (hypotheses) => hypotheses.map(({ from, kind, to }) => from + kind + to).join(SEPARATOR),
  parse: (param) => unique(param.split(SEPARATOR).map(parseHypothesis).filter(Boolean), ({ from, to }) => JSON.stringify([from, to])),
};

// e.g. "NP⊆P" -> {from: "NP", kind: "⊆", to: "P"}; null unless it relates two different known classes
function parseHypothesis(text) {
  const kind = [INCLUSION, EXCLUSION].find((symbol) => text.includes(symbol));
  const names = kind ? text.split(kind).map((name) => name.trim()) : [];
  if (names.length !== 2 || !names.every(known) || names[0] === names[1]) return null;
  const [from, to] = names;
  return { from, kind, to };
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
