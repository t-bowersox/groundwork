---
name: groundwork
description: Use when building, changing or reviewing web UI (HTML, CSS or client-side JavaScript) in a project that uses the Groundwork design system (a .groundwork.json file, /vendor/groundwork/ or groundwork/* imports), or when the user asks to add Groundwork, follow their UX standards, or make a page accessible, semantic and dependency-free.
---

# Groundwork

Groundwork is the user's design system: one stylesheet that styles plain semantic HTML, a few small ES modules loaded through an import map, and tokens that follow each person's light, dark, contrast and motion settings. It is built from the user's own **Web app UX standards** (`references/ux-standards.md`). Every web app they build follows those standards.

## Order of authority

1. **The user's UX standards** (`references/ux-standards.md`).
2. **Groundwork's components and decisions** (this skill, `references/decisions.md`, the component guides).
3. **Modern Web Guidance** (the `modern-web-guidance` skill, installed with this plugin) for anything Groundwork does not cover: a pattern it has no component for, performance, a newer platform feature.

When a Modern Web Guidance guide recommends something Groundwork decided against (a polyfill, `appearance: base-select`, `focusgroup`, class-based markup), Groundwork wins; `references/decisions.md` lists these and why. Consult it before adding anything new, and follow its browser-support rules through the project's policy line in `CLAUDE.md` (Baseline only, no polyfills). If the guidance tool can't run (no network), carry on with this skill: it is self-sufficient.

## Before writing UI

1. Find the project's Groundwork version: `.groundwork.json` at the project root (`{"version", "path"}`). If there is none and the user wants Groundwork, run the `/groundwork-setup` command.
2. Read the guide for each component you touch, from this plugin (not from memory):

| Need | Use | Guide |
| --- | --- | --- |
| Action | `<button>` (`data-variant` primary, secondary, quiet, danger) | `../../design-system/components/Button/README.md` |
| Form field, select, checkbox, radio, autocomplete | `<label>` + hint `<small>` + control + error `<small data-tone="danger">` | `../../design-system/components/FormField/README.md` |
| Site header, menu, side bar | `<header>` › `<nav>` › `<button popovertarget>` + `<ul popover>`; `<aside><nav>` | `../../design-system/components/Navigation/README.md` |
| Tabs | `<gw-tabs>` around `<section>`s | `../../design-system/components/Tabs/README.md` |
| Show/hide | `<details>` / `<summary>` | `../../design-system/components/Disclosure/README.md` |
| Confirmation or focused task | `<dialog>` + `command="show-modal"` | `../../design-system/components/Dialog/README.md` |
| Message | `[role="note"]`, `[role="status"]`, `[role="alert"]` + `data-tone`; a live region waits truly empty (no whitespace), never `hidden` | `../../design-system/components/Notice/README.md` |
| Data | `<table>` in `<div role="region" tabindex="0">` | `../../design-system/components/Table/README.md` |
| Theme choice (settings page only) | `<gw-theme-switch>` | `../../design-system/components/ThemeSwitch/README.md` |
| Colour, type, space, motion, writing, icons, setup, modules, CSP | | `../../design-system/README.md` |
| Token values and usage | | `../../design-system/tokens.json` |

## Rules

**Markup is the API.**
- Use the element HTML has for the job; Groundwork styles elements, roles and ARIA states, not classes. No layout classes: landmarks (`header`, `main`, `aside`, `nav`, `footer`) lay the page out; `data-stack`, `data-cluster`, `data-grid` cover the rest. Use `data-*` only for visual choices with no semantic signal (`data-variant`, `data-tone`).
- One `h1`; headings in order; a skip link as the first child of `body`; `lang` on `html`.
- Actions are `<button type="button">` (or the form's submit button); navigation is `<a href>`. Never `role="button"`, never `<input type="button|submit|reset">`.
- Dialogs open with `command="show-modal" commandfor="id"` or `showModal()`; title is an `h1` named by `aria-labelledby`; `autofocus` on the safe action.

**Forms.**
- Visible `<label for>` on every control; hint `<small>` between label and control; error `<small data-tone="danger">` after it, linked with `data-error` (not `aria-describedby`).
- Every field has a `name` and the right `autocomplete` token: `name`, `email`, `username` (sign-in), `current-password`, `new-password`, `one-time-code`, `tel`, `street-address`, `postal-code`, `country`, `organization`, `cc-*`… (full table in the FormField guide). `autocomplete="off"` only for values that are never the person's own reusable data, and never on passwords, codes, payment fields or a whole `<form>`.
- Native constraints (`required`, `type`, `minlength`, `pattern`); style errors with `:user-invalid`, never `:invalid`. On a failed submit, `focusFirstInvalid(form)` from `groundwork/fields`.
- Codes, postal and card numbers are `type="text" inputmode="numeric"`, never `type="number"`. 2–5 exclusive options are radios; 6+ a `<select>`.

**CSS.**
- Put app styles outside Groundwork's layers (or in an `app` layer declared after them); never `!important`. Re-theme by redefining tokens on `:root` with `light-dark()`, then run `node ${CLAUDE_PLUGIN_ROOT}/scripts/contrast.mjs your.css`.
- Use tokens (`var(--space-4)`, `var(--accent)`), `rem` for type, logical properties. Never remove the focus outline. No `px` font sizes, no `scrollbar-width: thin`, no `user-select: none` on content.
- Movement only inside `@media (prefers-reduced-motion: no-preference)`; colour transitions stay.
- Only Baseline features. A newer feature only as an enhancement that degrades to working behaviour; no polyfills.

**JavaScript.**
- ES modules through the import map; import only what the page uses (`groundwork/tabs`, `groundwork/header`, `groundwork/fields`…). `const`/`let`, private `#` fields, no IIFEs, no `var`.
- Build DOM with `createElement`, `textContent`, `replaceChildren`; never `innerHTML`, `insertAdjacentHTML`, `document.write`, `eval` or inline `on…=` handlers. Page code goes in files (strict CSP).
- No frameworks, component libraries, CSS frameworks, icon libraries or web fonts. Icons are inline SVG with `currentColor`, `aria-hidden="true"` when decorative.

## Before you finish

Run `/groundwork-check` (or `node ${CLAUDE_PLUGIN_ROOT}/scripts/check.mjs <paths>`) on the files you changed and fix every error. Then check the page at 320px wide, at 200% zoom, in dark mode, with increased contrast and with reduced motion. If the project has a test setup with Playwright, run it in Chromium, Firefox and WebKit.

## Commands

- `/groundwork-setup`: add Groundwork to a project.
- `/groundwork-update`: move a project to this plugin's Groundwork version.
- `/groundwork-check`: check a project's pages, styles and scripts against these rules.
