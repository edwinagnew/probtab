// A landscape's classes, problems and relations, read from its JSON (see landscapes.js),
// with the lookups the components use.

import { INCLUSION, EXCLUSION, theoryOf, deriveExclusions } from "./relations";
import { problemFacts } from "./problems";

// comp_dict is a dictionary with comp classes as keys and other info as values
const classDict = (classes) => classes.reduce((dict, cls) => {
  const {
    name,
    shortDescription = "",
    informalDefinition = "",
    formalDefinition = "",
    family = "",
    extraInfos = [],
    source = null,
    tex = name,
  } = cls;

  dict[name] = {
    shortDescription,
    informalDefinition,
    formalDefinition,
    family,
    extraInfos,
    source,
    tex,
  };

  return dict;
}, {});

// How a landscape words its relations and its problems' facts, as for classes that are sets of problems:
//   relations: each relation (⊆, ⊄, ⊊, = or ≠) in TeX; member, complete: what a fact of that kind claims, before its class;
//   problems: the heading for the problems a class's facts are about
export const SET_TERMS = {
  relations: { [INCLUSION]: "\\subseteq", [EXCLUSION]: "\\not\\subseteq", "⊊": "\\subsetneq", "=": "=", "≠": "\\neq" },
  member: "In",
  complete: "Complete for",
  problems: "Includes:",
};

// The landscape `id` from its `data` ({classes, problems, relations}), `presets` ([{name, classes}], the first the default),
// `terms`, how it words things (SET_TERMS unless its classes aren't sets), and `credences` in its classes' relations
// (as knowledge/credences.json has them), if there are any:
//   terms, comp_dict, classNames, known, knownSeparations (the exclusions known, from strict inclusions or outright), separations (every
//   exclusion that follows from what is known), inequalities (A ≠ B, where neither A ⊆ B nor B ⊆ A is known), conditionals, problems,
//   presets, defaultClasses, credences (null if there are none), and lookups: texName, texClass, texTerms, texRelation, texProposition, problemNamed, problemFacts, splitAtMentions, matchesSearch
export function makeLandscape({ id, name, data, presets, terms = SET_TERMS, credences = null }) {
  const comp_dict = classDict(data.classes);
  const { problems, relations } = data;
  const theory = theoryOf(relations);
  // a class's name as TeX, e.g. "\\mathsf{P^{\\#P}}"
  const texName = (cls) => "\\mathsf{" + comp_dict[cls].tex + "}";
  const landscape = {
    id,
    name,
    terms,
    comp_dict,
    classNames: Object.keys(comp_dict),
    ...theory,
    separations: deriveExclusions(theory.known, theory.knownSeparations, theory.conditionals),
    problems,
    presets,
    defaultClasses: presets[0].classes,
    credences,
    ...texWriters(texName, terms.relations),
    problemNamed: (problemName) => problems.find((problem) => problem.name === problemName),
    problemFacts: (cls) => problemFacts(problems, cls),
  };
  const mentions = classMentions(comp_dict);
  landscape.splitAtMentions = (text, exclude) => splitAtMentions(mentions, text, exclude);
  landscape.matchesSearch = (cls, query) => matchesSearch(landscape, cls, query);
  return landscape;
}

// TeX for classes and the relations between them, given `texName`, a class's name as TeX, and `texRelations`, each relation's TeX:
//   texClass("NP") -> "$$\mathsf{NP}$$"
//   texTerms("P", "NP") -> "\mathsf{P} \subseteq \mathsf{NP}"; a third argument, the relation, is ⊆ (the default), ⊄, ⊊, = or ≠
//   texRelation("P", "NP") -> "$$\mathsf{P} \subseteq \mathsf{NP}$$", taking the same arguments
//   texProposition({classes: ["P", "NP"], relation: "="}) -> "\mathsf{P} = \mathsf{NP}", as texTerms has it
function texWriters(texName, texRelations) {
  const texTerms = (from, to, relation = INCLUSION) => texName(from) + " " + texRelations[relation] + " " + texName(to);
  return {
    texName,
    texClass: (name) => "$$" + texName(name) + "$$",
    texTerms,
    texRelation: (from, to, relation) => "$$" + texTerms(from, to, relation) + "$$",
    texProposition: ({ classes: [a, b], relation }) => texTerms(a, b, relation),
  };
}

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// matches any of `forms` as a whole word, longest first (so "coNP" isn't read as "NP")
const wordsPattern = (forms) =>
  new RegExp("(?<![A-Za-z0-9])(" + [...forms].sort((a, b) => b.length - a.length).map(escapeRegExp).join("|") + ")(?![A-Za-z0-9])", "g");

// how a class can be written: its name, its TeX, and its name without TeX markup ("MIP*" for "MIP^*")
const forms = (comp_dict, name) => [name, comp_dict[name].tex, name.replace(/[\^{}]/g, "")];

// How the classes in `comp_dict` are mentioned in text: {classOfForm, plainPattern, texPattern}
function classMentions(comp_dict) {
  const classOfForm = new Map(Object.keys(comp_dict).flatMap((name) => forms(comp_dict, name).map((form) => [form, name])));
  return {
    classOfForm,
    plainPattern: wordsPattern(classOfForm.keys()),
    // in TeX, one-letter names (L, P, R) are usually variables, e.g. "x \in L"
    texPattern: wordsPattern([...classOfForm.keys()].filter((form) => form.length > 1)),
  };
}

// a description's pieces: TeX ($$...$$), links ([text](url)), and plain text between them
const TOKENS = /\$\$[\s\S]*?\$\$|\[[^[\]]+\]\((?:[^()\s]|\([^()\s]*\))*\)|[^$[]+|[$[]/g;

// Splits a description just after the first mention of each class not in `exclude`
// (after the whole formula, for a mention in TeX), e.g.
// "Along with NP, forms..." -> [{text: "Along with NP", mention: "NP"}, {text: ", forms..."}]
function splitAtMentions({ classOfForm, plainPattern, texPattern }, text, exclude = []) {
  const seen = new Set(exclude);
  const parts = [];
  let current = "";
  const cutAfter = (name) => {
    parts.push({ text: current, mention: name });
    current = "";
    seen.add(name);
  };
  const unseen = (matches) => [...new Set([...matches].map((match) => classOfForm.get(match[1])))].filter((name) => !seen.has(name));

  for (const [token] of text.matchAll(TOKENS)) {
    if (token.startsWith("$$")) {
      current += token;
      unseen(token.slice(2, -2).matchAll(texPattern)).forEach(cutAfter);
    } else if (token.length > 1 && token.startsWith("[")) {
      current += token; // a link: its text cites a paper, not a class
    } else {
      let done = 0;
      for (const match of token.matchAll(plainPattern)) {
        const [name] = unseen([match]);
        if (!name) continue;
        current += token.slice(done, match.index + match[0].length);
        done = match.index + match[0].length;
        cutAfter(name);
      }
      current += token.slice(done);
    }
  }
  return current ? [...parts, { text: current }] : parts;
}

// whether a class matches a search: by name, description, family, or the problems recorded in it ("SAT" finds NP)
function matchesSearch({ comp_dict, problemFacts }, name, query) {
  const cls = comp_dict[name];
  const problems = problemFacts(name).map(({ problem }) => problem.name + " " + problem.shortDescription);
  const text = [...forms(comp_dict, name), cls.shortDescription, cls.informalDefinition, cls.family, ...problems].join(" ");
  return text.toLowerCase().includes(query.trim().toLowerCase());
}
