// Draws a graph node as an ellipse labelled with a class name written in TeX,
// e.g. "P^{\#P}" or "\Sigma_2P", in KaTeX's sans-serif font (as \mathsf).
// vis-network draws labels as plain text, so scripts are drawn here instead.

export const NODE_FONT = "22px KaTeX_SansSerif";
const SCRIPT_FONT = "15px KaTeX_SansSerif";
const SCRIPT_RAISE = 8; // pixels a superscript sits above the middle, and a subscript below
const MARGIN = { x: 14, y: 10 };
const TEXT_COLOUR = "#000000";

const SYMBOLS = { "\\Sigma": "Σ", "\\Pi": "Π", "\\#": "#" };
const plain = (tex) => tex.replace(/\\[A-Za-z]+|\\#/g, (command) => SYMBOLS[command] ?? command);

// Splits TeX into runs of text and their vertical shift (1 superscript, -1 subscript),
// e.g. "P^{\#P}" -> [{text: "P", shift: 0}, {text: "#P", shift: 1}]
export function texRuns(tex) {
  const runs = [];
  const pattern = /([_^])(?:\{([^}]*)\}|(\\[A-Za-z]+|\\#|.))|(\\[A-Za-z]+|\\#|[^_^\\])/g;
  for (const [, script, group, single, text] of tex.matchAll(pattern)) {
    const run = script ? { text: plain(group ?? single), shift: script === "^" ? 1 : -1 } : { text: plain(text), shift: 0 };
    const last = runs[runs.length - 1];
    if (last && last.shift === run.shift) last.text += run.text;
    else runs.push(run);
  }
  return runs;
}

const fontOf = (run) => (run.shift === 0 ? NODE_FONT : SCRIPT_FONT);

// runs of the label, each with its width in pixels
function measuredRuns(ctx, tex) {
  return texRuns(tex).map((run) => {
    ctx.font = fontOf(run);
    return { ...run, width: ctx.measureText(run.text).width };
  });
}

// vis-network options for a node labelled with `tex`
export function texNode(tex) {
  const runs = measuredRuns(document.createElement("canvas").getContext("2d"), tex);
  const labelWidth = runs.reduce((total, run) => total + run.width, 0);
  const width = labelWidth + 2 * MARGIN.x;
  const height = 22 + 2 * MARGIN.y;

  const ctxRenderer = ({ ctx, x, y, style }) => ({
    drawNode: () => {
      ctx.beginPath();
      ctx.ellipse(x, y, width / 2, height / 2, 0, 0, 2 * Math.PI);
      ctx.fillStyle = style.color;
      ctx.fill();
      ctx.lineWidth = style.borderWidth;
      ctx.strokeStyle = style.borderColor;
      ctx.stroke();

      ctx.fillStyle = TEXT_COLOUR;
      ctx.textBaseline = "middle";
      let left = x - labelWidth / 2;
      for (const run of measuredRuns(ctx, tex)) { // measured again: the font may have loaded since
        ctx.font = fontOf(run);
        ctx.fillText(run.text, left, y - run.shift * SCRIPT_RAISE);
        left += run.width;
      }
    },
    nodeDimensions: { width, height },
  });

  // size: half the node's bounding box, which vis uses when fitting the view
  return { shape: "custom", ctxRenderer, size: width / 2, radii: { x: width / 2, y: height / 2 } };
}
