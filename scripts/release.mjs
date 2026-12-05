#!/usr/bin/env node
/**
 * Prepares a release: sets one version everywhere it appears, then regenerates the
 * design system's preview files.
 *
 *   node scripts/release.mjs 2.1.0
 *
 * Updates .claude-plugin/plugin.json, dist/index.js, the /vendor/groundwork/<version>/ paths
 * in the docs and example. CHANGELOG.md needs a "## 2.1.0" section; a "## Unreleased" section
 * is renamed to it.
 * Then commit, and tag with `claude plugin tag --push` (or `git tag groundwork--v2.1.0`).
 */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { execFileSync } from 'node:child_process';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const next = process.argv[2];
if (!/^\d+\.\d+\.\d+$/.test(next ?? '')) {
  console.error('Usage: node scripts/release.mjs <major.minor.patch>');
  process.exit(1);
}

const manifestPath = join(root, '.claude-plugin', 'plugin.json');
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
const current = manifest.version;
if (current === next) {
  console.error(`Already at ${next}.`);
  process.exit(1);
}

const changelogPath = join(root, 'CHANGELOG.md');
const changelog = await readFile(changelogPath, 'utf8');
const hasSection = new RegExp(`^## ${next.replaceAll('.', '\\.')}\\b`, 'm').test(changelog);
const unreleased = /^## Unreleased[ \t]*$/m;
if (!hasSection && !unreleased.test(changelog)) {
  console.error(`CHANGELOG.md has no "## ${next}" or "## Unreleased" section yet. Describe the release first.`);
  process.exit(1);
}
if (hasSection && unreleased.test(changelog)) {
  console.error(`CHANGELOG.md has both "## ${next}" and "## Unreleased". Merge them first.`);
  process.exit(1);
}

manifest.version = next;
await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
if (!hasSection) await writeFile(changelogPath, changelog.replace(unreleased, `## ${next}`));

const edits = [
  ['dist/index.js', [[`version: '${current}'`, `version: '${next}'`]]],
  ['design-system/README.md', [[`/vendor/groundwork/${current}/`, `/vendor/groundwork/${next}/`]]],
  ['README.md', [[`/vendor/groundwork/${current}/`, `/vendor/groundwork/${next}/`]]],
  ['examples/basic/index.html', [[`/vendor/groundwork/${current}/`, `/vendor/groundwork/${next}/`]]],
];
for (const [file, pairs] of edits) {
  const path = join(root, file);
  let text = await readFile(path, 'utf8');
  for (const [from, to] of pairs) text = text.replaceAll(from, to);
  await writeFile(path, text);
}

execFileSync(process.execPath, [join(root, 'scripts', 'sync-design-system.mjs')], { stdio: 'inherit' });
console.log(`\nGroundwork ${current} → ${next}. Next: run the tests, commit, then \`claude plugin tag --push\` (tag groundwork--v${next}).`);
