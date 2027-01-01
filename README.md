## Problematic Table

Visualising the landscape of complexity theory - both current and projected.

Currently hosted [here](https://theproblematictable.netlify.app/)

### What's on the Inspect page

- **Landscapes**: Boolean (the usual classes), circuit complexity, algebraic (Valiant's classes) and proof complexity (proof systems under p-simulation). Each is one JSON file in `knowledge/`.
- **Known**: tick classes to see the Hasse diagram of what's known between them. Click a class or an edge for its description and the chain of sourced results behind it, and double-click a class to look inside it at its problems (an Euler diagram).
- **If… then**: draw hypothetical inclusions (green) or exclusions (red) and see what follows, with warnings when they contradict known results.
- **Credences**: probabilities for open questions (Experts from Gasarch's 2019 poll, Crowd from prediction markets, or your own). Every other statement shows the range of probabilities coherent with them, and edges are coloured from red (likely different) to green (likely equal). See `docs/speculate.md` for the ideas behind it.

Every relation cites a source. Class descriptions adapted from the [Complexity Zoo](https://complexityzoo.net) are credited there.

### Running it

```
npm ci
npx gatsby develop      # http://localhost:8000
npx gatsby build        # production build, as Netlify does
```

`knowledge/credence_worlds.json` is precomputed from the data: after changing relations in the Boolean landscape, run `npm run credence-worlds` (and `npm run check-credence-worlds` to check it's up to date).

### TODO

1. More tutorials
2. Add games
