# Handoff: the `cleanup` branch

What changed since `main` (d91bc65), in brief. The commit log has the detail.

## What's new

- **Equal classes no longer break the graph.** The old recursive path search, which looped on equalities such as PSPACE = IP, is replaced by a transitive reduction over the graph with mutually included classes grouped (`src/relations.js`, `src/graphEdges.js`). Equalities are drawn as double arrows.
- **Data.**
  - The Boolean landscape grew from 14 to about 40 classes, each with sourced relations and Zoo-credited descriptions.
  - Strict inclusions, known separations and inequalities (e.g. E ≠ PSPACE) are recorded.
  - Sourced conditional theorems (e.g. NP ⊆ P ⇒ PH ⊆ P) drive the "If… then" mode.
  - Problems carry their class facts, yes/no examples and small drawn graphs.
  - Three more landscapes: circuits, algebraic and proof complexity.
  - Lean-verified late-2026 results (VP ⊊ VNP, VF ⊊ VBP ⊊ VP, L = RL = BPL, Unique Games NP-hard, ETH refuted, …) are included with an "unrefereed" caveat.
- **Inspect page.**
  - Class names are rendered in TeX, with a dotted background.
  - Popups replace the side panes: tabbed, draggable, and with clickable mentions of other classes.
  - Search covers descriptions, with presets, per-family toggles and select-all.
  - The URL carries the state, so views can be shared.
  - Recentre / Reset layout, and a shortcuts tooltip.
  - Double-click a class to look inside it (an Euler diagram of its subclasses and problems).
  - There are three modes: Known, If… then, and Credences.
- **Speculate** is now the Credences mode. `/spec` redirects there. The design is written up in `docs/speculate.md`.
- **Removed:** the old two-graph Speculate page, the dead Learn/Code/Play links, the Settings button, and unused dependencies.

## Layout of the code

- `knowledge/*.json` holds one landscape each, plus `credences.json` (poll and market sources) and the precomputed `credence_worlds.json`.
- `src/landscapes.js` is the landscape registry (`useLandscape()`).
- `src/relations.js` holds the pure logic: deriving inclusions and exclusions, contradictions, and explanations.
- `src/credences.js` and `src/simplex.js` enumerate worlds and compute coherent ranges by linear programming.
- `src/pages/index.js` is the Inspect page. `src/useMode.js` and the panels in `src/components/` implement the modes. `src/components/common.js` has the shared panel shell, segmented control and banners.

## How to check it

- `npx gatsby build` must pass. It catches browser-only code running during server-side rendering, which `gatsby develop` doesn't.
- After changing Boolean relations, run `npm run check-credence-worlds`.

## Open ideas, not done

- "If… then" could become Credences with every value pinned to 0 or 1, giving one engine instead of two.
- A "hard for" problem kind, for hardness-only results such as the three-body problem. Edwin said not now.
- Impagliazzo's five worlds in Credences. Average-case complexity is its own topic.
- At 420px the Inspect controls cover the graph.
- The tutorials and the Bayes tutorial page are still stubs.
