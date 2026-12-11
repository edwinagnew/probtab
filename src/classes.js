import comp_json from "../knowledge/comp_classes.json";
import { knownInclusions } from "./relations";

//comp_dict is a dictionary with comp classes as keys and other info as values
export const comp_dict = comp_json.classes.reduce((dict, cls) => {
  const {
    name,
    shortDescription = "",
    informalDefinition = "",
    formalDefinition = "",
    family = "",
    extraInfos = [],
    includes = [],
    source = null,
    tex = name,
  } = cls;

  dict[name] = {
    shortDescription,
    informalDefinition,
    formalDefinition,
    family,
    extraInfos,
    includes,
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
