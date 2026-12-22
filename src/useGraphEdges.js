// The graph of the ticked classes, worked out once on a page: ClassGraphComp draws it, and the credences
// colour its edges.

import { useMemo } from "react";

import { graphEdges, separationEdges } from "./graphEdges";
import { useLandscape } from "./landscapes";

// What ClassGraphComp draws of the classes `tickedNodes`, given `inclusions` and `exclusions` (by default, the
// exclusions known in the landscape): {inclusions, tickedClasses (in the landscape's order), edges (graphEdges),
// separations (separationEdges)}
export function useGraphEdges(tickedNodes, inclusions, givenExclusions) {
  const { classNames, separations: knownExclusions } = useLandscape();
  const exclusions = givenExclusions ?? knownExclusions;
  const tickedClasses = useMemo(() => classNames.filter((name) => tickedNodes.includes(name)), [classNames, tickedNodes]);
  const edges = useMemo(() => graphEdges(classNames, tickedClasses, inclusions, exclusions), [classNames, tickedClasses, inclusions, exclusions]);
  const separations = useMemo(() => separationEdges(classNames, tickedClasses, inclusions, exclusions), [classNames, tickedClasses, inclusions, exclusions]);
  return { inclusions, tickedClasses, edges, separations };
}
