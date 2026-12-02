import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  classifyColor,
  contrastRatio,
  describeContrast,
  getTemplateIndex,
  buildIntroSentence,
  buildMetaDescription,
  describeDifferences,
  TEMPLATE_COUNT,
  type Slot,
} from '../src/lib/color-description';

// The whole named-color dataset the site is built from (devDependency-free: it is a runtime dependency).
const ALL_HEXES: string[] = JSON.parse(
  readFileSync('node_modules/color-name-list/dist/colornames.bestof.json', 'utf-8'),
).map((c: { hex: string }) => c.hex.toLowerCase());

describe('classifyColor: family', () => {
  const cases: Array<[string, string, string]> = [
    ['pure red', '#ff0000', 'red'],
    ['crimson', '#dc143c', 'red'],
    ['rose red', '#d81b60', 'rose-red'],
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
    ['light pink', '#ffc0cb', 'pink'],
    ['saddle brown', '#8b4513', 'brown'],
    ['beige', '#f5f5dc', 'beige'],
    ['tan', '#d2b48c', 'tan'],
    ['mid gray', '#777777', 'gray'],
    ['pure white', '#ffffff', 'gray'],
    ['pure black', '#000000', 'gray'],
    ['near white', '#fafafa', 'gray'],
    ['near black', '#0a0a0a', 'gray'],
  ];
  it.each(cases)('%s (%s) -> %s', (_label, hex, family) => {
    expect(classifyColor(hex).family).toBe(family);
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

  it('never describes a gray with a hue or temperature', () => {
    const forbidden = /\b(red|orange|yellow|green|teal|cyan|blue|indigo|violet|purple|magenta|pink|brown|beige|tan|olive|warm|cool|reddish|bluish|undertone)\b/i;
    const grays = intros.filter(({ c }) => c.isGray);
    expect(grays.length).toBeGreaterThan(100);
    for (const { text } of grays) expect(text).not.toMatch(forbidden);
  });

  it('keeps any single sentence-1 classification under 5% of all pages', () => {
    const groups = new Map<string, number>();
    for (const { c } of intros) {
      const key = c.isGray ? `gray|${c.lightness}` : `${c.family}|${c.lightness}|${c.saturation}|${c.temperature}`;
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
