import comp_json from "../knowledge/comp_classes.json";
import { knownInclusions } from "./relations";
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

// the classes a description mentions, in order, e.g. "Contained in $$P^{\#P}$$ [Toda 1991]" -> ["P^{#P}"]
export function mentionedClasses(text) {
  const withoutUrls = text.replace(/\]\([^)]*\)/g, "]");
  const segments = withoutUrls.split("$$"); // odd segments are TeX
  const forms = segments.flatMap((segment, i) => [...segment.matchAll(i % 2 ? texPattern : plainPattern)].map((match) => match[1]));
  return [...new Set(forms.map((form) => classOfForm.get(form)))];
}

// whether a class matches a search: by name, description, family, or the problems recorded in it ("SAT" finds NP)
export function matchesSearch(name, query) {
  const cls = comp_dict[name];
  const problems = problemFacts(name).map(({ problem }) => problem.name + " " + problem.shortDescription);
  const text = [...forms(name), cls.shortDescription, cls.informalDefinition, cls.family, ...problems].join(" ");
  return text.toLowerCase().includes(query.trim().toLowerCase());
}
