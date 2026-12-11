// Open, hand-drawn-style arrowheads ("chalk" chevrons) for vis-network edges.

const WIDTH = 14;
const HEIGHT = 9;

// A chevron with its tip at the top centre, which is where vis puts the end of the edge.
const chevronSvg = (colour) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH * 4}" height="${HEIGHT * 4}" viewBox="0 0 ${WIDTH} ${HEIGHT}">` +
  `<path d="M1.5 ${HEIGHT - 1} L${WIDTH / 2} 1 L${WIDTH - 1.5} ${HEIGHT - 1}" fill="none" stroke="${colour}" ` +
  `stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

// a vis-network arrow (for arrows.to or arrows.from) in the given colour
export const chevron = (colour) => ({
  enabled: true,
  type: "image",
  src: "data:image/svg+xml;charset=utf-8," + encodeURIComponent(chevronSvg(colour)),
  imageWidth: WIDTH,
  imageHeight: HEIGHT,
});
