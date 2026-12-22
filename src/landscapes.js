// The landscapes the site can show, each its own world of classes. Components read the one shown
// with useLandscape(); a page shows another by providing it in a LandscapeContext.

import { createContext, useContext } from "react";

import booleanData from "../knowledge/comp_classes.json";
import algebraicData from "../knowledge/algebraic.json";
import circuitData from "../knowledge/circuits.json";
import proofData from "../knowledge/proofs.json";
import credenceData from "../knowledge/credences.json";
import { makeLandscape, SET_TERMS } from "./classes";
import { INCLUSION, EXCLUSION } from "./relations";
import { BOOLEAN_PRESETS, ALGEBRAIC_PRESETS, CIRCUIT_PRESETS, PROOF_PRESETS } from "./presets";

// Proof systems aren't sets: A ≤ₚ B when B p-simulates A, turning A's proofs into proofs of the same tautologies
// at most polynomially longer, and a system's problems are the tautologies it has polynomial-size proofs of.
const SIMULATION_TERMS = {
  ...SET_TERMS,
  relations: { [INCLUSION]: "\\leq_p", [EXCLUSION]: "\\not\\leq_p", "⊊": "<_p", "=": "\\equiv_p", "≠": "\\not\\equiv_p" },
  member: "Short proofs in",
  problems: "Short proofs of:",
};

export const LANDSCAPES = [
  makeLandscape({ id: "boolean", name: "Boolean", data: booleanData, presets: BOOLEAN_PRESETS, credences: credenceData }),
  // families of polynomials, computed by arithmetic circuits, formulas and branching programs
  makeLandscape({ id: "algebraic", name: "Algebraic", data: algebraicData, presets: ALGEBRAIC_PRESETS }),
  // Boolean circuits without uniformity: each input length may have its own circuit
  makeLandscape({ id: "circuits", name: "Circuit", data: circuitData, presets: CIRCUIT_PRESETS }),
  // propositional proof systems, ordered by p-simulation
  makeLandscape({ id: "proofs", name: "Proof", data: proofData, presets: PROOF_PRESETS, terms: SIMULATION_TERMS }),
];

export const DEFAULT_LANDSCAPE = LANDSCAPES[0];

export const landscapeWithId = (id) => LANDSCAPES.find((landscape) => landscape.id === id);

export const LandscapeContext = createContext(DEFAULT_LANDSCAPE);

export const useLandscape = () => useContext(LandscapeContext);
