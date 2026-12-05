#!/usr/bin/env node
/**
 * Checks Groundwork's colour pairs, with your overrides applied, against WCAG 2.x contrast.
 *
 *   node contrast.mjs [your.css …]
 *
 * Starts from Groundwork's tokens (design-system/tokens.json), then applies every
 * `--token: light-dark(#light, #dark)` or `--token: #hex` it finds in the CSS files you pass
 * (your re-theme). Prints each pair's ratio in light and dark, and exits 1 if any falls short.
 * Only hex values are read; a token set any other way is reported as not checked.
 */
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const tokens = JSON.parse(await readFile(join(root, 'design-system', 'tokens.json'), 'utf8'));

// name -> { light, dark }
const colours = new Map();
for (const t of tokens.color.tokens) colours.set(t.name, { ...t.value });
const resolve = (name, theme, seen = new Set()) => {
  const v = colours.get(name)?.[theme];
  if (!v) return null;
  const alias = v.match(/^\{(.+)\}$/) ?? v.match(/^var\(--(.+)\)$/);
  if (alias) return seen.has(alias[1]) ? null : resolve(alias[1], theme, seen.add(alias[1]));
  return /^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(v) ? v : null;
};

const skipped = new Set();
for (const file of process.argv.slice(2)) {
  const css = await readFile(file, 'utf8');
  for (const [, name, value] of css.matchAll(/--([\w-]+)\s*:\s*([^;}]+)[;}]/g)) {
    if (!colours.has(name)) continue;
    const v = value.trim();
    const ld = v.match(/^light-dark\(\s*([^,]+?)\s*,\s*([^)]+?)\s*\)$/);
    const pick = (x) => (x.match(/^var\(--([\w-]+)\)$/) ? `{${x.match(/^var\(--([\w-]+)\)$/)[1]}}` : x);
    if (ld) colours.set(name, { light: pick(ld[1]), dark: pick(ld[2]) });
    else if (/^#[0-9a-f]{3,6}$/i.test(v) || /^var\(--[\w-]+\)$/.test(v)) colours.set(name, { light: pick(v), dark: pick(v) });
    else skipped.add(`--${name}: ${v}`);
  }
}

const channel = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const luminance = (hex) => {
  let h = hex.slice(1);
  if (h.length === 3) h = [...h].map((c) => c + c).join('');
  const [r, g, b] = [0, 2, 4].map((i) => channel(parseInt(h.slice(i, i + 2), 16) / 255));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

// [foreground, background, minimum, what it is]
const PAIRS = [
  ['ink', 'canvas', 4.5, 'body text'], ['ink', 'surface', 4.5, 'text on cards and inputs'], ['ink', 'surface-sunken', 4.5, 'text in wells and table headers'],
  ['ink-muted', 'canvas', 4.5, 'secondary text'], ['ink-muted', 'surface', 4.5, 'hints on cards'], ['ink-muted', 'surface-sunken', 4.5, 'table header labels'],
  ['accent', 'canvas', 4.5, 'links'], ['accent', 'surface', 4.5, 'links on cards'], ['accent', 'accent-subtle', 4.5, 'current nav item'],
  ['on-accent', 'accent', 4.5, 'primary button text'], ['on-accent', 'accent-hover', 4.5, 'primary button hover'],
  ['on-danger', 'danger', 4.5, 'danger button text'],
  ['line-strong', 'surface', 3, 'control borders'], ['line-strong', 'canvas', 3, 'control borders on the page'],
  ['focus-ring', 'canvas', 3, 'focus ring'], ['focus-ring', 'surface', 3, 'focus ring on cards'],
  ['info', 'info-subtle', 4.5, 'info notice lead'], ['success', 'success-subtle', 4.5, 'success notice lead'],
  ['warning', 'warning-subtle', 4.5, 'warning notice lead'], ['danger', 'danger-subtle', 4.5, 'danger notice lead'],
  ['danger', 'surface', 4.5, 'error text'], ['success', 'surface', 3, 'meter fill'], ['accent', 'surface-sunken', 3, 'progress fill on its track'],
];

let failures = 0;
const rows = [];
for (const [fg, bg, min, what] of PAIRS) {
  for (const theme of ['light', 'dark']) {
    const a = resolve(fg, theme), b = resolve(bg, theme);
    if (!a || !b) { rows.push(`  ?     ${theme.padEnd(5)}  ${fg} on ${bg}  (not a hex value; not checked)`); continue; }
    const r = ratio(a, b);
    const ok = r >= min;
    if (!ok) failures++;
    rows.push(`  ${ok ? 'pass' : 'FAIL'}  ${theme.padEnd(5)}  ${r.toFixed(2).padStart(5)}:1  needs ${min}:1  ${fg} on ${bg} (${what})`);
  }
}
console.log(rows.join('\n'));
for (const s of skipped) console.log(`  not checked: ${s}`);
console.log(`\nContrast: ${failures ? `${failures} pair${failures === 1 ? '' : 's'} below WCAG AA` : 'every pair meets WCAG AA'} in light and dark.`);
process.exit(failures ? 1 : 0);
