#!/usr/bin/env node
/**
 * Snapshots Modern Web Guidance and its legacy-pattern scan of this repository, for the weekly
 * review (.github/workflows/mwg-review.yml). Two modes:
 *
 *   node scripts/mwg-snapshot.mjs [--out .mwg-review]
 *     Check: compares the guidance and the scan with .github/mwg/snapshot.json and writes, into
 *     the out folder (gitignored):
 *       current.json  this run's guide hashes and finding counts
 *       changes.json  guides added, changed or removed, and findings beyond the recorded counts
 *       scan.json     every current finding
 *     Under GitHub Actions it sets the step outputs `changed` (a review is needed), `prune`
 *     (a recorded finding is gone, so the record should shrink) and `summary`.
 *
 *   node scripts/mwg-snapshot.mjs --acknowledge .mwg-review/current.json
 *     Publish: re-scans the working tree (after the review's fixes) and writes
 *     .github/mwg/snapshot.json with the reviewed guide hashes and, for findings, only what was
 *     reviewed *and* is still present. Fixed findings drop out, so they count as new if they
 *     return; findings a review introduced aren't recorded, so the next run reviews them.
 *
 * Guides the CLI gates (volatile or origin-trial features) return no text, so only their listing
 * is tracked; each must be named in a gate notice, or the run fails rather than record a gap.
 * Findings are counted per (guide, rule, file, line text), so moving a line doesn't trigger a
 * review but adding another identical one does.
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { closeSync, existsSync, openSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const committedPath = join(root, '.github', 'mwg', 'snapshot.json');
const { values } = parseArgs({
  options: {
    out: { type: 'string', default: '.mwg-review' },
    acknowledge: { type: 'string' },
  },
});
const out = resolve(root, values.out);
await mkdir(out, { recursive: true });

/**
 * Runs the CLI with stdout and stderr going straight to files: when stdout is a pipe the CLI
 * saves long output elsewhere and prints a pointer instead. Each call gets its own files, as
 * calls can overlap.
 */
let calls = 0;
const mwg = async (...args) => {
  const base = join(out, `cli-${(calls += 1)}-${args[0].replace(/\W/g, '')}`);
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

/** Guide hashes. `retrieve` exits non-zero whenever a guide is gated, so it's judged by content. */
const snapshotGuides = async () => {
  const cli = (await mwg('--version')).stdout.trim();
  const listed = JSON.parse((await mwg('list')).stdout);
  const retrieved = await mwg('retrieve', listed.map((guide) => guide.id).join(','));
  if (/Retrieve failed/i.test(retrieved.stderr)) {
    throw new Error(`modern-web-guidance could not retrieve every guide:\n${retrieved.stderr}`);
  }
  const sections = new Map();
  const parts = retrieved.stdout.split(/^--- Guide for (\S+) ---$/m); // [preamble, id, body, id, body, …]
  for (let i = 1; i < parts.length; i += 2) sections.set(parts[i], parts[i + 1].trim());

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
  return { cli, guides, gated: gated.size };
};

/**
 * Every finding, with repository-relative paths, grouped by fingerprint. legacy-scan treats dist/
 * as build output and skips it, but here dist/ is the source, so it's scanned on its own; that
 * scan reports paths relative to dist/. A scan that fails exits non-zero with an `error` field.
 */
const scanFindings = async () => {
  const targets = [
    { args: ['.', '--json', '--include-docs-and-tests'], prefix: '' },
    { args: ['dist', '--json'], prefix: 'dist/' },
  ];
  const groups = new Map(); // key → { key, guide, rule, summary, file, lineContent, message, lines }
  for (const { args, prefix } of targets) {
    const run = await mwg('legacy-scan', ...args);
    let scan;
    try {
      scan = JSON.parse(run.stdout);
    } catch {
      throw new Error(`legacy-scan ${args[0]} printed no JSON (exit ${run.status}):\n${run.stderr}`);
    }
    if (run.status !== 0 || scan.error) {
      throw new Error(`legacy-scan ${args[0]} failed (exit ${run.status}): ${scan.error ?? run.stderr}`);
    }
    for (const guide of scan.guides) {
      for (const rule of guide.rules) {
        for (const finding of rule.findings) {
          const file = prefix + finding.file.replace(/^\.\//, '');
          const lineContent = finding.lineContent.trim();
          const key = sha([guide.guideId, rule.ruleId, file, lineContent].join('\n'));
          const group = groups.get(key)
            ?? { key, guide: guide.guideId, rule: rule.ruleId, summary: rule.summary, file, lineContent, message: finding.message, lines: [] };
          group.lines.push(finding.line);
          groups.set(key, group);
        }
      }
    }
  }
  return groups;
};
const countsOf = (groups) => Object.fromEntries([...groups].map(([key, group]) => [key, group.lines.length]).sort());
const sum = (counts) => Object.values(counts).reduce((a, b) => a + b, 0);

if (values.acknowledge) {
  // Publish: record the reviewed guidance, and the reviewed findings that survived the review.
  const reviewed = JSON.parse(await readFile(resolve(values.acknowledge), 'utf8'));
  const now = countsOf(await scanFindings());
  const scan = Object.fromEntries(Object.entries(reviewed.scan)
    .map(([key, count]) => [key, Math.min(count, now[key] ?? 0)])
    .filter(([, count]) => count > 0));
  await writeFile(committedPath, `${JSON.stringify({ cli: reviewed.cli, guides: reviewed.guides, scan }, null, 2)}\n`);
  console.log(`Recorded ${Object.keys(reviewed.guides).length} guides and ${sum(scan)} reviewed finding(s); `
    + `${sum(reviewed.scan) - sum(scan)} no longer present.`);
} else {
  // Check: what's new since the committed snapshot?
  const { cli, guides, gated } = await snapshotGuides();
  const groups = await scanFindings();
  const counts = countsOf(groups);
  const committed = existsSync(committedPath) ? JSON.parse(await readFile(committedPath, 'utf8')) : {};
  const previous = committed.guides ?? {};
  const recorded = committed.scan ?? {};

  const changes = {
    cli,
    added: Object.keys(guides).filter((id) => !(id in previous)),
    changed: Object.keys(guides).filter((id) => id in previous
      && (previous[id].description !== guides[id].description || previous[id].content !== guides[id].content)),
    removed: Object.keys(previous).filter((id) => !(id in guides)),
    // A fingerprint is new when it occurs more often than recorded; all its lines are listed.
    newFindings: [...groups.values()]
      .filter((group) => group.lines.length > (recorded[group.key] ?? 0))
      .map((group) => ({ ...group, recorded: recorded[group.key] ?? 0 })),
  };
  const prune = Object.entries(recorded).some(([key, count]) => (counts[key] ?? 0) < count);

  await writeFile(join(out, 'current.json'), `${JSON.stringify({ cli, guides, scan: counts }, null, 2)}\n`);
  await writeFile(join(out, 'changes.json'), `${JSON.stringify(changes, null, 2)}\n`);
  await writeFile(join(out, 'scan.json'), `${JSON.stringify([...groups.values()], null, 2)}\n`);

  const guideChanges = changes.added.length + changes.changed.length + changes.removed.length;
  const summary = `Modern Web Guidance ${cli}: ${Object.keys(guides).length} guides (${gated} gated); `
    + `${changes.added.length} added, ${changes.changed.length} changed, ${changes.removed.length} removed. `
    + `Legacy scan: ${sum(counts)} finding(s), ${changes.newFindings.length} new.`;
  console.log(summary);
  for (const kind of ['added', 'changed', 'removed']) if (changes[kind].length) console.log(`  ${kind}: ${changes[kind].join(', ')}`);
  for (const f of changes.newFindings) console.log(`  new finding: ${f.file}:${f.lines.join(',')} ${f.rule} (recorded ${f.recorded}, now ${f.lines.length})`);
  if (prune) console.log('  some recorded findings are gone: the snapshot can be pruned');

  if (process.env.GITHUB_OUTPUT) {
    await appendFile(process.env.GITHUB_OUTPUT,
      `changed=${guideChanges > 0 || changes.newFindings.length > 0}\nprune=${prune}\nsummary=${summary}\n`);
  }
}
