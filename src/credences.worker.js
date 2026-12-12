// Works out the worlds over a set of classes away from the page, so it never freezes while they're
// enumerated (useWorlds in useWorlds.js): given the classes' names, it answers with encodeWorlds' {classes, worlds}.
import booleanData from "../knowledge/comp_classes.json";
import { worldsOver, encodeWorlds } from "./credences";

onmessage = ({ data: classNames }) => postMessage(encodeWorlds(worldsOver(booleanData.relations, classNames), classNames));
