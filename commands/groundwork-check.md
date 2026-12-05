---
description: Check pages, styles and scripts against Groundwork and the UX standards
argument-hint: "[paths to check; default: the whole project]"
---

Check the project (or `$ARGUMENTS`) against Groundwork. Load the `groundwork` skill first.

1. Run `node ${CLAUDE_PLUGIN_ROOT}/scripts/check.mjs $ARGUMENTS`. It skips `node_modules`, `vendor`, `dist` and `build` folders.
2. If the project redefines Groundwork colour tokens in its own CSS, also run `node ${CLAUDE_PLUGIN_ROOT}/scripts/contrast.mjs <those css files>`.
3. The checker reads markup with patterns, so it can't see everything. Also review what it can't: heading order, landmarks on templated pages, whether each `autocomplete` token matches what the field really holds, link and button wording, and colour used as the only signal.
4. Report errors first, then warnings, grouped by file, with the fix for each. Explain any rule the user may not know, citing the component guide or `references/decisions.md` in the skill.
5. Fix them if the user asked for fixes; otherwise offer to.
