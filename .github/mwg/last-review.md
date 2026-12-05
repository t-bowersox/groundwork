## Modern Web Guidance review, 2026-12-05

MWG 1.0.3 has 213 guides (18 gated). None were added, changed or removed since the last review, and the legacy scan has no findings. This was a full review, but only the Dialog component was checked in depth. This pull request changes no code.

### Changes in this pull request
- None: Groundwork already follows the relevant guidance for the guides checked.

### For you to decide
- Nothing from the guides checked. The other components (Tabs, Disclosure, FormField, Navigation, Notice, Table, Button, Cover, ThemeSwitch) were not re-checked against their guides in this run. Their `decisions.md` entries are unchanged, and no guide changed.

### Guides reviewed
| Guide | Relevant | Verdict | Notes |
| --- | --- | --- | --- |
| `dialog` | yes | Follows | The `dist/groundwork.css` dialog rules match the guide and `decisions.md`: `command="show-modal"`, `h1` title, `autofocus` on the safe action, no `role` or `aria-modal`, `returnValue` reset in `dist/dialog.js`. `closedby` is not used, which is allowed. |
| `prevent-page-scroll-under-modal-dialog` | yes | Follows | `dialog:modal` and `dialog::backdrop` set `overscroll-behavior: contain`, and the backdrop sets `overflow: hidden`. There is no overflow lock on `html` or `body`. |
| `light-dismiss-a-dialog` | yes | Follows | Groundwork does not use `closedby="any"`, so the guide's click-outside fallback script is not needed. Esc and the back gesture still close modals. |

### Legacy scan
No new findings.
