import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import featuredByLetter from '../src/data/featured-by-letter.json';
import { slugify } from '../src/lib/slug';
import {
  classifyColor,
  contrastRatio,
  describeContrast,
  getTemplateIndex,
  buildIntroSentence,
  buildMetaDescription,
  buildUseSentence,
  describeColor,
  descriptionText,
  describeDifferences,
  getUse,
  hueToward,
  prepareCommonColors,
  TEMPLATE_COUNT,
  type Slot,
} from '../src/lib/color-description';

// The whole named-color dataset the site is built from (devDependency-free: it is a runtime dependency).
const ALL_COLORS: Array<{ name: string; hex: string; slug: string }> = JSON.parse(
  readFileSync('node_modules/color-name-list/dist/colornames.bestof.json', 'utf-8'),
).map((c: { name: string; hex: string }) => ({
  name: c.name,
  hex: c.hex.toLowerCase(),
  slug: slugify(c.name, c.hex),
}));
const ALL_HEXES = ALL_COLORS.map((c) => c.hex);

const featuredNames = Object.values(featuredByLetter as Record<string, string[]>).flat();
const COMMON = prepareCommonColors(
  featuredNames.map((n) => ALL_COLORS.find((c) => c.name === n)!),
);
const ALL_DESCRIPTIONS = ALL_COLORS.map((c) => ({ c, d: describeColor(c.name, c.hex, c.slug, COMMON) }));

describe('classifyColor: family', () => {
  const cases: Array<[string, string, string]> = [
    ['pure red', '#ff0000', 'red'],
    ['crimson', '#dc143c', 'red'],
    ['orange red', '#ff4500', 'orange-red'],
    ['orange', '#ffa500', 'orange'],
    ['yellow', '#ffff00', 'yellow'],
    ['olive', '#808000', 'olive'],
    ['lime green', '#00ff00', 'green'],
    ['chartreuse', '#7fff00', 'yellow-green'],
    ['teal', '#008080', 'teal'],
    ['cyan', '#00ffff', 'cyan'],
    ['pure blue', '#0000ff', 'blue'],
    ['navy', '#000080', 'blue'],
    ['indigo', '#4b0082', 'indigo'],
    ['violet', '#8a2be2', 'violet'],
    ['purple', '#800080', 'purple'],
    ['magenta', '#ff00ff', 'magenta'],
    ['hot pink', '#ff69b4', 'pink'],
    ['Hot Pink (named)', '#ff028d', 'pink'],
    ['Ruby', '#ca0147', 'rose-red'],
    ['Raspberry', '#b00149', 'rose-red'],
    ['Fuchsia', '#ed0dd9', 'magenta'],
    ['light pink', '#ffc0cb', 'pink'],
    ['saddle brown', '#8b4513', 'brown'],
    ['beige', '#f5f5dc', 'beige'],
    ['tan', '#d2b48c', 'tan'],
    ['mid gray', '#777777', 'gray'],
    ['pure white', '#ffffff', 'white'],
    ['ivory', '#fffff0', 'off-white'],
    ['pure black', '#000000', 'black'],
    ['near white', '#fafafa', 'off-white'],
    ['near black', '#0a0a0a', 'near-black'],
  ];
  it.each(cases)('%s (%s) -> %s', (_label, hex, family) => {
    expect(classifyColor(hex).family).toBe(family);
  });

  it('names the tint of an off-white or near-black', () => {
    expect(classifyColor('#fffff0').tint).toBe('yellow');
    expect(classifyColor('#0a0a14').tint).toBe('blue');
    expect(classifyColor('#fafafa').tint).toBeNull();
  });

  it('marks gray as neutral with no temperature', () => {
    const c = classifyColor('#777777');
    expect(c.isGray).toBe(true);
    expect(c.temperature).toBe('neutral');
    expect(c.saturation).toBe('neutral');
  });
});

describe('classifyColor: other axes', () => {
  it('orders lightness from very dark to very light', () => {
    expect(classifyColor('#0a0030').lightness).toBe('very dark');
    expect(classifyColor('#ff0000').lightness).toBe('medium');
    expect(classifyColor('#ffd6d6').lightness).toBe('very light');
  });
  it('separates saturation levels', () => {
    expect(classifyColor('#ff0000').saturation).toBe('vivid');
    expect(classifyColor('#9a8080').saturation).toBe('muted');
  });
  it('reads warm, cool and neutral temperatures', () => {
    expect(classifyColor('#ff6600').temperature).toBe('warm');
    expect(classifyColor('#0066ff').temperature).toBe('cool');
    expect(classifyColor('#33cc33').temperature).toBe('neutral');
  });
});

describe('contrastRatio', () => {
  it('white on black is 21:1', () => {
    expect(contrastRatio('#ffffff', '#000000')).toBeCloseTo(21, 5);
  });
  it('is 1:1 for identical colors', () => {
    expect(contrastRatio('#777777', '#777777')).toBeCloseTo(1, 5);
  });
  it('#777777 against white is about 4.48:1 and against black about 4.69:1', () => {
    expect(contrastRatio('#777777', '#ffffff')).toBeCloseTo(4.48, 2);
    expect(contrastRatio('#777777', '#000000')).toBeCloseTo(4.69, 2);
  });
  it('is symmetric', () => {
    expect(contrastRatio('#c93f38', '#ffffff')).toBeCloseTo(contrastRatio('#ffffff', '#c93f38'), 10);
  });
});

describe('describeContrast', () => {
  it('recommends the better side when it is enough for body text', () => {
    expect(describeContrast(5.1, 4.1)).toContain('white text on it has a contrast ratio of 5.1:1');
    expect(describeContrast(2, 9)).toContain('black text on it has a contrast ratio of 9.0:1');
  });
  it('says so when both sides pass', () => {
    expect(describeContrast(4.6, 4.7)).toContain('both white');
  });
  it('is honest when neither side reaches 4.5:1 (large text only)', () => {
    expect(describeContrast(3.4, 3.1)).toContain('large text');
  });
  it('is honest when neither side reaches 3:1 (decorative only)', () => {
    expect(describeContrast(2.5, 2.2)).toContain('decorative');
  });
});

describe('getTemplateIndex', () => {
  const slots: Slot[] = ['intro', 'compare', 'use'];

  it('is deterministic and case-insensitive', () => {
    expect(getTemplateIndex('#C93F38', 'intro')).toBe(getTemplateIndex('#c93f38', 'intro'));
  });

  it.each(slots)('stays in range and spreads evenly across all colors (%s)', (slot) => {
    const counts = new Array(TEMPLATE_COUNT).fill(0);
    for (const hex of ALL_HEXES) counts[getTemplateIndex(hex, slot)]++;
    const expected = ALL_HEXES.length / TEMPLATE_COUNT;
    for (const n of counts) {
      expect(n).toBeGreaterThan(expected * 0.85);
      expect(n).toBeLessThan(expected * 1.15);
    }
  });

  it('does not collapse near-identical hexes into one bucket', () => {
    const seen = new Set(['#000000', '#111111', '#222222', '#333333', '#444444', '#555555', '#666666', '#777777'].map((h) => getTemplateIndex(h, 'intro')));
    expect(seen.size).toBeGreaterThan(1);
  });
});

describe('sentence 1 for every color', () => {
  const intros = ALL_HEXES.map((hex) => ({ hex, c: classifyColor(hex), text: buildIntroSentence('Name', hex, classifyColor(hex)) }));

  it('has no undefined / NaN / empty parts', () => {
    for (const { text } of intros) {
      expect(text).not.toMatch(/undefined|NaN|null|\s{2,}/);
      expect(text.length).toBeGreaterThan(20);
    }
  });

  it('never describes a mid-tone gray with a hue or temperature', () => {
    const forbidden = /\b(red|orange|yellow|green|teal|cyan|blue|indigo|violet|purple|magenta|pink|brown|beige|tan|olive|warm|cool|reddish|bluish|undertone)\b/i;
    const grays = intros.filter(({ c }) => c.family === 'gray');
    expect(grays.length).toBeGreaterThan(100);
    for (const { text } of grays) expect(text).not.toMatch(forbidden);
  });

  it('calls near-white off-white and near-black near-black, and states a visible tint', () => {
    for (const { c, text } of intros) {
      if (c.family === 'off-white') {
        expect(text).toContain('off-white');
        expect(text).not.toMatch(/\bgray\b|undertone|warm|cool/);
        if (c.tint) expect(text).toContain(`${c.tint}-tinted`);
      }
      if (c.family === 'near-black') {
        expect(text).toContain('near-black');
        expect(text).not.toMatch(/\bgray\b|undertone|warm|cool/);
        if (c.tint) expect(text).toContain(`${c.tint}-tinted`);
      }
    }
    expect(intros.some(({ c }) => c.family === 'off-white' && c.tint)).toBe(true);
    expect(intros.some(({ c }) => c.family === 'near-black' && c.tint)).toBe(true);
  });

  it('never mentions temperature for a neutral-temperature color', () => {
    const neutrals = intros.filter(({ c }) => !c.isGray && c.temperature === 'neutral');
    expect(neutrals.length).toBeGreaterThan(100);
    for (const { text } of neutrals) expect(text).not.toMatch(/undertone|neutral|\bwarm\b|\bcool\b|side of the color wheel/);
  });

  it('writes "deep" instead of vivid/rich for very dark colors', () => {
    const deepOnes = intros.filter(({ c }) => !c.isGray && c.lightness === 'very dark' && ['vivid', 'rich'].includes(c.saturation));
    expect(deepOnes.length).toBeGreaterThan(20);
    for (const { text } of deepOnes) {
      expect(text).toContain('deep');
      expect(text).not.toMatch(/\b(vivid|rich)\b/);
    }
    expect(buildIntroSentence('Midnight', '#03012d', classifyColor('#03012d'))).toMatch(/deep/);
  });

  it('keeps any single sentence-1 classification under 5% of all pages', () => {
    const groups = new Map<string, number>();
    for (const { c } of intros) {
      const key = c.isGray ? `${c.family}|${c.family === 'gray' ? c.lightness : c.tint}` : `${c.family}|${c.lightness}|${c.saturation}|${c.temperature}`;
      groups.set(key, (groups.get(key) ?? 0) + 1);
    }
    expect(Math.max(...groups.values())).toBeLessThan(intros.length * 0.05);
  });
});

describe('describeDifferences', () => {
  it('returns nothing for practically identical colors', () => {
    expect(describeDifferences(classifyColor('#c93f38'), classifyColor('#c93f39'))).toEqual([]);
  });
  it('reports lighter / darker and never more than two points', () => {
    const out = describeDifferences(classifyColor('#ff9999'), classifyColor('#990000'));
    expect(out.length).toBeLessThanOrEqual(2);
    expect(out.join(' ')).toMatch(/lighter/);
  });
});

describe('buildMetaDescription', () => {
  it('keeps the HEX / RGB / HSL / palettes keywords within 160 characters', () => {
    const short = buildMetaDescription('Red (#FF0000) is a vivid, medium red with a warm undertone.');
    expect(short).toMatch(/HEX/);
    expect(short).toMatch(/RGB/);
    expect(short).toMatch(/HSL/);
    expect(short).toMatch(/palettes/);
    expect(short.length).toBeLessThanOrEqual(160);
  });
  it('never exceeds 160 characters, even for very long names', () => {
    expect(buildMetaDescription('x'.repeat(140)).length).toBeLessThanOrEqual(160);
  });
});

describe('hueToward', () => {
  it('names the hue you reach by turning each way', () => {
    expect(hueToward(29, 1)).toBe('orange');
    expect(hueToward(29, -1)).toBe('pink');
    expect(hueToward(150, 1)).toBe('cyan');
    expect(hueToward(150, -1)).toBe('yellow-green');
    expect(hueToward(355, 1)).toBe('red'); // wraps past 360
  });
});

describe('whole-site consistency (every color page)', () => {
  const texts = ALL_DESCRIPTIONS.map(({ c, d }) => ({ c, d, text: descriptionText(d), cmp: d.compare.before + d.compare.after }));

  it('reds never "lean toward" pink / purple / magenta; they get "cooler, with less orange"', () => {
    let seen = 0;
    for (const { d, cmp, c } of texts) {
      if (['red', 'rose-red'].includes(d.classification.family)) {
        expect(cmp, c.name).not.toMatch(/toward (pink|purple|magenta)/);
        if (/cooler, with less orange/.test(cmp)) seen++;
      }
    }
    expect(seen).toBeGreaterThan(10);
  });

  it('never says a color leans toward its own family', () => {
    for (const { d, cmp, c } of texts) {
      const m = cmp.match(/leans (?:slightly )?more toward ([a-z-]+)/);
      if (m) expect(m[1], c.name).not.toBe(d.classification.family);
    }
  });

  it('never writes a direction-less hue difference', () => {
    for (const { text } of texts) expect(text).not.toMatch(/different hue/);
  });

  it('never contradicts sentence 1 in sentence 2 (soft/muted vs "more vivid", etc.)', () => {
    for (const { d, cmp, c } of texts) {
      const k = d.classification;
      if (['muted', 'soft', 'neutral'].includes(k.saturation)) expect(cmp, c.name).not.toMatch(/more vivid/);
      if (['rich', 'vivid'].includes(k.saturation)) expect(cmp, c.name).not.toMatch(/more muted/);
      if (k.family === 'near-black' || k.family === 'black' || k.lightness === 'very dark') expect(cmp, c.name).not.toMatch(/lighter/);
      if (k.family === 'off-white' || k.family === 'white' || k.lightness === 'very light') expect(cmp, c.name).not.toMatch(/darker/);
    }
  });

  it('every page has a use suggestion and a contrast figure in sentence 3', () => {
    for (const { d, text, c } of texts) {
      expect(d.use, c.name).toContain(getUse(d.classification));
      expect(d.use, c.name).toMatch(/\d+\.\d:1/);
      expect(text).not.toMatch(/undefined|NaN|null/);
    }
  });

  it('sentence 3 mentions the use for a vivid and for an off-white color', () => {
    expect(buildUseSentence('#ff0000', classifyColor('#ff0000'))).toMatch(/buttons/);
    expect(buildUseSentence('#fffff0', classifyColor('#fffff0'))).toMatch(/backgrounds/);
  });

  it('describeDifferences itself drops "more vivid" for a soft color', () => {
    const soft = classifyColor('#b0a090'); // soft/muted
    const vivid = classifyColor('#9a8f86');
    expect(['muted', 'soft']).toContain(soft.saturation);
    expect(describeDifferences({ ...soft, c: 0.2 }, { ...vivid, c: 0.01 }).join(' ')).not.toMatch(/more vivid/);
  });
});
