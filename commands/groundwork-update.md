---
description: Move this project to the Groundwork version that ships with the plugin
---

Update the project's Groundwork to this plugin's version. Load the `groundwork` skill first.

1. Read `.groundwork.json` (the project's version and path). If it is missing, suggest `/groundwork-setup` and stop.
2. Read the plugin's version from `${CLAUDE_PLUGIN_ROOT}/.claude-plugin/plugin.json`. If they match, say the project is up to date and stop.
3. Read `${CLAUDE_PLUGIN_ROOT}/CHANGELOG.md` from the project's version up to the plugin's, and summarize what changed. Call out anything under **Breaking** and anything that asks projects to change markup, CSS or JavaScript. If the major version changes, confirm with the user before continuing.
4. Copy `${CLAUDE_PLUGIN_ROOT}/dist/` into a new folder next to the old one (`…/vendor/groundwork/<new version>/`). Don't touch the old folder yet.
5. Replace every reference to the old version folder (import map entries, `modulepreload` links, the stylesheet and `color-scheme-init.js`) across the project's pages and templates. If the project's CSP pins the import map's hash, recompute it.
6. Make the markup, CSS and JavaScript changes the changelog asks for.
7. Update `.groundwork.json`, and the policy line in `CLAUDE.md` if the changelog changes it.
8. Run `node ${CLAUDE_PLUGIN_ROOT}/scripts/check.mjs` on the project and fix what the update caused. If the project overrides tokens, run `node ${CLAUDE_PLUGIN_ROOT}/scripts/contrast.mjs <its css>`.
9. Ask before deleting the old version folder (a deploy may still be serving pages that point at it).

Finish with the old and new version, what changed in the project, and what the user should check by hand.
