// Colours mixed as the eye sees them: in OKLab (https://bottosson.github.io/posts/oklab/), where a ramp
// from one colour to another changes evenly in lightness and hue.

const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const fromLinear = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

const clamp = (c) => Math.min(1, Math.max(0, c));

const hexToRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const rgbToHex = (rgb) => "#" + rgb.map((c) => Math.round(clamp(c) * 255).toString(16).padStart(2, "0")).join("");

// a matrix times a vector
const times = (matrix, vector) => matrix.map((row) => row.reduce((sum, entry, i) => sum + entry * vector[i], 0));

const RGB_TO_LMS = [[0.4122214708, 0.5363325363, 0.0514459929], [0.2119034982, 0.6806995451, 0.1073969566], [0.0883024619, 0.2817188376, 0.6299787005]];
const LMS_TO_LAB = [[0.2104542553, 0.793617785, -0.0040720468], [1.9779984951, -2.428592205, 0.4505937099], [0.0259040371, 0.7827717662, -0.808675766]];
const LAB_TO_LMS = [[1, 0.3963377774, 0.2158037573], [1, -0.1055613458, -0.0638541728], [1, -0.0894841775, -1.291485548]];
const LMS_TO_RGB = [[4.0767416621, -3.3077115913, 0.2309699292], [-1.2684380046, 2.6097574011, -0.3413193965], [-0.0041960863, -0.7034186147, 1.707614701]];

const toOklab = (hex) => times(LMS_TO_LAB, times(RGB_TO_LMS, hexToRgb(hex).map(toLinear)).map(Math.cbrt));
const fromOklab = (lab) => rgbToHex(times(LMS_TO_RGB, times(LAB_TO_LMS, lab).map((c) => c ** 3)).map(fromLinear));

// The colour a fraction `t` (0 to 1) of the way along `stops`, hex colours evenly spaced from first to last
export function ramp(stops, t) {
  const position = clamp(t) * (stops.length - 1);
  const i = Math.min(Math.floor(position), stops.length - 2);
  const [from, to] = [toOklab(stops[i]), toOklab(stops[i + 1])];
  return fromOklab(from.map((c, axis) => c + (position - i) * (to[axis] - c)));
}
