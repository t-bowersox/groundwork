#!/usr/bin/env node
/**
 * Snapshots Modern Web Guidance and reports what changed since the committed snapshot.
 *
 *   node scripts/mwg-snapshot.mjs [--out .mwg-review]
 *
 * Writes into the out folder (gitignored):
 *   snapshot.json  the new snapshot, to replace .github/mwg/snapshot.json when the review is merged
 *   changes.json   { added, changed, removed } guide ids, plus the CLI version
 *   scan.json      `legacy-scan` findings for this repository
 * and, under GitHub Actions, sets the step outputs `changed` (true/false) and `summary`.
 *
 * A guide counts as changed when its listed description or its retrieved text changes. Guides
 * the CLI gates (volatile or origin-trial features) return no text, so only their listing is tracked.
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { closeSync, existsSync, openSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const committed = join(root, '.github', 'mwg', 'snapshot.json');
const { values } = parseArgs({ options: { out: { type: 'string', default: '.mwg-review' } } });
const out = resolve(root, values.out);

await mkdir(out, { recursive: true });
/**
 * Runs the CLI with stdout going straight to a file: when stdout is a pipe it saves long output
 * elsewhere and prints a pointer instead. It also exits non-zero when some requested guides are
 * gated, so the status is not trusted; an empty result is.
 */
const mwg = async (...args) => {
  const file = join(out, `cli-${args[0].replace(/\W/g, '')}.out`);
  const fd = openSync(file, 'w');
  try {
    spawnSync('npx', ['-y', 'modern-web-guidance@latest', ...args], {
      cwd: root,
      stdio: ['ignore', fd, 'ignore'], // stderr carries update notices and gate warnings
    });
  } finally {
    closeSync(fd);
  }
  const result = await readFile(file, 'utf8');
  await rm(file);
  if (!result.trim()) throw new Error(`modern-web-guidance ${args[0]} printed nothing`);
  return result;
};
const sha = (text) => createHash('sha256').update(text).digest('hex').slice(0, 16);

const cli = (await mwg('--version')).trim();
const listed = JSON.parse(await mwg('list'));
const text = await mwg('retrieve', listed.map((guide) => guide.id).join(','));

// The retrieved text is one section per guide, each opened by "--- Guide for <id> ---".
const sections = new Map();
const parts = text.split(/^--- Guide for (\S+) ---$/m); // [preamble, id, body, id, body, …]
for (let i = 1; i < parts.length; i += 2) sections.set(parts[i], parts[i + 1].trim());

const guides = Object.fromEntries(listed
  .map(({ id, description }) => [id, {
    description: sha(description),
    content: sections.has(id) ? sha(sections.get(id)) : null,
  }])
  .sort(([a], [b]) => a.localeCompare(b)));
const snapshot = { cli, guides };

const previous = existsSync(committed) ? JSON.parse(await readFile(committed, 'utf8')).guides : {};
const changes = {
  cli,
  added: Object.keys(guides).filter((id) => !(id in previous)),
  changed: Object.keys(guides).filter((id) => id in previous
    && (previous[id].description !== guides[id].description || previous[id].content !== guides[id].content)),
  removed: Object.keys(previous).filter((id) => !(id in guides)),
};

const scan = JSON.parse(await mwg('legacy-scan', '.', '--json', '--include-docs-and-tests'));

await writeFile(join(out, 'snapshot.json'), `${JSON.stringify(snapshot, null, 2)}\n`);
await writeFile(join(out, 'changes.json'), `${JSON.stringify(changes, null, 2)}\n`);
await writeFile(join(out, 'scan.json'), `${JSON.stringify(scan, null, 2)}\n`);

const count = changes.added.length + changes.changed.length + changes.removed.length;
const summary = `Modern Web Guidance ${cli}: ${listed.length} guides; ${changes.added.length} added, `
  + `${changes.changed.length} changed, ${changes.removed.length} removed. Legacy scan: ${scan.totalFindings} finding(s).`;
console.log(summary);
for (const kind of ['added', 'changed', 'removed']) if (changes[kind].length) console.log(`  ${kind}: ${changes[kind].join(', ')}`);

if (process.env.GITHUB_OUTPUT) {
  await appendFile(process.env.GITHUB_OUTPUT, `changed=${count > 0 || scan.totalFindings > 0}\nsummary=${summary}\n`);
}
