import { hexToHsl } from './color-math';

export type ColorFamily =
  | 'reds'
  | 'oranges'
  | 'browns'
  | 'yellows'
  | 'greens'
  | 'teals'
  | 'blues'
  | 'purples'
  | 'pinks'
  | 'neutrals';

/** Buckets a color into a broad family using its HSL hue, saturation and lightness. */
export function getColorFamily(hex: string): ColorFamily {
  const { h, s, l } = hexToHsl(hex);

  // Near-black, near-white and washed-out colors read as neutral whatever their hue says.
  if (l <= 10 || l >= 95 || s <= 12) return 'neutrals';

  if (h < 15 || h >= 345) return l >= 70 ? 'pinks' : 'reds';
  if (h < 45) return l < 45 || (s < 55 && l < 75) ? 'browns' : 'oranges';
  if (h < 65) return l < 35 ? 'greens' : 'yellows';
  if (h < 165) return 'greens';
  if (h < 195) return 'teals';
  if (h < 255) return 'blues';
  if (h < 315) return 'purples';
  return 'pinks';
}
