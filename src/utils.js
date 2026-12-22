import { EXCLUSION } from "./relations";

export const EDGE_COLOUR = "#000000";
// hypotheses and what follows from them, in the conditional world: inclusions (⊆) and exclusions (⊄)
export const HYPOTHETICAL_INCLUSION_COLOUR = "#2f7d4a";
export const HYPOTHETICAL_EXCLUSION_COLOUR = "#b23b3b";
export const hypothesisColour = (kind) => (kind === EXCLUSION ? HYPOTHETICAL_EXCLUSION_COLOUR : HYPOTHETICAL_INCLUSION_COLOUR);
// the ends of the credences' ramp for an edge A ⊆ B (speculate.js): A and B likely different, and likely equal
export const LIKELY_DIFFERENT_COLOUR = "#e8352c";
export const LIKELY_EQUAL_COLOUR = "#1db14f";

// `value`, or the nearer of `low` and `high` (by default 0 and 1) if it's outside them
export const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
// the same colours for the stylesheets, as var(--inclusion) and var(--exclusion): set on Inspect's container (pages/index.js)
export const COLOUR_PROPERTIES = { "--inclusion": HYPOTHETICAL_INCLUSION_COLOUR, "--exclusion": HYPOTHETICAL_EXCLUSION_COLOUR };

export function getGraphOptions() {
  return {
    width: "100%",
    height: "100%",
    autoResize: true, // react-graph-vis turns it off; keeps the canvas the size of its container as that changes

    nodes: {
      borderWidth: 0.5,
      borderWidthSelected: 1,
      color: {
        border: '#999999',
        background: '#FFFFFF',
        highlight: {
          border: '#555555',
          background: '#F2F2F2'
        },
        hover: {
          border: '#555555',
          background: '#FFFFFF'
        }
      },
    },

    edges: {
      color: EDGE_COLOUR,
      width: 1.2,
      arrows: { to: { enabled: false } }, // drawn by arrowheads.js
    },

    interaction: {
      hover: true,
      hoverConnectedEdges: false,
      selectConnectedEdges: false,
      navigationButtons: false, // doesn't seem to be working when true, but would be cool
      zoomSpeed: 0.7,
      tooltipDelay: 200,
      // arrow keys pan a graph only while the pointer is over it (vis-network focuses it then), so that
      // elsewhere they still move the cursor in the class search box and the credences' sliders
      keyboard: { enabled: true, bindToWindow: false },
    },

    layout: {
      hierarchical: {
        direction: 'DU',        // UD, DU, LR, RL
        sortMethod: 'directed',  // hubsize, directed
        nodeSpacing: 160,
      }
    },
    physics: {
      solver: "hierarchicalRepulsion",
      hierarchicalRepulsion: {
        springLength: 250,
        springConstant: 0.002, // weak springs: dragging a node only tugs its neighbours a little
        damping: 0.3, // settles without oscillating
        nodeDistance: 160
      }
    }
  };
}

export function recentreGraph(graph) {
  graph.fit({animation:{duration:450, easingFunction:"easeInOutQuad"}});
}

// A transitionend handler for a graph's stage: vis-network keeps its zoom in proportion to the canvas's
// width as the stage resizes, so once the stage has slid (its left changed) to make room for a panel,
// or taken it back, the graph is fitted to it
export const recentreOnceSlid = (graphRef) => (event) => {
  if (event.target === event.currentTarget && event.propertyName === "left" && graphRef.current) recentreGraph(graphRef.current);
};
