// Report-only: samples + duplicate statistics for color descriptions. Usage: node scripts/description-stats.mjs [name...]
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  describeColor, prepareCommonColors, descriptionText, buildMetaDescription,
} from '../src/lib/color-description.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const index = JSON.parse(readFileSync(join(root, 'data/colors/search-index.json'), 'utf-8'));
const featured = Object.values(JSON.parse(readFileSync(join(root, 'src/data/featured-by-letter.json'), 'utf-8'))).flat();
const byName = new Map(index.map((e) => [e.name, e]));
const common = prepareCommonColors(featured.map((n) => byName.get(n)));

const all = index.map((e) => ({ e, d: describeColor(e.name, e.hex, e.slug, common) }));
const bad = all.filter(({ d }) => /undefined|NaN|null|different hue/.test(descriptionText(d)) || !d.intro || !d.use);
console.log(`pages: ${all.length}, bad: ${bad.length}`);
const longMeta = all.filter(({ d }) => buildMetaDescription(d.intro).length > 160);
console.log(`meta >160: ${longMeta.length}`);

const groups = new Map();
for (const { d } of all) {
  const c = d.classification;
  const key = c.isGray ? `${c.family}|${c.family === 'gray' ? c.lightness : c.tint}` : `${c.family}|${c.lightness}|${c.saturation}|${c.temperature}`;
  groups.set(key, (groups.get(key) ?? 0) + 1);
}
const sorted = [...groups.entries()].sort((a, b) => b[1] - a[1]);
console.log(`distinct sentence-1 classifications: ${groups.size}; largest: ${sorted[0][0]} = ${sorted[0][1]} (${(100 * sorted[0][1] / all.length).toFixed(1)}%)`);
console.log('top 5:', sorted.slice(0, 5).map(([k, v]) => `${k}=${v}`).join(' ; '));
const singletons = sorted.filter(([, v]) => v === 1).length;
console.log(`groups of size 1: ${singletons}; colors sharing a classification with another: ${all.length - singletons}`);
const full = new Map();
for (const { d } of all) { const t = descriptionText(d).replace(/^.*?\) /, ''); full.set(t, (full.get(t) ?? 0) + 1); }
console.log(`distinct sentences 2+3 combined (after stripping name): ${full.size}`);

const want = process.argv.slice(2);
const picks = want.length ? want : [];
for (const n of picks) {
  const x = all.find(({ e }) => e.name === n);
  console.log(x ? `\n[${n}] ${descriptionText(x.d)}` : `\n[${n}] NOT FOUND`);
}
