// Inspect's mode: the known classes alone, a conditional world, or credences, kept in the URL as mode=
// (none for KNOWN). Older links' world=1 opens the conditional world.

import { useEffect, useState } from "react";

import { choiceParam, dropUrlParams, useUrlParam } from "./urlState";

export const KNOWN = "known";
export const WORLD = "world";
export const CREDENCES = "credences";

export const MODES = [
  { id: KNOWN, name: "Known" },
  { id: WORLD, name: "If… then" },
  { id: CREDENCES, name: "Credences" },
];

const modeParam = choiceParam(MODES.map(({ id }) => id));

// [mode, setMode], the mode being KNOWN while it isn't `isAvailable(mode)`
export function useMode(isAvailable) {
  const [mode, setMode] = useState(KNOWN);
  const shownMode = isAvailable(mode) ? mode : KNOWN;
  useUrlParam("mode", shownMode === KNOWN ? null : shownMode, setMode, modeParam);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("world") !== "1") return;
    dropUrlParams(["world"]);
    setMode(WORLD);
  }, []);

  return [shownMode, setMode];
}
