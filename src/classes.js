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
  } = cls;

  dict[name] = {
    shortDescription,
    informalDefinition,
    formalDefinition,
    family,
    extraInfos,
    includes,
    source,
  };

  return dict;
}, {});

export const classNames = Object.keys(comp_dict);

export const known = knownInclusions(comp_json.relations);

export const conditionals = comp_json.relations.conditionals;
