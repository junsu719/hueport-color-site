import { getColorFamily, type ColorFamily } from './color-family';

export const ALPHABET = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];

/** Page for names that don't start with A–Z (digits, symbols, accented initials). */
export const NUMBER_BUCKET = '0-9';

/** How a page's initial reads in a sentence: "colors that start with ___". */
export function initialPhrase(letter: string): string {
  return letter === NUMBER_BUCKET ? 'a number or symbol' : letter;
}

/** Letter page a color belongs to. */
export function getLetter(name: string): string {
  return /^[a-z]/i.test(name) ? name[0].toUpperCase() : NUMBER_BUCKET;
}

// Strips accents, spaces and punctuation: "Döner Kebab" -> "donerkebab", "M. Bison" -> "mbison".
function sortKey(name: string): string {
  return name
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

export interface LetterGroup<T> {
  /** Display label, e.g. "La" */
  label: string;
  /** In-page anchor, e.g. "la" */
  id: string;
  colors: T[];
}

export function groupByPrefix<T extends { name: string }>(colors: T[]): LetterGroup<T>[] {
  const sorted = colors
    .map((color) => ({ color, key: sortKey(color.name) }))
    .sort((a, b) => a.key.localeCompare(b.key) || a.color.name.localeCompare(b.color.name));

  const groups = new Map<string, T[]>();
  for (const { color, key } of sorted) {
    const id = key.slice(0, 2);
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id)!.push(color);
  }

  return [...groups].map(([id, members]) => ({
    id,
    label: id.charAt(0).toUpperCase() + id.slice(1),
    colors: members,
  }));
}

export interface FamilyCount {
  family: ColorFamily;
  count: number;
}

/** Families present in the list, largest first. */
export function countFamilies(colors: Array<{ hex: string }>): FamilyCount[] {
  const counts = new Map<ColorFamily, number>();
  for (const { hex } of colors) {
    const family = getColorFamily(hex);
    counts.set(family, (counts.get(family) ?? 0) + 1);
  }
  return [...counts]
    .map(([family, count]) => ({ family, count }))
    .sort((a, b) => b.count - a.count || a.family.localeCompare(b.family));
}

export function joinNames(names: string[]): string {
  if (names.length < 2) return names.join('');
  return `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** One sentence (without the final period) naming the largest color family, or families if tied. */
export function describeTopFamilies(families: FamilyCount[], total: number): string {
  const [first, second] = families;
  const tied = families.filter((f) => f.count === first.count);
  if (tied.length > 1) {
    return `${capitalize(joinNames(tied.map((f) => f.family)))} tie as the largest color families, with ${first.count} each`;
  }
  const share = Math.round((first.count / total) * 100);
  const lead = `${capitalize(first.family)} are the largest color family (${first.count} of ${total}, or ${share}%)`;
  return second ? `${lead}, followed by ${second.family} (${second.count})` : lead;
}

export function getLetterTitle(letter: string, total: number): string {
  if (letter === NUMBER_BUCKET) return 'Colors That Start With Numbers or Symbols | HuePort';
  const title = `Colors That Start With ${letter} — ${total} Color Names & Hex Codes`;
  const branded = `${title} | HuePort`;
  return branded.length <= 65 ? branded : title;
}

export function getLetterDescription(
  letter: string,
  total: number,
  featured: string[],
  groupLabels: string[],
): string {
  const range = featured.length >= 2 ? `, from ${featured[0]} to ${featured[1]}` : '';
  const jump = groupLabels.length ? ` Jump to ${groupLabels.join(', ')}.` : '';
  return `See all ${total} colors that start with ${initialPhrase(letter)}${range} — with color swatches, hex codes, and RGB values.${jump}`;
}

export function getLetterIntro(
  letter: string,
  colors: Array<{ name: string; hex: string }>,
  featured: string[],
): string {
  const total = colors.length;
  const familySentence = describeTopFamilies(countFamilies(colors), total);
  const examples = featured.slice(0, 3);
  const familiar = examples.length ? `, with familiar names such as ${joinNames(examples)}` : '';
  const biggest = groupByPrefix(colors).sort((a, b) => b.colors.length - a.colors.length)[0];

  const swatchHint = 'tap any swatch to get its HEX, RGB, HSL and CMYK values.';
  const closing =
    letter === NUMBER_BUCKET
      ? `T${swatchHint.slice(1)}`
      : `The biggest two-letter group is ${biggest.label}, with ${biggest.colors.length} names; ${swatchHint}`;

  return [
    `There are ${total} named colors that start with ${initialPhrase(letter)}.`,
    `${familySentence}${familiar}.`,
    closing,
  ].join(' ');
}
