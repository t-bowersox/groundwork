#!/usr/bin/env node
/**
 * Builds tests/output/device-check.html: one self-contained page with every component and
 * form control, Groundwork's CSS and script inlined, and a bar that reports the screen width,
 * the colour scheme and anything that overflows. Open it on real phones and desktop browsers
 * before a release (publish it anywhere you can reach from the device).
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const template = await readFile(join(root, 'tests', 'device-check.template.html'), 'utf8');
const css = await readFile(join(root, 'dist', 'groundwork.css'), 'utf8');
const js = await readFile(join(root, 'design-system', 'components', 'bundle.js'), 'utf8');
await mkdir(join(root, 'tests', 'output'), { recursive: true });
const out = join(root, 'tests', 'output', 'device-check.html');
await writeFile(out, template.replace('/*GROUNDWORK_CSS*/', () => css).replace('/*GROUNDWORK_JS*/', () => js));
console.log(`wrote ${out.slice(root.length + 1)}`);
