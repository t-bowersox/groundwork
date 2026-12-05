#!/usr/bin/env node
/**
 * Builds the public site (GitHub Pages) into a folder:
 *
 *   index.html                    home page, built with the latest release
 *   favicon.svg, *.png            the site's icons, copied from site/
 *   v/<version>/index.html        what that release contains
 *   v/<version>/vendor/           that release's dist/
 *   v/<version>/components/*.html each component's live preview
 *   v/<version>/example/          examples/basic
 *   v/<version>/device-check.html the device check page
 *
 * Usage:
 *   node scripts/build-site.mjs --out _site --release 2.0.0=/path/to/checkout [--release …]
 * With no --release, this checkout is built as its plugin.json version (for a local preview).
 * Each release is read from its own checkout, so older releases keep their own previews.
 */
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const plugin = JSON.parse(await readFile(join(root, '.claude-plugin', 'plugin.json'), 'utf8'));
const repo = plugin.repository.replace(/\.git$/, '');

const { values } = parseArgs({
  options: {
    out: { type: 'string', default: '_site' },
    release: { type: 'string', multiple: true, default: [] },
  },
});

const parseVersion = (v) => v.split(/[.-]/).map((part) => (Number.isNaN(Number(part)) ? part : Number(part)));
const newestFirst = (a, b) => {
  const [x, y] = [parseVersion(a.version), parseVersion(b.version)];
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    if (x[i] === y[i]) continue;
    if (x[i] === undefined) return -1; // 2.0.0 is newer than 2.0.0-beta
    if (y[i] === undefined) return 1;
    return x[i] > y[i] ? -1 : 1;
  }
  return 0;
};

const releases = (values.release.length ? values.release : [`${plugin.version}=${root}`])
  .map((arg) => {
    const at = arg.indexOf('=');
    if (at < 1) throw new Error(`--release expects <version>=<directory>, got "${arg}"`);
    return { version: arg.slice(0, at), dir: resolve(arg.slice(at + 1)) };
  })
  .sort(newestFirst);
const latest = releases[0];

const escape = (text) => text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const tagOf = (version) => `groundwork--v${version}`;
const guideUrl = (version, name) => `${repo}/blob/${tagOf(version)}/design-system/components/${name}/README.md`;

/** The site's icons, for a page whose path to the site root is `home` (a relative path ending in /). */
const iconLinks = (home) => [
  `<link rel="icon" href="${home}favicon.svg" type="image/svg+xml">`,
  `<link rel="icon" href="${home}favicon-32.png" type="image/png" sizes="32x32">`,
  `<link rel="apple-touch-icon" href="${home}apple-touch-icon.png">`,
].join('\n  ');
/** Adds the icon links to a page written elsewhere (the example and the device check). */
const withIcons = (html, home) => html.replace(/\n?<\/head>/i, (end) => `\n  ${iconLinks(home)}${end}`);

/** A complete page that loads Groundwork from `vendor` (a relative path ending in /). */
const page = ({ title, vendor, home, body, description = '' }) => `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light dark">
  <title>${escape(title)}</title>${description ? `\n  <meta name="description" content="${escape(description)}">` : ''}
  ${iconLinks(home)}
  <script src="${vendor}color-scheme-init.js"></script>
  <link rel="stylesheet" href="${vendor}groundwork.css">
  <script type="module" src="${vendor}index.js"></script>
</head>
<body>
  <a href="#main">Skip to content</a>
  <header>
    <a href="${home}">Groundwork</a>
    <nav aria-label="Site">
      <button type="button" popovertarget="site-nav" aria-controls="site-nav"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>Menu</button>
      <ul id="site-nav" popover>
        <li><a href="${home}#components">Components</a></li>
        <li><a href="${home}#releases">Releases</a></li>
        <li><a href="${repo}">GitHub</a></li>
      </ul>
    </nav>
  </header>
  <main id="main">
${body}
  </main>
  <footer>
    <p>Groundwork is <a href="${repo}/blob/main/LICENSE">MIT licensed</a>.</p>
    <gw-theme-switch icons-only label="Theme"></gw-theme-switch>
  </footer>
</body>
</html>
`;

/** Component names and descriptions from a release's design-system/components/. */
const componentsOf = async (dir) => {
  const base = join(dir, 'design-system', 'components');
  const names = (await readdir(base, { withFileTypes: true }))
    .filter((entry) => entry.isDirectory() && entry.name !== 'Cover' && existsSync(join(base, entry.name, 'preview.html')))
    .map((entry) => entry.name)
    .sort();
  return Promise.all(names.map(async (name) => {
    const guide = existsSync(join(base, name, 'README.md')) ? await readFile(join(base, name, 'README.md'), 'utf8') : '';
    // The first paragraph after the title, without Markdown emphasis or code marks.
    const summary = guide.split(/\n\s*\n/).find((block) => block.trim() && !block.startsWith('#')) ?? '';
    return { name, summary: summary.replace(/[`*_]/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\s+/g, ' ').trim() };
  }));
};

/**
 * A preview is a fragment, and some show a whole screen with its own <h1>. On the site the page
 * already has an <h1>, so those become <h2>. Headings inside a <dialog> (their own top level)
 * and inside aria-hidden mock-ups (not in the accessibility tree) keep their level.
 */
const demoteHeadings = (html) => {
  const keep = []; // [start, end) ranges to leave as they are
  for (const match of html.matchAll(/<dialog\b[\s\S]*?<\/dialog>/g)) keep.push([match.index, match.index + match[0].length]);
  for (const open of html.matchAll(/<(div|section|article)\b[^>]*\baria-hidden="true"[^>]*>/g)) {
    const tag = new RegExp(`<(/?)${open[1]}\\b[^>]*>`, 'g');
    tag.lastIndex = open.index + open[0].length;
    for (let depth = 1, m; depth && (m = tag.exec(html));) {
      depth += m[1] ? -1 : 1;
      if (!depth) keep.push([open.index, tag.lastIndex]);
    }
  }
  const kept = (index) => keep.some(([start, end]) => index >= start && index < end);
  return html.replace(/<(\/?)h1\b/g, (tag, slash, index) => (kept(index) ? tag : `<${slash}h2`));
};

const out = resolve(values.out);
await rm(out, { recursive: true, force: true });
await cp(join(root, 'site'), out, { recursive: true });

for (const release of releases) {
  const { version, dir } = release;
  const base = join(out, 'v', version);
  await mkdir(join(base, 'components'), { recursive: true });
  await cp(join(dir, 'dist'), join(base, 'vendor'), { recursive: true });
  release.components = await componentsOf(dir);
  const crumbs = `    <p><a href="../../../">Groundwork</a> / <a href="../">${version}</a></p>`;

  for (const { name, summary } of release.components) {
    const preview = demoteHeadings((await readFile(join(dir, 'design-system', 'components', name, 'preview.html'), 'utf8'))
      .replace(/<!--\s*@dsCard[^>]*-->\s*/g, ''));
    await writeFile(join(base, 'components', `${name}.html`), page({
      title: `${name} · Groundwork ${version}`,
      vendor: '../vendor/',
      home: '../../../',
      description: summary,
      body: `${crumbs}
    <h1>${name}</h1>
    ${summary ? `<p>${escape(summary)}</p>` : ''}
    <p><a href="${guideUrl(version, name)}">Read the ${name} guide</a></p>
    <section aria-label="Live preview">
${preview}
    </section>`,
    }));
  }

  const example = join(dir, 'examples', 'basic');
  if (existsSync(example)) {
    await cp(example, join(base, 'example'), { recursive: true });
    const html = (await readFile(join(example, 'index.html'), 'utf8'))
      .replace(/(["'])\/vendor\/groundwork\/[^/"']+\//g, '$1../vendor/')
      .replace(/(["'])\/app\.js\1/g, '$1app.js$1')
      .replace(/href="\/[^"]*"/g, 'href="#"'); // the example's own app routes don't exist here
    await writeFile(join(base, 'example', 'index.html'), withIcons(html, '../../../'));
  }

  const template = join(dir, 'tests', 'device-check.template.html');
  if (existsSync(template)) {
    const css = await readFile(join(dir, 'dist', 'groundwork.css'), 'utf8');
    const js = await readFile(join(dir, 'design-system', 'components', 'bundle.js'), 'utf8');
    const check = (await readFile(template, 'utf8')).replace('/*GROUNDWORK_CSS*/', () => css).replace('/*GROUNDWORK_JS*/', () => js);
    await writeFile(join(base, 'device-check.html'), withIcons(check, '../../'));
  }

  const links = [
    existsSync(example) && `<li><a href="example/">Example app page</a>: a settings screen with navigation, tabs and a validated form.</li>`,
    existsSync(template) && `<li><a href="device-check.html">Device check</a>: every component on one page, with a bar that reports width, colour scheme and overflow. Open it on a phone.</li>`,
    `<li><a href="${repo}/blob/${tagOf(version)}/design-system/README.md">Brand book</a>: principles, tokens, colour, type, motion and writing.</li>`,
    `<li><a href="${repo}/tree/${tagOf(version)}/dist">Source files</a> to copy into your project.</li>`,
  ].filter(Boolean).map((li) => `      ${li}`).join('\n');
  await writeFile(join(base, 'index.html'), page({
    title: `Groundwork ${version}`,
    vendor: 'vendor/',
    home: '../../',
    body: `    <p><a href="../../">Groundwork</a> / ${version}</p>
    <h1>Groundwork ${version}</h1>
    <ul>
${links}
    </ul>
    <h2>Components</h2>
    <ul>
${release.components.map(({ name }) => `      <li><a href="components/${name}.html">${name}</a> (<a href="${guideUrl(version, name)}">guide</a>)</li>`).join('\n')}
    </ul>`,
  }));
}

const intro = (await readFile(join(latest.dir, 'design-system', 'README.md'), 'utf8'))
  .split(/\n\s*\n/).find((block) => block.trim() && !block.startsWith('#'))?.replace(/[`*_]/g, '').trim() ?? '';
const v = `v/${latest.version}/`;
await writeFile(join(out, 'index.html'), page({
  title: 'Groundwork design system',
  vendor: `${v}vendor/`,
  home: './',
  description: intro,
  body: `    <h1>Groundwork</h1>
    <p>${escape(intro)}</p>
    <div data-cluster>
      <a href="${v}example/">See an example page</a>
      <a href="${v}device-check.html">Open the device check</a>
      <a href="${repo}#readme">Read the README</a>
    </div>

    <section aria-labelledby="start">
      <h2 id="start">Get started</h2>
      <p>In Claude Code, add the marketplaces and install the plugin. Its skill guides coding agents to build with Groundwork, and <code>/groundwork-setup</code> copies the files into your project.</p>
      <pre><code>/plugin marketplace add GoogleChrome/modern-web-guidance
/plugin marketplace add t-bowersox/groundwork
/plugin install groundwork@groundwork</code></pre>
      <p>Without Claude Code, copy the release's <a href="${repo}/tree/${tagOf(latest.version)}/dist"><code>dist/</code> folder</a> into your site and follow <a href="${repo}/blob/${tagOf(latest.version)}/design-system/README.md#getting-started">Getting started</a>. Serve your own copy: the files on this site are for viewing and may change.</p>
    </section>

    <section aria-labelledby="components">
      <h2 id="components">Components</h2>
      <ul data-grid>
${latest.components.map(({ name, summary }) => `        <li>
          <article>
            <h3><a href="${v}components/${name}.html">${name}</a></h3>
            ${summary ? `<p>${escape(summary)}</p>` : ''}
            <p><a href="${guideUrl(latest.version, name)}">${name} guide</a></p>
          </article>
        </li>`).join('\n')}
      </ul>
    </section>

    <section aria-labelledby="releases">
      <h2 id="releases">Releases</h2>
      <ul>
${releases.map(({ version }, i) => `        <li><a href="v/${version}/">${version}</a>${i === 0 ? ' (latest)' : ''} · <a href="${repo}/releases/tag/${tagOf(version)}">release notes</a></li>`).join('\n')}
      </ul>
    </section>`,
}));

console.log(`wrote ${values.out}: ${releases.map((r) => r.version).join(', ')} (latest ${latest.version})`);
