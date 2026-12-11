import comp_json from "../knowledge/comp_classes.json";
import { knownInclusions, knownExclusions } from "./relations";
import { problemFacts } from "./problems";

//comp_dict is a dictionary with comp classes as keys and other info as values
export const comp_dict = comp_json.classes.reduce((dict, cls) => {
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

export const classNames = Object.keys(comp_dict);

// a class's name as TeX, e.g. "\\mathsf{P^{\\#P}}"
export const texName = (name) => "\\mathsf{" + comp_dict[name].tex + "}";

export const known = knownInclusions(comp_json.relations);

// the exclusions known from strict inclusions
export const knownSeparations = knownExclusions(comp_json.relations);

export const conditionals = comp_json.relations.conditionals;

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// matches any of `forms` as a whole word, longest first (so "coNP" isn't read as "NP")
const wordsPattern = (forms) =>
  new RegExp("(?<![A-Za-z0-9])(" + [...forms].sort((a, b) => b.length - a.length).map(escapeRegExp).join("|") + ")(?![A-Za-z0-9])", "g");

// how a class can be written: its name, its TeX, and its name without TeX markup ("MIP*" for "MIP^*")
const forms = (name) => [name, comp_dict[name].tex, name.replace(/[\^{}]/g, "")];
const classOfForm = new Map(classNames.flatMap((name) => forms(name).map((form) => [form, name])));
const plainPattern = wordsPattern(classOfForm.keys());
// in TeX, one-letter names (L, P, R) are usually variables, e.g. "x \in L"
const texPattern = wordsPattern([...classOfForm.keys()].filter((form) => form.length > 1));

// a description's pieces: TeX ($$...$$), links ([text](url)), and plain text between them
const TOKENS = /\$\$[\s\S]*?\$\$|\[[^[\]]+\]\([^)\s]*\)|[^$[]+|[$[]/g;

// Splits a description just after the first mention of each class not in `exclude`
// (after the whole formula, for a mention in TeX), e.g.
// "Along with NP, forms..." -> [{text: "Along with NP", mention: "NP"}, {text: ", forms..."}]
export function splitAtMentions(text, exclude = []) {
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
export function matchesSearch(name, query) {
  const cls = comp_dict[name];
  const problems = problemFacts(name).map(({ problem }) => problem.name + " " + problem.shortDescription);
  const text = [...forms(name), cls.shortDescription, cls.informalDefinition, cls.family, ...problems].join(" ");
  return text.toLowerCase().includes(query.trim().toLowerCase());
}
