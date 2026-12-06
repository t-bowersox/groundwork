# Changelog

Groundwork follows [semantic versioning](https://semver.org/). Each release is tagged `groundwork--v<version>`. Breaking changes are listed under **Breaking** with what projects need to change; `/groundwork-update` reads this file.

## Unreleased

### Fixed
- The Content Security Policy guidance now says Groundwork needs `img-src 'self' data:`: its icons are `data:` SVGs, which `img-src 'self'` blocks. `/groundwork-setup` adds it when the project has a CSP. A browser test checks the documented policy blocks no icons.

## 2.0.1

### Fixed
- An empty `role="status"` or `role="alert"` no longer draws an empty notice box or adds a gap. Notice's guide said to put the empty region in the page first, but only an empty `<output>` was left unstyled. Keep waiting regions truly empty (no whitespace inside).

## 2.0.0

First release as a repository and Claude Code plugin.

### Added
- `dist/`: `groundwork.css`, `color-scheme-init.js`, and ES modules `index`, `tabs`, `theme-switch`, `color-scheme`, `header`, `fields`, `dialog` (and the shared `util`), loaded through an import map.
- Components: Button, FormField (text fields, select, checkbox, radio, colour, range, file, progress, meter), Navigation, Tabs (`<gw-tabs>`), Disclosure, Dialog, Notice, Table, ThemeSwitch (`<gw-theme-switch>`).
- Claude Code plugin: the `groundwork` skill, `/groundwork-setup`, `/groundwork-update`, `/groundwork-check`, and a dependency on Modern Web Guidance.
- `scripts/check.mjs` (project checker) and `scripts/contrast.mjs` (WCAG contrast for re-themed tokens).
- Browser tests in Chromium, Firefox and WebKit, run in CI.

### Breaking (from the pre-release design system)
- JavaScript is now ES modules through an import map; there is no single `groundwork.js` file. Import `groundwork` for everything, or individual modules.
- `setColorScheme(value, persist)` is now `setColorScheme(value, { persist })`; `<gw-tabs>`'s `select(index, focus)` is now `select(index, { focus })`.
- The theme override lives in `<meta name="color-scheme">` (`data-theme` still works for server-rendered pages); the storage key is `color-scheme`.
- Dialogs open with `command="show-modal" commandfor="…"`; the `data-opens` helper is gone.
- Form hints go between the label and the control; error messages are linked with `data-error`.
