import { converter } from 'culori';

/**
 * Rule-based color descriptions for /color/[slug]/ pages.
 * Everything here is computed from the hex value only: no AI, no randomness, no invented facts.
 * Same hex in -> same text out, on every build.
 */

const toOklch = converter('oklch');
const toOklab = converter('oklab');
const toRgb = converter('rgb');

// ---------------------------------------------------------------------------
// Thresholds (OKLCH: L 0..1, C ~0..0.32, h 0..360). Tune here, nowhere else.
// ---------------------------------------------------------------------------

/** Upper bounds (exclusive) for each lightness level; anything above the last is "very light". */
export const LIGHTNESS_LEVELS: Array<{ below: number; label: string }> = [
  { below: 0.22, label: 'very dark' },
  { below: 0.38, label: 'dark' },
  { below: 0.52, label: 'medium-dark' },
  { below: 0.66, label: 'medium' },
  { below: 0.8, label: 'medium-light' },
  { below: 0.9, label: 'light' },
];
export const LIGHTNESS_TOP_LABEL = 'very light';

/** Upper bounds (exclusive) for chroma-based saturation words; anything above the last is "vivid". */
export const SATURATION_LEVELS: Array<{ below: number; label: string }> = [
  { below: 0.06, label: 'muted' },
  { below: 0.11, label: 'soft' },
  { below: 0.17, label: 'rich' },
];
export const SATURATION_TOP_LABEL = 'vivid';

/** Dark colors can't hold much chroma, so their chroma is scaled up before it is called muted/soft/rich/vivid. */
export const SAT_DARK_BELOW_L = 0.4;
export const SAT_DARK_BOOST_MAX = 2.5;
/** Off-white / near-black: only name a tint when chroma reaches this. */
export const TINT_MIN_CHROMA = 0.004;
export const OFF_WHITE_MIN_L = 0.94;
export const NEAR_BLACK_MAX_L = 0.22;
export const PURE_MAX_CHROMA = 0.004;
export const PURE_WHITE_MIN_L = 0.99;
export const PURE_BLACK_MAX_L = 0.05;

/** Chroma below this is achromatic (gray / off-white / near-black): temperature is never described. */
export const GRAY_CHROMA = 0.025;
/** Near-black hue is unstable, so it gets a little more slack. (Not near-white: that would swallow beiges.) */
export const GRAY_CHROMA_EXTREME = 0.04;
export const GRAY_EXTREME_LOW_L = 0.22;

export const BROWN = { hueFrom: 30, hueTo: 90, maxL: 0.62, maxC: 0.16 };
export const BEIGE = { hueFrom: 40, hueTo: 115, minL: 0.84, maxC: 0.07 };
export const TAN = { hueFrom: 40, hueTo: 100, minL: 0.62, maxL: 0.84, maxC: 0.09 };
export const PINK = { hueFrom: 335, hueTo: 20, minL: 0.55 }; // arc wraps through 0°; darker than minL is red
export const TEAL_MAX_L = 0.65; // cyan band: darker than this is "teal"
export const INDIGO_MAX_L = 0.45; // violet band: darker than this is "indigo"
export const MAGENTA = { hueFrom: 322, minL: 0.6, minC: 0.15 }; // purple band: brighter + stronger is "magenta"
export const OLIVE_MAX_L = 0.62; // yellow band: darker than this is "olive"
export const ROSE_RED_FROM = 350; // red band: hues from here through ROSE_RED_BELOW are "rose-red"
export const ROSE_RED_BELOW = 18;
export const ORANGE_RED_FROM = 33; // red band: hues from here up to the orange band are "orange-red"

/** Hue bands, by upper bound (exclusive). Red wraps around 0°. */
const HUE_BANDS: Array<{ below: number; name: string }> = [
  { below: 40, name: 'red' },
  { below: 82, name: 'orange' },
  { below: 118, name: 'yellow' },
  { below: 138, name: 'yellow-green' },
  { below: 170, name: 'green' },
  { below: 222, name: 'cyan' },
  { below: 285, name: 'blue' },
  { below: 310, name: 'violet' },
  { below: 350, name: 'purple' },
];
const RED_WRAP_FROM = 350;

/** Warm / cool by hue arc. Everything else is neutral. */
const WARM = { from: 350, to: 118 }; // wraps through 0°
const COOL = { from: 170, to: 285 };

/** Named hues used to say which way a hue shift is heading, by OKLCH hue angle. */
const HUE_STOPS: Array<{ at: number; name: string }> = [
  { at: 29, name: 'red' },
  { at: 62, name: 'orange' },
  { at: 100, name: 'yellow' },
  { at: 128, name: 'yellow-green' },
  { at: 150, name: 'green' },
  { at: 195, name: 'cyan' },
  { at: 262, name: 'blue' },
  { at: 295, name: 'violet' },
  { at: 320, name: 'purple' },
  { at: 352, name: 'pink' },
];
const HUE_STOP_MIN_GAP = 3;

/** The named hue you reach by turning from `h` in direction `sign` (+1 = rising angle). */
export function hueToward(h: number, sign: 1 | -1, exclude?: string): string {
  let best = HUE_STOPS[0];
  let bestD = Infinity;
  for (const stop of HUE_STOPS) {
    const d = (((stop.at - h) * sign) % 360 + 360) % 360;
    if (stop.name !== exclude && d > HUE_STOP_MIN_GAP && d < bestD) {
      bestD = d;
      best = stop;
    }
  }
  return best.name;
}

/** Sentence 2: how different a dimension must be before it is mentioned. */
export const DIFF = {
  lightness: { min: 0.03, strong: 0.08 },
  chroma: { min: 0.025, strong: 0.06 },
  hue: { min: 8, strong: 18, minChroma: 0.04 },
};

/** Sentence 3: WCAG thresholds. */
export const WCAG_BODY = 4.5;
export const WCAG_LARGE = 3;

// ---------------------------------------------------------------------------
// Classification
// ---------------------------------------------------------------------------

export type Temperature = 'warm' | 'cool' | 'neutral';

export interface Classification {
  /** e.g. "red", "yellow-green", "brown", "beige", or "gray" */
  family: string;
  /** True for every achromatic family: white, off-white, gray, near-black, black. */
  isGray: boolean;
  /** Hue word for a faint tint on off-white / near-black, otherwise null. */
  tint: string | null;
  lightness: string;
  saturation: string;
  temperature: Temperature;
  /** raw OKLCH, for callers that need the numbers */
  l: number;
  c: number;
  h: number;
}

function inArc(h: number, from: number, to: number): boolean {
  return from <= to ? h >= from && h < to : h >= from || h < to;
}

/** The plain hue band for a hue angle, with no lightness-based refinement. */
export function getHueBand(h: number): string {
  if (h >= RED_WRAP_FROM) return 'red';
  for (const band of HUE_BANDS) if (h < band.below) return band.name;
  return 'red';
}

function lightnessLabel(l: number): string {
  for (const level of LIGHTNESS_LEVELS) if (l < level.below) return level.label;
  return LIGHTNESS_TOP_LABEL;
}

function saturationLabel(c: number, l: number): string {
  const boost = Math.min(SAT_DARK_BOOST_MAX, Math.max(1, SAT_DARK_BELOW_L / Math.max(l, 0.01)));
  c = c * boost;
  for (const level of SATURATION_LEVELS) if (c < level.below) return level.label;
  return SATURATION_TOP_LABEL;
}

function temperatureOf(h: number): Temperature {
  if (inArc(h, WARM.from, WARM.to)) return 'warm';
  if (inArc(h, COOL.from, COOL.to)) return 'cool';
  return 'neutral';
}

function familyOf(l: number, c: number, h: number): string {
  if (inArc(h, PINK.hueFrom, PINK.hueTo) && l >= PINK.minL) return 'pink';
  if (h >= BEIGE.hueFrom && h < BEIGE.hueTo && l >= BEIGE.minL && c < BEIGE.maxC) return 'beige';
  if (h >= TAN.hueFrom && h < TAN.hueTo && l >= TAN.minL && l < TAN.maxL && c < TAN.maxC) return 'tan';
  if (h >= BROWN.hueFrom && h < BROWN.hueTo && l < BROWN.maxL && c < BROWN.maxC) return 'brown';

  const band = getHueBand(h);
  if (band === 'cyan' && l < TEAL_MAX_L) return 'teal';
  if (band === 'violet' && l < INDIGO_MAX_L) return 'indigo';
  if (band === 'purple' && h >= MAGENTA.hueFrom && l >= MAGENTA.minL && c >= MAGENTA.minC) return 'magenta';
  if (band === 'yellow' && l < OLIVE_MAX_L) return 'olive';
  // Red is by far the biggest band, so split it by hue to keep pages from sharing one description.
  if (band === 'red') {
    if (h >= ROSE_RED_FROM || h < ROSE_RED_BELOW) return 'rose-red';
    if (h >= ORANGE_RED_FROM) return 'orange-red';
  }
  return band;
}

/** Hue word for a faint tint. Pink is a hue word here too (off-white tinted toward pink). */
function tintName(h: number): string {
  return inArc(h, PINK.hueFrom, PINK.hueTo) ? 'pink' : getHueBand(h);
}

export function classifyColor(hex: string): Classification {
  const o = toOklch(hex);
  if (!o) throw new Error(`Invalid hex color: ${hex}`);
  const l = o.l;
  const c = o.c;
  const h = o.h ?? 0;

  const isGray =
    c < GRAY_CHROMA ||
    (c < GRAY_CHROMA_EXTREME && l < GRAY_EXTREME_LOW_L);

  let family: string;
  if (!isGray) family = familyOf(l, c, h);
  else if (c < PURE_MAX_CHROMA && l >= PURE_WHITE_MIN_L) family = 'white';
  else if (c < PURE_MAX_CHROMA && l < PURE_BLACK_MAX_L) family = 'black';
  else if (l >= OFF_WHITE_MIN_L) family = 'off-white';
  else if (l < NEAR_BLACK_MAX_L) family = 'near-black';
  else family = 'gray';

  const tinted = (family === 'off-white' || family === 'near-black') && c >= TINT_MIN_CHROMA;

  return {
    family,
    isGray,
    tint: tinted ? tintName(h) : null,
    lightness: lightnessLabel(l),
    saturation: isGray ? 'neutral' : saturationLabel(c, l),
    temperature: isGray ? 'neutral' : temperatureOf(h),
    l,
    c,
    h,
  };
}

// ---------------------------------------------------------------------------
// Template selection (separate function on purpose — see LESSONS.md: test the
// bucket choice itself, never compare rendered text that contains the hex)
// ---------------------------------------------------------------------------

export const TEMPLATE_COUNT = 4;
export type Slot = 'intro' | 'compare' | 'use';

function hash32(input: string): number {
  // FNV-1a, then a murmur3-style finalizer so near-identical hexes still spread out.
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  hash ^= hash >>> 16;
  hash = Math.imul(hash, 0x85ebca6b);
  hash ^= hash >>> 13;
  hash = Math.imul(hash, 0xc2b2ae35);
  hash ^= hash >>> 16;
  return hash >>> 0;
}

/** Which of the TEMPLATE_COUNT phrasings a color uses for a given sentence. */
export function getTemplateIndex(hex: string, slot: Slot): number {
  return hash32(`${slot}:${hex.toLowerCase()}`) % TEMPLATE_COUNT;
}

// ---------------------------------------------------------------------------
// Contrast (WCAG 2.x)
// ---------------------------------------------------------------------------

export function relativeLuminance(hex: string): number {
  const rgb = toRgb(hex);
  if (!rgb) throw new Error(`Invalid hex color: ${hex}`);
  // Round to 8-bit first so the result matches what a browser actually shows.
  const lin = (v: number) => {
    const s = Math.round(v * 255) / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(rgb.r) + 0.7152 * lin(rgb.g) + 0.0722 * lin(rgb.b);
}

export function contrastRatio(hexA: string, hexB: string): number {
  const a = relativeLuminance(hexA);
  const b = relativeLuminance(hexB);
  const [hi, lo] = a >= b ? [a, b] : [b, a];
  return (hi + 0.05) / (lo + 0.05);
}

const fmtRatio = (n: number) => `${n.toFixed(1)}:1`;

/** Pure wording for sentence 3's contrast clause. Lowercase start; the template capitalizes if needed. */
export function describeContrast(white: number, black: number): string {
  const w = fmtRatio(white);
  const b = fmtRatio(black);
  if (white >= WCAG_BODY && black >= WCAG_BODY) {
    return `both white text (${w}) and black text (${b}) clear the 4.5:1 body-text bar`;
  }
  const useWhite = white >= black;
  const best = useWhite ? white : black;
  const who = useWhite ? 'white' : 'black';
  const ratio = useWhite ? w : b;
  if (best >= WCAG_BODY) {
    return `${who} text on it has a contrast ratio of ${ratio}, enough for body text`;
  }
  if (best >= WCAG_LARGE) {
    return `even the better option, ${who} text, only reaches ${ratio}, so keep it to large text`;
  }
  return `neither white (${w}) nor black (${b}) text is readable on it, so keep it decorative`;
}

// ---------------------------------------------------------------------------
// Use suggestions (first matching rule wins; edit this table to change advice)
// ---------------------------------------------------------------------------

interface UseRule {
  test: (c: Classification) => boolean;
  use: string;
}

export const USE_RULES: UseRule[] = [
  { test: (c) => c.family === 'white' || c.family === 'off-white', use: 'page backgrounds and cards' },
  { test: (c) => c.family === 'black' || c.family === 'near-black', use: 'text and dark-mode backgrounds' },
  { test: (c) => c.isGray, use: 'borders, dividers and secondary elements' },
  { test: (c) => c.lightness === 'very dark', use: 'text and dark-mode backgrounds' },
  { test: (c) => c.lightness === 'very light' && (c.saturation === 'muted' || c.saturation === 'soft'), use: 'backgrounds and subtle surfaces' },
  { test: (c) => c.lightness === 'very light', use: 'highlights and light accents' },
  { test: (c) => c.saturation === 'vivid', use: 'buttons, alerts and other accents' },
  { test: (c) => c.saturation === 'muted', use: 'borders and secondary elements' },
  { test: (c) => c.saturation === 'soft' && (c.lightness === 'light' || c.lightness === 'medium-light'), use: 'backgrounds, cards and tags' },
  { test: (c) => c.saturation === 'soft', use: 'secondary buttons and tags' },
  { test: (c) => c.lightness === 'dark', use: 'headers, footers and dark sections' },
  { test: () => true, use: 'headers, banners and primary brand surfaces' },
];

export function getUse(c: Classification): string {
  return USE_RULES.find((rule) => rule.test(c))!.use;
}

// ---------------------------------------------------------------------------
// Nearest common color
// ---------------------------------------------------------------------------

export interface CommonColor {
  name: string;
  slug: string;
  hex: string;
}

interface PreparedCommon extends CommonColor {
  lab: { l: number; a: number; b: number };
}

/** Pre-computes OKLab once so 5,000 pages x 175 candidates stays cheap. */
export function prepareCommonColors(colors: CommonColor[]): PreparedCommon[] {
  return colors.map((color) => {
    const lab = toOklab(color.hex);
    if (!lab) throw new Error(`Invalid hex color: ${color.hex}`);
    return { ...color, lab: { l: lab.l, a: lab.a, b: lab.b } };
  });
}

export function findNearestCommon(hex: string, slug: string, common: PreparedCommon[]): PreparedCommon {
  const t = toOklab(hex);
  if (!t) throw new Error(`Invalid hex color: ${hex}`);
  let best: PreparedCommon | undefined;
  let bestDist = Infinity;
  for (const candidate of common) {
    if (candidate.slug === slug) continue; // never compare a color with itself
    const d = (t.l - candidate.lab.l) ** 2 + (t.a - candidate.lab.a) ** 2 + (t.b - candidate.lab.b) ** 2;
    if (d < bestDist) {
      bestDist = d;
      best = candidate;
    }
  }
  if (!best) throw new Error('No common colors to compare with');
  return best;
}

interface Diff {
  weight: number;
  kind: 'lightness' | 'chroma' | 'hue';
  text: string;
}

/** Differences worth mentioning, strongest first (at most two). Empty = practically identical. */
export function describeDifferences(target: Classification, ref: Classification): string[] {
  const diffs: Diff[] = [];

  const dL = target.l - ref.l;
  if (Math.abs(dL) >= DIFF.lightness.min) {
    const strong = Math.abs(dL) >= DIFF.lightness.strong;
    diffs.push({
      weight: Math.abs(dL) / DIFF.lightness.strong,
      kind: 'lightness',
      text: `${strong ? '' : 'slightly '}${dL > 0 ? 'lighter' : 'darker'}`,
    });
  }

  const dC = target.c - ref.c;
  if (Math.abs(dC) >= DIFF.chroma.min) {
    const strong = Math.abs(dC) >= DIFF.chroma.strong;
    diffs.push({
      weight: Math.abs(dC) / DIFF.chroma.strong,
      kind: 'chroma',
      text: `${strong ? '' : 'slightly '}${dC > 0 ? 'more vivid' : 'more muted'}`,
    });
  }

  if (target.c >= DIFF.hue.minChroma && ref.c >= DIFF.hue.minChroma) {
    const dH = ((target.h - ref.h + 540) % 360) - 180; // signed shortest distance
    if (Math.abs(dH) >= DIFF.hue.min) {
      const toward = hueToward(target.h, dH > 0 ? 1 : -1, target.family); // never "toward" its own family
      const strong = Math.abs(dH) >= DIFF.hue.strong;
      // Reds that shift toward pink/purple are really losing orange, which reads better as "cooler".
      const redFamily = target.family === 'red' || target.family === 'rose-red';
      const text =
        redFamily && (toward === 'pink' || toward === 'purple')
          ? `${strong ? '' : 'slightly '}cooler, with less orange`
          : `leans ${strong ? '' : 'slightly '}more toward ${toward}`;
      diffs.push({ weight: Math.abs(dH) / DIFF.hue.strong, kind: 'hue', text });
    }
  }

  // A comparison must never contradict sentence 1 ("soft ... more vivid than X" reads as a mistake).
  const strongColor = ['rich', 'vivid'].includes(target.saturation);
  const darkEnd = ['near-black', 'black'].includes(target.family) || target.lightness === 'very dark';
  const lightEnd = ['off-white', 'white'].includes(target.family) || target.lightness === 'very light';
  const allowed = (d: Diff) => {
    if (d.kind === 'chroma') return d.text.includes('more vivid') ? strongColor : !strongColor;
    if (d.kind === 'lightness') return d.text.endsWith('lighter') ? !darkEnd : !lightEnd;
    return true;
  };

  return diffs
    .filter(allowed)
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 2)
    .sort((a, b) => (a.kind === 'hue' ? 1 : 0) - (b.kind === 'hue' ? 1 : 0)) // adjectives first, hue clause last
    .map((d) => d.text);
}

function buildPredicate(parts: string[]): string {
  const adjectives = parts.filter((p) => !p.startsWith('leans'));
  const hue = parts.find((p) => p.startsWith('leans'));
  const adj = adjectives.length ? `is ${adjectives.join(' and ')}` : '';
  if (adj && hue) return `${adj} and ${hue}`;
  return adj || hue || '';
}

// ---------------------------------------------------------------------------
// Sentence builders
// ---------------------------------------------------------------------------

const upper = (hex: string) => hex.toUpperCase();
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const withArticle = (phrase: string) => `${/^[aeiou]/i.test(phrase) ? 'an' : 'a'} ${phrase}`;

/** e.g. "yellow-tinted off-white", "neutral near-black", "medium neutral gray", "pure white". */
function achromaticPhrase(c: Classification): string {
  switch (c.family) {
    case 'white':
      return 'pure white';
    case 'black':
      return 'pure black';
    case 'gray':
      return `${c.lightness} gray`;
    default:
      return `${c.tint ? `${c.tint}-tinted` : 'neutral'} ${c.family}`;
  }
}

export function buildIntroSentence(name: string, hex: string, c: Classification): string {
  const N = name;
  const H = upper(hex);
  const i = getTemplateIndex(hex, 'intro');
  if (c.isGray) {
    const phrase = achromaticPhrase(c);
    const pure = c.family === 'white' || c.family === 'black';
    const A = pure ? phrase : withArticle(phrase);
    const forms = [
      `${N} (${H}) is ${A}.`,
      `At ${H}, ${N} reads as ${A}.`,
      `${N} (${H}) is ${A} with almost no saturation.`,
      `${N} (${H}) is ${A} and nearly colorless.`,
    ];
    return forms[pure ? i % 2 : i];
  }
  const t = c.temperature;
  const warmOrCool = t !== 'neutral'; // neutral temperature is simply never mentioned
  const deep = c.lightness === 'very dark' && (c.saturation === 'vivid' || c.saturation === 'rich');
  const sat = deep ? 'deep' : c.saturation;
  const satClause = deep ? 'deep in color' : `${c.saturation} in saturation`;
  const forms = [
    warmOrCool
      ? `${N} (${H}) is a ${sat}, ${c.lightness} ${c.family} with a ${t} undertone.`
      : `${N} (${H}) is a ${sat}, ${c.lightness} ${c.family}.`,
    `${N} (${H}) is a ${warmOrCool ? `${t} ` : ''}${c.family}, ${satClause} and ${c.lightness} in lightness.`,
    `At ${H}, ${N} reads as a ${c.lightness}, ${sat} ${c.family}${warmOrCool ? ` on the ${t} side of the color wheel` : ''}.`,
    `${N} (${H}) is a ${warmOrCool ? `${t}, ` : ''}${sat} ${c.family} in a ${c.lightness} tone.`,
  ];
  return forms[i];
}

export interface CompareSentence {
  before: string;
  link: { name: string; slug: string };
  after: string;
}

export function buildCompareSentence(
  hex: string,
  c: Classification,
  nearest: CommonColor,
): CompareSentence {
  const ref = classifyColor(nearest.hex);
  const predicate = buildPredicate(describeDifferences(c, ref));
  const i = getTemplateIndex(hex, 'compare');
  const link = { name: nearest.name, slug: nearest.slug };

  if (!predicate) {
    const [before, after] = [
      ['It is very close to ', ', the nearest common color.'],
      ['The nearest common color is ', ', and the two are very close.'],
      ['Side by side with ', ', the nearest common color, the difference is very small.'],
      ['', ' is the most similar common color, and the two are very close.'],
    ][i];
    return { before, link, after };
  }

  const [before, after] = [
    ['It sits close to ', `, but ${predicate}.`],
    ['The nearest common color is ', `; compared with it, this shade ${predicate}.`],
    ['Compared with ', `, its closest common neighbor, this color ${predicate}.`],
    ['', ` is the most similar common color, though this one ${predicate}.`],
  ][i];
  return { before, link, after };
}

export function buildUseSentence(hex: string, c: Classification): string {
  const clause = describeContrast(contrastRatio(hex, '#ffffff'), contrastRatio(hex, '#000000'));
  const use = getUse(c);
  const i = getTemplateIndex(hex, 'use');
  return [
    `${capitalize(clause)}, and the shade suits ${use}.`,
    `Try it for ${use}: ${clause}.`,
    `${capitalize(clause)}, which makes it a practical pick for ${use}.`,
    `It is best suited to ${use}, and ${clause}.`,
  ][i];
}

export interface ColorDescription {
  classification: Classification;
  intro: string;
  compare: CompareSentence;
  use: string;
}

export function describeColor(
  name: string,
  hex: string,
  slug: string,
  common: PreparedCommon[],
): ColorDescription {
  const classification = classifyColor(hex);
  const nearest = findNearestCommon(hex, slug, common);
  return {
    classification,
    intro: buildIntroSentence(name, hex, classification),
    compare: buildCompareSentence(hex, classification, nearest),
    use: buildUseSentence(hex, classification),
  };
}

/** Plain-text form of the whole description (tests, stats, meta). */
export function descriptionText(d: ColorDescription): string {
  return `${d.intro} ${d.compare.before}${d.compare.link.name}${d.compare.after} ${d.use}`;
}

/** Meta description: sentence 1 plus the old keywords, always within 160 characters. */
export function buildMetaDescription(intro: string): string {
  const suffixes = [
    ' View HEX, RGB, HSL values and matching palettes.',
    ' HEX, RGB, HSL values and palettes.',
    ' HEX, RGB, HSL & palettes.',
  ];
  for (const suffix of suffixes) {
    if (intro.length + suffix.length <= 160) return intro + suffix;
  }
  return intro.slice(0, 160);
}
