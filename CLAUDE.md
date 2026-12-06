# Working on Groundwork

This repository is the Groundwork design system and its Claude Code plugin. Read `CONTRIBUTING.md` first; it says where everything lives and what to run.

- `dist/` is hand-written source; `design-system/components/bundle.*` is generated (`node scripts/sync-design-system.mjs`). Never edit generated files.
- Every change follows `skills/groundwork/references/ux-standards.md`: Baseline-only features, no third-party dependencies, no polyfills, semantic selectors in cascade layers, WCAG 2.x AA in light and dark, consistent in Chromium, Firefox and WebKit.
- JavaScript: ES modules, `const`/`let`, private `#` fields, no IIFEs, no `innerHTML`.
- Before adding or changing a pattern, consult the `modern-web-guidance` skill; record deliberate departures in `skills/groundwork/references/decisions.md`.
- When behaviour or a rule changes, update the component guide in `design-system/components/<Comp>/README.md`, `skills/groundwork/SKILL.md` and `CHANGELOG.md` in the same change.
- Before finishing: `node scripts/sync-design-system.mjs`, `node scripts/check.mjs examples design-system/components`, `node scripts/contrast.mjs`, `python tests/run.py`.
- Releases: `node scripts/release.mjs <major|minor|patch|version>`, then `claude plugin tag --push`. Don't hand-edit version numbers.
