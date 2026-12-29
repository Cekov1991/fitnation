/**
 * The two marks a palette derives from the brand.
 *
 * A Partner re-skins `primary` and `secondary`; the app's fixed green matched
 * neither. What used to be green now follows them:
 *
 * - `done` — finished, active or a best: Finish, a done day, ACTIVE, a new
 *   record. The secondary colour, or the primary where the secondary can't be
 *   read on the page (a pale yellow in the light theme).
 * - `success` — a good result, shown where `warning` or `error` could stand: a
 *   score that rose, "On target". The brand colour that is clearly neither red
 *   nor yellow. A brand without one keeps the green, so good and bad never
 *   look alike.
 *
 * `warning` and `error` themselves are never a Partner's to change.
 */
export interface BrandMarks {
  done: string;
  success: string;
}

export interface BrandMarkSources {
  primary: string;
  secondary: string;
  /** The page the marks sit on. */
  background: string;
  /** The app's own status colours; `success` is the green a brand falls back to. */
  success: string;
  warning: string;
  error: string;
}

/** The old green managed 2.0 on the light page. Below this a thin tick disappears. */
const MIN_CONTRAST = 1.6;
/** Degrees of hue between a good result and the colours for "careful" and "bad". */
const MIN_HUE_GAP = 60;

export function brandMarks({ primary, secondary, background, success, warning, error }: BrandMarkSources): BrandMarks {
  const readable = [secondary, primary].filter(color => contrast(color, background) >= MIN_CONTRAST);
  const gap = (color: string) => Math.min(hueGap(color, warning), hueGap(color, error));
  const distinct = readable.filter(color => gap(color) >= MIN_HUE_GAP).sort((a, b) => gap(b) - gap(a));
  return { done: readable[0] ?? success, success: distinct[0] ?? success };
}

/** WCAG's floor for large text. A button's label is 16 points and bold. */
const MIN_LABEL_CONTRAST = 3;

/**
 * The colour of a label on a solid brand fill: `light`, or `dark` where the
 * fill is too bright for it. White on a teal is 2.5 and on a yellow 1.3.
 */
export function readableOn(fill: string, light: string, dark: string): string {
  const read = contrast(light, fill);
  return read > 0 && read < MIN_LABEL_CONTRAST ? dark : light;
}

type Rgb = [number, number, number];

/** Channels from 0 to 1. A Partner's colours are stored as #RRGGBB; anything else is no colour. */
function parseHex(color: string): Rgb | null {
  const hex = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(color.trim());
  return hex ? (hex.slice(1).map(pair => parseInt(pair, 16) / 255) as Rgb) : null;
}

/** WCAG contrast ratio, 1 to 21; 0 when either is no colour. */
function contrast(a: string, b: string): number {
  const [x, y] = [parseHex(a), parseHex(b)];
  if (!x || !y) return 0;
  const [low, high] = [luminance(x), luminance(y)].sort((m, n) => m - n);
  return (high + 0.05) / (low + 0.05);
}

function luminance(rgb: Rgb): number {
  const [r, g, b] = rgb.map(c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Degrees between two hues, 0 to 180; 0 when either is a grey, which has none. */
function hueGap(a: string, b: string): number {
  const [x, y] = [hue(a), hue(b)];
  if (x === null || y === null) return 0;
  const apart = Math.abs(x - y);
  return Math.min(apart, 360 - apart);
}

function hue(color: string): number | null {
  const rgb = parseHex(color);
  if (!rgb) return null;
  const [r, g, b] = rgb;
  const max = Math.max(r, g, b);
  const spread = max - Math.min(r, g, b);
  if (spread < 0.08) return null;
  const sixth = max === r ? ((g - b) / spread + 6) % 6 : max === g ? (b - r) / spread + 2 : (r - g) / spread + 4;
  return sixth * 60;
}
