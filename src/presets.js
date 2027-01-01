// Ready-made selections of classes for the class picker, for each landscape; the first is its default.

export const BOOLEAN_PRESETS = [
  { name: "Default", classes: ["P", "NP", "BPP", "PSPACE"] },
  { name: "P vs NP", classes: ["P", "NP", "coNP", "PH", "PSPACE"] },
  { name: "Randomness", classes: ["P", "ZPP", "RP", "coRP", "BPP", "PP"] },
  { name: "Quantum", classes: ["P", "BPP", "BQP", "QMA", "PP", "PostBQP", "PSPACE"] },
  { name: "Proofs", classes: ["NP", "MA", "AM", "IP", "QIP", "MIP", "MIP^*", "NEXP", "RE"] },
  { name: "Space", classes: ["L", "SL", "NL", "coNL", "P", "PSPACE", "NPSPACE", "EXPSPACE"] },
  { name: "Circuits", classes: ["AC0", "NC1", "L", "NL", "NC", "P"] },
  { name: "Time", classes: ["P", "QP", "E", "EXP"] },
];

export const ALGEBRAIC_PRESETS = [
  { name: "Default", classes: ["VF", "VBP", "VP", "VNP"] },
  { name: "All", classes: ["VF", "VBP", "VP_{ws}", "VP", "VQP", "VNP"] },
];

export const CIRCUIT_PRESETS = [
  { name: "Default", classes: ["AC0", "AC0[2]", "ACC0", "TC0", "NC1", "P/poly"] },
  { name: "Modular gates", classes: ["AC0", "AC0[2]", "AC0[3]", "ACC0"] },
];

export const PROOF_PRESETS = [
  { name: "Default", classes: ["Res_{tree}", "Res", "CP", "Frege", "EF"] },
  { name: "All", classes: ["Res_{tree}", "Res", "CP", "PC", "Frege_{d}", "Frege", "EF"] },
];
