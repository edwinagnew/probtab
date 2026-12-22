// Works out the worlds over a set of classes away from the page, so it never freezes while they're
// enumerated (useWorlds in useWorlds.js): given a landscape's id and the classes' names, it answers with encodeWorlds' {classes, worlds}.
import { worldsOver, encodeWorlds } from "./credences";
import { landscapeWithId } from "./landscapes";

onmessage = ({ data: { landscape, classNames } }) => postMessage(encodeWorlds(worldsOver(landscapeWithId(landscape), classNames), classNames));
