import React from "react";

import Button from "react-bootstrap/Button";

import { useLandscape } from "../landscapes";
import { useGraphEdges } from "../useGraphEdges";
import { ClassGraphComp } from "./classGraph";
import { ModePanel } from "./common";
import { HypothesisTools, toolHint } from "./hypotheses";

// The conditional world's panel, sliding in at the left of the Inspect page: the known classes,
// on which `world` (from useConditionalWorld) has its hypotheses drawn as arrows.
// It stays mounted once opened, so that its graph keeps its layout while it's closed.
export const WorldPanel = ({ world, tickedNodes, onTick, graphRef, layoutKey, isOpen, onClose }) => (
  <ModePanel label="Hypotheses" isOpen={isOpen} onClose={onClose} closeLabel="Close the conditional world"
    tools={<HypothesisTools tool={world.tool} onChange={world.setTool} />} title="If…" subtitle={toolHint(world.tool)}>
    <div className="world-graph">
      <ClassGraphComp tickedNodes={tickedNodes} onTick={onTick} {...useGraphEdges(tickedNodes, useLandscape().known)} graphRef={graphRef} layoutKey={layoutKey}
        extraEdges={world.hypothesisEdges} onDrawEdge={world.drawHypothesis} onRemoveEdge={world.removeHypothesis} />

      <div className="world-footer">
        <Button variant="outline-danger" size="sm" className="world-clear" onClick={world.clearHypotheses}>Clear hypotheses</Button>
      </div>
    </div>
  </ModePanel>
);
