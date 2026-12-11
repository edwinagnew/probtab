// Keeps a page's selections in its URL (e.g. ?classes=P,NP,BQP), so a view can be
// bookmarked or shared. Unknown classes in a URL are ignored.

import { useEffect, useRef } from "react";

import { classNames } from "./classes";

const SEPARATOR = ",";
const SUBSET = "⊆";

const known = (name) => classNames.includes(name);
const unique = (items, key = (item) => item) => items.filter((item, i) => items.findIndex((other) => key(other) === key(item)) === i);

export const classesParam = {
  format: (classes) => classes.join(SEPARATOR),
  parse: (param) => unique(param.split(SEPARATOR).map((name) => name.trim()).filter(known)),
};

// hypotheses as e.g. "NP⊆P,PSPACE⊆BPP"
export const hypothesesParam = {
  format: (hypotheses) => hypotheses.map(({ from, to }) => from + SUBSET + to).join(SEPARATOR),
  parse: (param) =>
    unique(
      param
        .split(SEPARATOR)
        .map((pair) => pair.split(SUBSET).map((name) => name.trim()))
        .filter((names) => names.length === 2 && names.every(known) && names[0] !== names[1])
        .map(([from, to]) => ({ from, to })),
      ({ from, to }) => from + SUBSET + to
    ),
};

// Once the page has loaded, restores `value` from the URL parameter `key` if there is one;
// after that, writes `value` to the URL whenever it changes, without adding to the history.
export function useUrlParam(key, value, restore, { parse, format }) {
  const hasRestored = useRef(false);

  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get(key);
    if (param !== null) restore(parse(param));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- only on load

  useEffect(() => {
    if (!hasRestored.current) {
      hasRestored.current = true; // the value on load is the default, not a change
      return;
    }
    const url = new URL(window.location.href);
    url.searchParams.set(key, format(value));
    window.history.replaceState(window.history.state, "", url);
  }, [key, value, format]);
}
