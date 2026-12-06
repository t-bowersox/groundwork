---
description: Add the Groundwork design system to this project (vendored files, import map, policy line, first check)
argument-hint: "[web root folder, e.g. public]"
---

Add Groundwork to the current project. Load the `groundwork` skill first and follow it.

1. **Version.** Read the version from `${CLAUDE_PLUGIN_ROOT}/.claude-plugin/plugin.json`. If the project already has a `.groundwork.json`, stop and suggest `/groundwork-update` instead.
2. **Where static files are served from.** Use `$ARGUMENTS` if given. Otherwise look for the folder the project serves as-is (`public/`, `static/`, `www/`, `src/`, or the root for a plain HTML site). If it is not clear, ask the user once.
3. **Copy the files.** Copy every file in `${CLAUDE_PLUGIN_ROOT}/dist/` into `<web root>/vendor/groundwork/<version>/`, unchanged. Don't edit vendored files; customizations go in the project's own CSS.
4. **Record it.** Write `.groundwork.json` at the project root: `{ "version": "<version>", "path": "/vendor/groundwork/<version>/" }` (the URL path the browser uses).
5. **Wire up each page or layout template.** In `<head>`, in this order (see "Getting started" in `${CLAUDE_PLUGIN_ROOT}/design-system/README.md` for the full example):
   - `<meta name="viewport" …>` and `<meta name="color-scheme" content="light dark">`
   - `color-scheme-init.js` (only if the app will offer a theme choice)
   - the import map, with every `groundwork…` entry pointing into the version folder
   - `<link rel="modulepreload">` for the modules the page imports, plus `util.js`
   - `groundwork.css`, then the app's own stylesheet
   - the app's module script (a file, not inline)
   For a framework or templating system, put these in its root layout. Make sure `<html lang>` is set and the page has a skip link, `<header>`, `<main id="main">` and `<footer>`.
6. **Policy line.** Add (or update) this section in the project's `CLAUDE.md`, so Groundwork and Modern Web Guidance give the same advice:

   ```markdown
   ## Front end
   This project uses the Groundwork design system (see .groundwork.json); follow the `groundwork` skill.
   **Browser support:** Baseline features only (newly available allowed). No polyfills. Non-Baseline features only as progressive enhancements that degrade to working behaviour. No third-party front-end dependencies.
   ```
7. **Content Security Policy.** If the project sets a CSP, it needs `img-src 'self' data:` (Groundwork's icons are `data:` SVGs), and the import map needs its `sha256` hash in `script-src` (so does `color-scheme-init.js` if inlined). Tell the user, and add both if the CSP lives in the project.
8. **Check.** Run `node ${CLAUDE_PLUGIN_ROOT}/scripts/check.mjs` on the project's pages, templates, styles and scripts, and summarize the findings. Offer to fix them; don't rewrite existing pages unasked.

Finish with what was added, where, and anything the user must do (CSP `img-src` and hash, server config for the vendor folder's caching: `Cache-Control: public, max-age=31536000, immutable` is safe because each version has its own folder).
