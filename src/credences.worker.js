// Works out the worlds over a set of classes away from the page, so it never freezes while they're
// enumerated (useWorlds in useWorlds.js): given the classes' names, it answers with encodeWorlds' {classes, worlds}.
import booleanData from "../knowledge/comp_classes.json";
import { worldsOver, encodeWorlds } from "./credences";
import { theoryOf } from "./relations";

onmessage = ({ data: classNames }) => postMessage(encodeWorlds(worldsOver(theoryOf(booleanData.relations), classNames), classNames));
