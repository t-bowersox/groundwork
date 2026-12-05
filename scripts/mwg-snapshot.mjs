#!/usr/bin/env node
/**
 * Snapshots Modern Web Guidance and reports what changed since the committed snapshot.
 *
 *   node scripts/mwg-snapshot.mjs [--out .mwg-review]
 *
 * Writes into the out folder (gitignored):
 *   snapshot.json  the new snapshot, to replace .github/mwg/snapshot.json when the review is merged
 *   changes.json   { added, changed, removed } guide ids, and the scan findings not seen before
 *   scan.json      every `legacy-scan` finding for this repository (dist/ included)
 * and, under GitHub Actions, sets the step outputs `changed` (true/false) and `summary`.
 *
 * A guide counts as changed when its listed description or its retrieved text changes. Guides
 * the CLI gates (volatile or origin-trial features) return no text, so only their listing is
 * tracked; each must be named in a gate notice, or the run fails rather than record a gap.
 * Scan findings are fingerprinted, so a finding already in the snapshot never triggers again.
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
 * Runs the CLI with stdout and stderr going straight to files: when stdout is a pipe the CLI
 * saves long output elsewhere and prints a pointer instead. It exits non-zero whenever a requested
 * guide is gated, so callers judge the result by its content, not the status.
 */
let calls = 0;
const mwg = async (...args) => {
  const base = join(out, `cli-${(calls += 1)}-${args[0].replace(/\W/g, '')}`); // unique: calls can overlap
  const fds = [openSync(`${base}.out`, 'w'), openSync(`${base}.err`, 'w')];
  let run;
  try {
    run = spawnSync('npx', ['-y', 'modern-web-guidance@latest', ...args], { cwd: root, stdio: ['ignore', ...fds] });
  } finally {
    fds.forEach(closeSync);
  }
  const [stdout, stderr] = await Promise.all([readFile(`${base}.out`, 'utf8'), readFile(`${base}.err`, 'utf8')]);
  await Promise.all([rm(`${base}.out`), rm(`${base}.err`)]);
  if (run.error) throw run.error;
  if (!stdout.trim()) throw new Error(`modern-web-guidance ${args[0]} printed nothing (exit ${run.status}):\n${stderr}`);
  return { stdout, stderr, status: run.status };
};
const sha = (text) => createHash('sha256').update(text).digest('hex').slice(0, 16);

const cli = (await mwg('--version')).stdout.trim();
const listed = JSON.parse((await mwg('list')).stdout);
const retrieved = await mwg('retrieve', listed.map((guide) => guide.id).join(','));
if (/Retrieve failed/i.test(retrieved.stderr)) {
  throw new Error(`modern-web-guidance could not retrieve every guide:\n${retrieved.stderr}`);
}

// The retrieved text is one section per guide, each opened by "--- Guide for <id> ---".
const sections = new Map();
const parts = retrieved.stdout.split(/^--- Guide for (\S+) ---$/m); // [preamble, id, body, id, body, …]
for (let i = 1; i < parts.length; i += 2) sections.set(parts[i], parts[i + 1].trim());

// A guide without text must be one the CLI says it gated; anything else is a failed retrieval.
const gated = new Set([...retrieved.stderr.matchAll(/Guide `([^`]+)` covers/g)].map((m) => m[1]));
const unexplained = listed.map(({ id }) => id).filter((id) => !sections.has(id) && !gated.has(id));
if (unexplained.length) {
  throw new Error(`No text and no gate notice for: ${unexplained.join(', ')}. Not recording an incomplete snapshot.`);
}

const guides = Object.fromEntries(listed
  .map(({ id, description }) => [id, {
    description: sha(description),
    content: sections.has(id) ? sha(sections.get(id)) : null,
  }])
  .sort(([a], [b]) => a.localeCompare(b)));

// legacy-scan treats dist/ as build output and skips it, but here dist/ is the source: scan it too.
const scans = await Promise.all([
  mwg('legacy-scan', '.', '--json', '--include-docs-and-tests'),
  mwg('legacy-scan', 'dist', '--json'),
].map(async (run) => JSON.parse((await run).stdout)));
const findings = new Map();
for (const scan of scans) {
  for (const guide of scan.guides) {
    for (const rule of guide.rules) {
      for (const finding of rule.findings) {
        const file = finding.file.replace(/^\.\//, '');
        const key = sha([guide.guideId, rule.ruleId, file, finding.lineContent.trim()].join('\n'));
        findings.set(key, { key, guide: guide.guideId, rule: rule.ruleId, summary: rule.summary, file, line: finding.line, message: finding.message });
      }
    }
  }
}

const snapshot = { cli, guides, scan: [...findings.keys()].sort() };
const before = existsSync(committed) ? JSON.parse(await readFile(committed, 'utf8')) : {};
const previous = before.guides ?? {};
const seen = new Set(before.scan ?? []);
const changes = {
  cli,
  added: Object.keys(guides).filter((id) => !(id in previous)),
  changed: Object.keys(guides).filter((id) => id in previous
    && (previous[id].description !== guides[id].description || previous[id].content !== guides[id].content)),
  removed: Object.keys(previous).filter((id) => !(id in guides)),
  newFindings: [...findings.values()].filter((finding) => !seen.has(finding.key)),
};

await writeFile(join(out, 'snapshot.json'), `${JSON.stringify(snapshot, null, 2)}\n`);
await writeFile(join(out, 'changes.json'), `${JSON.stringify(changes, null, 2)}\n`);
await writeFile(join(out, 'scan.json'), `${JSON.stringify([...findings.values()], null, 2)}\n`);

const guideChanges = changes.added.length + changes.changed.length + changes.removed.length;
const summary = `Modern Web Guidance ${cli}: ${listed.length} guides (${gated.size} gated); `
  + `${changes.added.length} added, ${changes.changed.length} changed, ${changes.removed.length} removed. `
  + `Legacy scan: ${findings.size} finding(s), ${changes.newFindings.length} new.`;
console.log(summary);
for (const kind of ['added', 'changed', 'removed']) if (changes[kind].length) console.log(`  ${kind}: ${changes[kind].join(', ')}`);
for (const finding of changes.newFindings) console.log(`  new finding: ${finding.file}:${finding.line} ${finding.rule}`);

if (process.env.GITHUB_OUTPUT) {
  await appendFile(process.env.GITHUB_OUTPUT, `changed=${guideChanges > 0 || changes.newFindings.length > 0}\nsummary=${summary}\n`);
}
