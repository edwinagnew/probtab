import React from "react";

import Button from "react-bootstrap/Button";

import { useLandscape } from "../landscapes";
import { ClassGraphComp } from "./classGraph";
import { GraphCaption, HypothesisList, HypothesisTools, toolHint } from "./hypotheses";

import "../styles/world_styles.css";

// The conditional world's panel, sliding in at the left of the Inspect page: the known classes,
// on which `world` (from useConditionalWorld) has its hypotheses drawn as arrows.
// It stays mounted once opened, so that its graph keeps its layout while it's closed.
export const WorldPanel = ({ world, tickedNodes, onTick, graphRef, layoutKey, onClose }) => (
  <aside className="world-panel" aria-label="Hypotheses">
    <header className="world-header">
      <div className="world-tools">
        <HypothesisTools tool={world.tool} onChange={world.setTool} />
      </div>
      <GraphCaption title="Hypotheses" subtitle={toolHint(world.tool)} />
      <button className="world-close" title="Close the conditional world" aria-label="Close the conditional world" onClick={onClose}>×</button>
    </header>

    <div className="world-graph">
      <ClassGraphComp tickedNodes={tickedNodes} onTick={onTick} inclusions={useLandscape().known} graphRef={graphRef} layoutKey={layoutKey}
        extraEdges={world.hypothesisEdges} onDrawEdge={world.drawHypothesis} onRemoveEdge={world.removeHypothesis} />

      <div className="world-footer">
        <Button variant="outline-danger" size="sm" className="world-clear" onClick={world.clearHypotheses}>Clear hypotheses</Button>
        {world.hiddenHypotheses.length > 0 && <HypothesisList label="Also assuming:" hypotheses={world.hiddenHypotheses} onRemove={world.removeHypothesis} />}
      </div>
    </div>
  </aside>
);
