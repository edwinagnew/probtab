// The landscapes the site can show, each its own world of classes. Components read the one shown
// with useLandscape(); a page shows another by providing it in a LandscapeContext.

import { createContext, useContext } from "react";

import booleanData from "../knowledge/comp_classes.json";
import { makeLandscape } from "./classes";
import { BOOLEAN_PRESETS } from "./presets";

export const LANDSCAPES = [
  makeLandscape({ id: "boolean", name: "Boolean", data: booleanData, presets: BOOLEAN_PRESETS }),
];

export const DEFAULT_LANDSCAPE = LANDSCAPES[0];

export const landscapeWithId = (id) => LANDSCAPES.find((landscape) => landscape.id === id);

export const LandscapeContext = createContext(DEFAULT_LANDSCAPE);

export const useLandscape = () => useContext(LandscapeContext);
