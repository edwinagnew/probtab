// Ready-made selections of classes for the class picker, for each landscape; the first is its default.

export const BOOLEAN_PRESETS = [
  { name: "Default", classes: ["P", "NP", "BPP", "PSPACE"] },
  { name: "P vs NP", classes: ["P", "NP", "coNP", "PH", "PSPACE"] },
  { name: "Randomness", classes: ["P", "ZPP", "RP", "coRP", "BPP", "PP"] },
  { name: "Quantum", classes: ["P", "BPP", "BQP", "QMA", "PP", "PostBQP", "PSPACE"] },
  { name: "Proofs", classes: ["NP", "MA", "AM", "IP", "QIP", "MIP", "MIP^*", "NEXP", "RE"] },
  { name: "Space", classes: ["L", "SL", "NL", "coNL", "P", "PSPACE", "NPSPACE", "EXPSPACE"] },
  { name: "Circuits", classes: ["AC0", "NC1", "L", "NL", "NC", "P"] },
  { name: "Time", classes: ["P", "E", "EXP", "PSPACE"] },
];

export const ALGEBRAIC_PRESETS = [
  { name: "Default", classes: ["VF", "VBP", "VP", "VNP"] },
  { name: "VP vs VNP", classes: ["VP", "VNP"] },
  { name: "Determinant", classes: ["VF", "VBP", "VP_{ws}", "VP"] },
  { name: "Quasipolynomial", classes: ["VP", "VQP", "VNP"] },
];
