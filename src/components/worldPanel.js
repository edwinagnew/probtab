import React from "react";

import Button from "react-bootstrap/Button";

import { useLandscape } from "../landscapes";
import { useGraphEdges } from "../useGraphEdges";
import { ClassGraphComp } from "./classGraph";
import { GraphCaption, HypothesisTools, toolHint } from "./hypotheses";

import "../styles/world_styles.css";

// The conditional world's panel, sliding in at the left of the Inspect page: the known classes,
// on which `world` (from useConditionalWorld) has its hypotheses drawn as arrows.
// It stays mounted once opened, so that its graph keeps its layout while it's closed.
export const WorldPanel = ({ world, tickedNodes, onTick, graphRef, layoutKey, isOpen, onClose }) => (
  <aside className={"world-panel" + (isOpen ? " is-open" : "")} aria-label="Hypotheses">
    <header className="world-header">
      <div className="world-tools">
        <HypothesisTools tool={world.tool} onChange={world.setTool} />
      </div>
      <GraphCaption title="If…" subtitle={toolHint(world.tool)} />
      <button className="world-close" title="Back to the known classes" aria-label="Close the conditional world" onClick={onClose}>×</button>
    </header>

    <div className="world-graph">
      <ClassGraphComp tickedNodes={tickedNodes} onTick={onTick} {...useGraphEdges(tickedNodes, useLandscape().known)} graphRef={graphRef} layoutKey={layoutKey}
        extraEdges={world.hypothesisEdges} onDrawEdge={world.drawHypothesis} onRemoveEdge={world.removeHypothesis} />

      <div className="world-footer">
        <Button variant="outline-danger" size="sm" className="world-clear" onClick={world.clearHypotheses}>Clear hypotheses</Button>
      </div>
    </div>
  </aside>
);
