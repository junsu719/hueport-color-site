import { describe, it, expect } from 'vitest';
import { getColorFamily } from '../src/lib/color-family';
import { getLetter, getLetterTitle, groupByPrefix, describeTopFamilies } from '../src/lib/letters';

describe('getColorFamily', () => {
  it.each([
    ['#ff0000', 'reds'],
    ['#ffc0cb', 'pinks'],
    ['#ffa500', 'oranges'],
    ['#8b4513', 'browns'],
    ['#ffff00', 'yellows'],
    ['#00ff00', 'greens'],
    ['#008080', 'teals'],
    ['#0000ff', 'blues'],
    ['#800080', 'purples'],
    ['#808080', 'neutrals'],
    ['#fefefe', 'neutrals'],
    ['#050000', 'neutrals'],
  ])('classifies %s as %s', (hex, family) => {
    expect(getColorFamily(hex)).toBe(family);
  });
});

describe('letter pages', () => {
  it('sends names that do not start with A-Z to the 0-9 page', () => {
    expect(getLetter('lime')).toBe('L');
    expect(getLetter('100 Mph')).toBe('0-9');
    expect(getLetter('À l’Orange')).toBe('0-9');
  });

  it('groups by the first two letters, ignoring accents, spaces and punctuation', () => {
    const groups = groupByPrefix(
      ['Döner Kebab', 'Dolly', 'Daisy', 'D. Dot'].map((name) => ({ name })),
    );
    expect(groups.map((g) => [g.label, g.id, g.colors.map((c) => c.name)])).toEqual([
      ['Da', 'da', ['Daisy']],
      ['Dd', 'dd', ['D. Dot']],
      ['Do', 'do', ['Dolly', 'Döner Kebab']],
    ]);
  });

  it('drops the brand suffix only when the title would exceed 65 characters', () => {
    expect(getLetterTitle('L', 215)).toBe(
      'Colors That Start With L — 215 Color Names & Hex Codes | HuePort',
    );
    expect(getLetterTitle('L', 12345)).not.toContain('HuePort');
  });

  it('reports tied families together', () => {
    expect(
      describeTopFamilies(
        [
          { family: 'blues', count: 2 },
          { family: 'greens', count: 2 },
        ],
        4,
      ),
    ).toBe('Blues and greens tie as the largest color families, with 2 each');
  });
});
