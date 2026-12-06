#!/usr/bin/env node
/**
 * Groundwork project check. Static, fast, no dependencies.
 *
 *   node check.mjs [paths…] [--json]
 *
 * Scans .html/.htm files (and template files with HTML in them), .css and .js/.mjs files
 * under the given paths (default: the current folder) and reports what Groundwork and the
 * UX standards rule out. Exit code 1 when any error is found.
 *
 * It reads markup with patterns, not a full parser, so it can miss things in heavily
 * templated files; treat a clean run as necessary, not sufficient.
 */
import { readdir, readFile, stat } from 'node:fs/promises';
import { join, extname, relative } from 'node:path';

const args = process.argv.slice(2);
const json = args.includes('--json');
const roots = args.filter((a) => !a.startsWith('--'));
if (roots.length === 0) roots.push('.');

const SKIP_DIRS = new Set(['node_modules', '.git', 'vendor', 'dist', 'build', 'coverage', '.next', '.nuxt', '.svelte-kit', '.cache']);
const MARKUP = new Set(['.html', '.htm', '.njk', '.hbs', '.liquid', '.ejs', '.php', '.erb', '.twig', '.jinja', '.j2', '.vue', '.svelte', '.astro', '.jsx', '.tsx']);
const STYLES = new Set(['.css']);
const SCRIPTS = new Set(['.js', '.mjs', '.ts', '.jsx', '.tsx']);

// Autofill detail tokens from the HTML spec (field names), plus on/off.
const FIELD_TOKENS = new Set(`off on name honorific-prefix given-name additional-name family-name honorific-suffix nickname
username new-password current-password one-time-code organization-title organization street-address address-line1
address-line2 address-line3 address-level4 address-level3 address-level2 address-level1 country country-name postal-code
cc-name cc-given-name cc-additional-name cc-family-name cc-number cc-exp cc-exp-month cc-exp-year cc-csc cc-type
transaction-currency transaction-amount language bday bday-day bday-month bday-year sex url photo tel tel-country-code
tel-national tel-area-code tel-local tel-extension email impp`.split(/\s+/));
const CONTACT_TOKENS = new Set('tel tel-country-code tel-national tel-area-code tel-local tel-extension email impp'.split(' '));
// Input types that autocomplete does not apply to, or that need no name to be useful.
const NO_AUTOCOMPLETE_TYPES = new Set(['checkbox', 'radio', 'hidden', 'submit', 'button', 'reset', 'image', 'range', 'color', 'file']);

const findings = [];
let lineBase = 0; // lines before an inline <style> or <script> block being checked
const add = (file, line, level, rule, message) => findings.push({ file, line: line + lineBase, level, rule, message });
const lineOf = (text, index) => text.slice(0, index).split('\n').length;

function attrs(tag) {
  const out = {};
  for (const m of tag.matchAll(/([:@\w-]+)(?:\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) {
    const name = m[1].toLowerCase();
    if (name === tag.match(/^<\s*([\w-]+)/)?.[1]?.toLowerCase()) continue;
    out[name] = m[3] ?? m[4] ?? m[5] ?? '';
  }
  return out;
}

function validAutocomplete(value, type) {
  const tokens = value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return 'is empty';
  if (tokens.at(-1) === 'webauthn') tokens.pop();
  const field = tokens.pop();
  if (!FIELD_TOKENS.has(field)) return `"${field}" is not an autofill token in the HTML spec`;
  if ((field === 'off' || field === 'on') && tokens.length) return `"${field}" cannot be combined with other tokens`;
  let next = tokens.shift();
  if (next?.startsWith('section-')) next = tokens.shift();
  if (next === 'shipping' || next === 'billing') next = tokens.shift();
  if (next && ['home', 'work', 'mobile', 'fax', 'pager'].includes(next)) {
    if (!CONTACT_TOKENS.has(field)) return `"${next}" only goes before a phone, email or impp token`;
    next = tokens.shift();
  }
  if (next || tokens.length) return 'has tokens in the wrong order or unknown prefixes';
  if (field === 'email' && type && !['email', 'text'].includes(type)) return `"email" on type="${type}"`;
  if (field.startsWith('tel') && type && !['tel', 'text'].includes(type)) return `"${field}" on type="${type}"`;
  if (field.endsWith('password') && type && type !== 'password') return `"${field}" on type="${type}"`;
  if (field === 'url' && type && !['url', 'text'].includes(type)) return `"url" on type="${type}"`;
  return null;
}

function checkMarkup(file, text) {
  const isPage = /<html[\s>]/i.test(text);
  if (isPage) {
    const html = text.match(/<html\b[^>]*>/i)?.[0] ?? '';
    if (!/\blang\s*=/.test(html)) add(file, lineOf(text, text.indexOf(html)), 'error', 'html-lang', '<html> has no lang attribute.');
    if (!/<meta[^>]+name=["']viewport["']/i.test(text)) add(file, 1, 'error', 'viewport', 'No <meta name="viewport">.');
    if (!/<meta[^>]+name=["']color-scheme["']/i.test(text)) add(file, 1, 'warning', 'color-scheme-meta', 'No <meta name="color-scheme" content="light dark">; Groundwork reads theme overrides from it.');
    if (!/<title>[^<]+<\/title>/i.test(text)) add(file, 1, 'error', 'title', 'No non-empty <title>.');
    const mains = text.match(/<main[\s>]/gi)?.length ?? 0;
    if (mains === 0 && /<body[\s>]/i.test(text)) add(file, 1, 'warning', 'main-landmark', 'No <main> landmark.');
    if (mains > 1) add(file, 1, 'error', 'main-landmark', 'More than one <main>.');
    const h1s = text.match(/<h1[\s>]/gi)?.length ?? 0;
    const dialogH1s = [...text.matchAll(/<dialog\b[\s\S]*?<\/dialog>/gi)].reduce((n, m) => n + (m[0].match(/<h1[\s>]/gi)?.length ?? 0), 0);
    if (h1s - dialogH1s > 1) add(file, 1, 'warning', 'one-h1', 'More than one <h1> outside dialogs.');
    const importMapAt = text.search(/<script[^>]+type=["']importmap["']/i);
    const firstModuleAt = text.search(/<script[^>]+type=["']module["']/i);
    if (importMapAt > -1 && firstModuleAt > -1 && firstModuleAt < importMapAt) add(file, lineOf(text, firstModuleAt), 'error', 'importmap-order', 'A type="module" script comes before the import map.');
  }

  // Labels: ids named by <label for>, and the spans covered by <label>…</label>.
  const labelled = new Set([...text.matchAll(/<label\b[^>]*\bfor\s*=\s*["']([^"']+)["']/gi)].map((m) => m[1]));
  const labelSpans = [...text.matchAll(/<label\b[\s\S]*?<\/label>/gi)].map((m) => [m.index, m.index + m[0].length]);
  const insideLabel = (i) => labelSpans.some(([a, b]) => i > a && i < b);

  for (const m of text.matchAll(/<(input|select|textarea)\b[^>]*>/gi)) {
    const tag = m[1].toLowerCase();
    const a = attrs(m[0]);
    const type = tag === 'input' ? (a.type ?? 'text').toLowerCase() : tag;
    const line = lineOf(text, m.index);
    const where = `<${tag}${a.id ? ` id="${a.id}"` : ''}${tag === 'input' ? ` type="${type}"` : ''}>`;
    if (tag === 'input' && ['button', 'submit', 'reset'].includes(type)) {
      add(file, line, 'error', 'input-button', `${where}: use <button> instead; Groundwork only styles <button>.`);
      continue;
    }
    if (type === 'hidden') continue;
    const named = 'aria-label' in a || 'aria-labelledby' in a || (a.id && labelled.has(a.id)) || insideLabel(m.index);
    if (!named) add(file, line, 'error', 'label', `${where} has no label (a <label for>, a wrapping <label>, or aria-labelledby).`);
    if ('placeholder' in a && !named) add(file, line, 'error', 'placeholder-label', `${where} relies on placeholder as its label.`);
    if (!('name' in a)) add(file, line, 'warning', 'name', `${where} has no name attribute; autofill and form submission use it.`);
    if (!NO_AUTOCOMPLETE_TYPES.has(type)) {
      if (!('autocomplete' in a)) {
        add(file, line, 'error', 'autocomplete', `${where} has no autocomplete attribute. Use the token for what it holds (see FormField), or "off" for values that are never the person's own reusable data.`);
      } else {
        const problem = validAutocomplete(a.autocomplete, tag === 'input' ? type : null);
        if (problem) add(file, line, 'error', 'autocomplete', `${where} autocomplete="${a.autocomplete}" ${problem}.`);
        if (a.autocomplete.trim() === 'off' && (type === 'password' || /password|otp|one-time|card|cc-/i.test(`${a.name ?? ''} ${a.id ?? ''}`))) {
          add(file, line, 'error', 'autocomplete-off', `${where}: never turn autocomplete off on password, one-time-code or payment fields.`);
        }
      }
    }
    if (tag === 'input' && type === 'number' && /zip|postal|card|cc-|otp|code|phone|tel/i.test(`${a.name ?? ''} ${a.id ?? ''} ${a.autocomplete ?? ''}`)) {
      add(file, line, 'error', 'number-type', `${where}: use type="text" with inputmode="numeric" for codes, card and postal numbers.`);
    }
  }

  for (const m of text.matchAll(/<form\b[^>]*>/gi)) {
    if (/autocomplete\s*=\s*["']off["']/i.test(m[0])) add(file, lineOf(text, m.index), 'error', 'autocomplete-off', '<form autocomplete="off"> breaks password managers and autofill for every field.');
  }
  for (const m of text.matchAll(/<\w[^>]*\son[a-z]+\s*=\s*["'][^"']*["']/gi)) {
    add(file, lineOf(text, m.index), 'error', 'inline-handler', 'Inline event handler (on…=); bind events in a script file so a strict CSP can run the page.');
  }
  for (const m of text.matchAll(/<(a|div|span|li)\b[^>]*\brole\s*=\s*["']button["']/gi)) {
    add(file, lineOf(text, m.index), 'error', 'role-button', `<${m[1]} role="button">: use a real <button> (or <a href> for navigation).`);
  }
  for (const m of text.matchAll(/\btabindex\s*=\s*["']?([1-9]\d*)/gi)) {
    add(file, lineOf(text, m.index), 'error', 'positive-tabindex', `tabindex="${m[1]}": positive tabindex values break the focus order.`);
  }
  for (const m of text.matchAll(/<img\b[^>]*>/gi)) {
    if (!/\salt\s*=/i.test(m[0])) add(file, lineOf(text, m.index), 'error', 'img-alt', '<img> without alt (use alt="" for decoration).');
  }
  for (const m of text.matchAll(/<dialog\b[^>]*>/gi)) {
    if (/role\s*=\s*["']dialog["']|aria-modal/i.test(m[0])) add(file, lineOf(text, m.index), 'warning', 'dialog-aria', '<dialog> needs no role="dialog" or aria-modal; showModal() provides them.');
    if (!/aria-label(ledby)?\s*=/i.test(m[0])) add(file, lineOf(text, m.index), 'error', 'dialog-name', '<dialog> has no accessible name (aria-labelledby pointing at its heading).');
    if (/\sopen(\s|>|=)/i.test(m[0])) add(file, lineOf(text, m.index), 'warning', 'dialog-open', '<dialog open> shows it non-modally; open dialogs with command="show-modal" or showModal().');
  }
  // Live regions: the element's own role attribute, not text that merely contains role="status".
  // Template bindings (hidden={…}, :hidden, ${…}) can't be judged statically, so they're skipped.
  const isBinding = (value) => /[{}$]/.test(value);
  for (const m of text.matchAll(/<(\w+)\b[^>]*>/gi)) {
    const a = attrs(m[0]);
    const role = a.role?.trim().toLowerCase();
    if (role !== 'status' && role !== 'alert') continue;
    const line = lineOf(text, m.index);
    const after = text.slice(m.index + m[0].length);
    if (new RegExp(`^\\s+</${m[1]}>`, 'i').test(after)) {
      add(file, line, 'warning', 'live-region-whitespace', `Waiting role="${role}" holds only whitespace, which draws an empty notice box. Leave it truly empty: <${m[1]} role="${role}"></${m[1]}>.`);
    }
    const hidden = 'hidden' in a && !isBinding(a.hidden);
    const displayNone = /(^|;)\s*display\s*:\s*none/i.test(a.style ?? '');
    if (hidden || displayNone) {
      add(file, line, 'error', 'live-region-hidden', `role="${role}" is hidden; screen readers only announce regions already in the page. Leave it empty instead.`);
    }
  }
  for (const m of text.matchAll(/<summary\b[^>]*>\s*<h[1-6]\b/gi)) {
    add(file, lineOf(text, m.index), 'error', 'summary-heading', 'Heading inside <summary>; some screen readers drop it. Put the heading outside or use plain text.');
  }
  for (const m of text.matchAll(/<nav\b[^>]*>/gi)) {
    if ((text.match(/<nav[\s>]/gi)?.length ?? 0) > 1 && !/aria-label(ledby)?\s*=/i.test(m[0])) {
      add(file, lineOf(text, m.index), 'warning', 'nav-name', 'Several <nav> landmarks on the page; give each a distinct aria-label.');
    }
  }
  for (const m of text.matchAll(/<table\b[\s\S]*?<\/table>/gi)) {
    if (!/<caption\b/i.test(m[0]) && !/aria-label(ledby)?\s*=/i.test(m[0].slice(0, 200))) add(file, lineOf(text, m.index), 'warning', 'table-caption', '<table> without <caption>.');
    if (/<th\b(?![^>]*\bscope=)/i.test(m[0]) && /<thead/i.test(m[0])) add(file, lineOf(text, m.index), 'warning', 'th-scope', '<th> without scope="col" or scope="row".');
  }
  for (const m of text.matchAll(/<link\b[^>]+href=["'](https?:)?\/\/(?!localhost)[^"']+["'][^>]*>/gi)) {
    if (/stylesheet|preload|modulepreload/i.test(m[0])) add(file, lineOf(text, m.index), 'warning', 'third-party', 'Stylesheet or script from another host; Groundwork projects avoid third-party dependencies.');
  }
  for (const m of text.matchAll(/<script\b[^>]+src=["'](https?:)?\/\/(?!localhost)[^"']+["']/gi)) {
    add(file, lineOf(text, m.index), 'warning', 'third-party', 'Script from another host; Groundwork projects avoid third-party dependencies.');
  }
}

function checkStyles(file, text) {
  for (const m of text.matchAll(/outline\s*:\s*(none|0)\b/gi)) {
    const before = text.slice(Math.max(0, text.lastIndexOf('}', m.index)), m.index);
    if (!/:focus-visible|:focus:not\(:focus-visible\)|\[tabindex="-1"\]/.test(before)) {
      add(file, lineOf(text, m.index), 'error', 'outline-none', 'outline: none removes the focus indicator; keep Groundwork\'s :focus-visible ring or replace it with one of 3:1 contrast.');
    }
  }
  for (const m of text.matchAll(/:invalid\b/g)) {
    add(file, lineOf(text, m.index), 'warning', 'invalid-pseudo', ':invalid flags empty required fields before anyone types; use :user-invalid.');
  }
  for (const m of text.matchAll(/user-select\s*:\s*none/gi)) {
    add(file, lineOf(text, m.index), 'warning', 'user-select', 'user-select: none breaks copying and some assistive tools; limit it to drag handles and similar chrome.');
  }
  for (const m of text.matchAll(/scrollbar-width\s*:\s*(thin|none)/gi)) {
    add(file, lineOf(text, m.index), 'warning', 'scrollbar-width', `scrollbar-width: ${m[1]} makes scrolling harder for some people; leave it at auto.`);
  }
  for (const m of text.matchAll(/font-size\s*:\s*\d+(\.\d+)?px/gi)) {
    add(file, lineOf(text, m.index), 'warning', 'px-font-size', 'font-size in px ignores the reader\'s text-size setting; use rem.');
  }
  for (const m of text.matchAll(/animation-duration\s*:\s*0?\.0\d*m?s\s*!important/gi)) {
    add(file, lineOf(text, m.index), 'warning', 'motion-reset', 'A global zero-duration reset also stops colour changes; add movement only inside prefers-reduced-motion: no-preference instead.');
  }
}

function checkScripts(file, text) {
  const code = text.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' ')).replace(/(^|[^:"'`])\/\/.*$/gm, (c, p) => p + ' '.repeat(c.length - p.length));
  for (const m of code.matchAll(/\.(innerHTML|outerHTML)\s*[+]?=|\binsertAdjacentHTML\s*\(|\bdocument\.write\s*\(/g)) {
    add(file, lineOf(code, m.index), 'error', 'html-injection', `${m[0].replace(/\s*[(=+]+$/, '')}: build DOM with createElement/textContent (or replaceChildren) so content is never parsed as markup.`);
  }
  for (const m of code.matchAll(/\beval\s*\(|\bnew Function\s*\(/g)) {
    add(file, lineOf(code, m.index), 'error', 'eval', 'eval/new Function: not allowed under a strict CSP.');
  }
  for (const m of code.matchAll(/^\s*var\s+[\w$]/gm)) {
    add(file, lineOf(code, m.index), 'warning', 'var', 'var: use const or let.');
  }
  for (const m of code.matchAll(/^\s*\(\s*function\s*\(|^\s*\(\s*\(\s*\)\s*=>\s*\{/gm)) {
    add(file, lineOf(code, m.index), 'warning', 'iife', 'IIFE wrapper: use an ES module instead; it has its own scope.');
  }
}

async function* walk(path) {
  const info = await stat(path);
  if (info.isFile()) { yield path; return; }
  for (const entry of await readdir(path, { withFileTypes: true })) {
    if (entry.name.startsWith('.') && entry.name !== '.') continue;
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) yield* walk(join(path, entry.name));
    } else {
      yield join(path, entry.name);
    }
  }
}

let files = 0;
for (const root of roots) {
  for await (const file of walk(root)) {
    const ext = extname(file).toLowerCase();
    if (!MARKUP.has(ext) && !STYLES.has(ext) && !SCRIPTS.has(ext)) continue;
    const text = await readFile(file, 'utf8');
    const name = relative(process.cwd(), file) || file;
    files++;
    if (MARKUP.has(ext)) checkMarkup(name, text);
    if (STYLES.has(ext)) checkStyles(name, text);
    if (ext === '.html' || ext === '.htm') {
      for (const m of text.matchAll(/(<style\b[^>]*>)([\s\S]*?)<\/style>/gi)) {
        lineBase = lineOf(text, m.index + m[1].length) - 1;
        checkStyles(name, m[2]);
      }
      for (const m of text.matchAll(/(<script\b(?![^>]*\bsrc=)(?![^>]*type=["']importmap)[^>]*>)([\s\S]*?)<\/script>/gi)) {
        lineBase = lineOf(text, m.index + m[1].length) - 1;
        checkScripts(name, m[2]);
      }
      lineBase = 0;
    } else if (SCRIPTS.has(ext)) {
      checkScripts(name, text);
    }
  }
}

const errors = findings.filter((f) => f.level === 'error').length;
const warnings = findings.length - errors;
if (json) {
  console.log(JSON.stringify({ files, errors, warnings, findings }, null, 2));
} else {
  for (const f of findings) console.log(`${f.file}:${f.line}  ${f.level.padEnd(7)}  ${f.rule.padEnd(18)}  ${f.message}`);
  console.log(`\nGroundwork check: ${files} file${files === 1 ? '' : 's'}, ${errors} error${errors === 1 ? '' : 's'}, ${warnings} warning${warnings === 1 ? '' : 's'}.`);
}
process.exit(errors ? 1 : 0);
