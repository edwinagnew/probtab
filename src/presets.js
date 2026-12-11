// Ready-made selections of classes for the class picker.

export const DEFAULT_CLASSES = ["P", "NP", "BPP", "PSPACE"];

export const PRESETS = [
  { name: "Default", classes: DEFAULT_CLASSES },
  { name: "P vs NP", classes: ["P", "NP", "coNP", "PH", "PSPACE"] },
  { name: "Randomness", classes: ["P", "ZPP", "RP", "coRP", "BPP", "NP", "PP"] },
  { name: "Quantum", classes: ["P", "BPP", "BQP", "QMA", "PP", "PostBQP", "PSPACE"] },
  { name: "Proofs", classes: ["NP", "MA", "AM", "IP", "QIP", "MIP", "MIP^*", "NEXP", "RE"] },
  { name: "Space", classes: ["L", "SL", "NL", "coNL", "P", "PSPACE", "NPSPACE", "EXPSPACE"] },
  { name: "Circuits", classes: ["AC0", "NC1", "L", "NL", "NC", "P"] },
];
