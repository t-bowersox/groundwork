## Modern Web Guidance review, 2026-12-06

MWG 1.0.3 had no added, changed or removed guides and the legacy scan found nothing new. This was a full review of every component and foundation area. It found no gaps, so this pull request changes no code and no docs, only this report.

### Changes in this pull request
None: Groundwork already follows the relevant guidance.

### For you to decide
Nothing.

### Guides reviewed
| Area | Guide | Relevant | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Button | `custom-button-actions` | yes | Follows | Native `<button>`; dialogs use `command="show-modal"`. |
| Button | `copy-button`, `swipe-to-reveal`, `context-menu` | no | n/a | |
| Dialog | `dialog` | yes | Follows | `command="show-modal"`, no `role`/`aria-modal`, `dialog:modal` and backdrop use `overscroll-behavior: contain`, no scroll lock on `html`/`body`. |
| Dialog | `declarative-dialog-popover-control` | yes | Follows | Uses the declarative form; the guide's polyfill advice conflicts with the no-polyfill rule and is already covered by the decisions on platform and dependencies. |
| Dialog | `prevent-page-scroll-under-modal-dialog`, `platform-controls-dismiss-dialog` | yes | Follows | Native `Esc` and back-gesture dismissal kept. |
| Dialog | `animate-to-from-top-layer` | yes | Follows | `@starting-style`, `allow-discrete`, `overlay`, reduced-motion fade. |
| Dialog | `light-dismiss-a-dialog`, `navigation-drawer` | no | n/a | |
| Disclosure | `accordion` | yes | Follows | `<details>`, non-exclusive by default, no headings in `<summary>`, `interpolate-size` as an enhancement only. |
| Disclosure | `animate-to-intrinsic-sizes` | yes | Follows | Same enhancement, reduced-motion gated. |
| Disclosure | `search-hidden-content` | yes | Follows | Tabs use `hidden="until-found"` and select on `beforematch`. |
| FormField | `forms` | yes | Follows | Labels, 48px targets, 16px minimum font, hints above the control. |
| FormField | `validate-input-after-interaction`, `required-field-feedback`, `accessible-error-announcement` | yes | Follows | `:user-invalid`, `aria-invalid` kept in step by `groundwork/fields`, one polite announcement. |
| FormField | `style-parent-with-has`, `select-menu-interaction` | yes | Follows | Error and required styling use `:has()` and `:user-invalid`. |
| FormField | `checkbox`, `brand-consistent-forms` | yes | Follows | `appearance: none` with a masked mark; `accent-color` set for the rest (see `decisions.md`). |
| FormField | `autofill-sign-in-form`, `autofill-sign-up-form`, `autofill-address-form` | yes | Follows | The example uses correct `autocomplete` values. |
| FormField | `autofill-payment-form`, `autofill-highlight-inputs`, `form-fields-automatically-fit-contents` | no | n/a | |
| Navigation | `navbar` | yes | Follows | The `<nav>` landmark is always present; the popover is used only when the links don't fit (measured, not a breakpoint); `aria-current` is marked with a border-drawn bar. |
| Navigation | `viewport-aware-dropdowns` | yes | Follows | Anchor-positioned menu with a fixed fallback. |
| Navigation | `content-first-noise-reduction` | yes | Follows | Compact header; the theme switch is not in the header. |
| Navigation | `menu`, `app-menus`, `scrollspy`, `shrinking-header-on-scroll`, `breadcrumbs` | no | n/a | |
| Notice | `persistent-toast-notifications` | no | n/a | Notices are inline `role="note"`, `"status"` or `"alert"`, not toasts. |
| Notice | `accessibility` | yes | Follows | Tone is carried by an icon and a text label, not by colour alone. |
| Table | `responsive-table` | yes | Follows | Semantic table, sticky `thead`, keyboard-focusable scroll region. The stacked layout is not used; the scroll region is the chosen pattern. |
| Table | `sortable-table`, `dynamic-sort` | no | n/a | Not part of Groundwork. |
| Tabs | `tabs` | yes | Follows | Roving tabindex, selection follows focus, underline as well as colour (WCAG 1.4.1), no `aria-controls` or `focusgroup`. Without script the sections are all visible, so the guide's "initial state in HTML" does not apply. |
| Tabs | `anchor-positioning-tab-underline`, `toolbar` | no | n/a | |
| ThemeSwitch | `dark-mode-toggle`, `dark-mode` | yes | Follows | `<meta name="color-scheme">` plus `color-scheme` on `:root`; no `.dark` class (see `decisions.md`). |
| ThemeSwitch | `child-state-based-styling` | yes | Follows | `:has()` is used for state styling. |
| Colour and dark mode | `color` | yes | Follows | `light-dark()` tokens, `prefers-contrast: more` overrides, `forced-colors` rules. Contrast is checked by `scripts/contrast.mjs`. |
| Colour and dark mode | `component-specific-light-dark-theme`, `contrast-color`, `selector-atrule-combinations` | no | n/a | |
| Tokens | `css`, `design-token-reactivity` | yes | Follows | Custom properties and cascade layers; no `*` reset. |
| Tokens | `atrule-support-conditionals` | no | n/a | |
| Typography | `typography`, `respect-os-text-scale` | yes | Follows | `rem` sizes, unitless line-height, 80-character measure, `text-wrap` balance and pretty, `lang` set in the example. |
| Typography | `visually-stable-font-fallbacks`, `visually-stable-mixed-fonts` | no | n/a | The system font stack has no web fonts to swap. |
| Layout | `css-layout`, `responsive-design`, `form-factor-adaptation` | yes | Follows | Intrinsic grid, `dvb`/`dvh` units, larger targets on coarse pointers. |
| Motion | `motion` | yes | Follows | Movement only inside `prefers-reduced-motion: no-preference`; colour transitions kept. |
| Motion | `animate-element-entry-exit` | yes | Follows | Same technique as the dialog and popover. |
| Motion | `spinner`, `physics-based-easing`, `parallax-scroll-effects` | no | n/a | |
| Forms and autofill | `forms`, `autofill-*` | yes | Follows | See FormField. |
| Accessibility | `accessibility`, `natural-interactions` | yes | Follows | One visible focus style, 48px targets, landmarks and skip link, forced-colours handling. |
| Icons | `icons` | yes | Follows | Single-colour masked SVGs that take the text colour; decorative icons are `aria-hidden`. |
| Web components | `web-components`, `custom-elements` | yes | Follows | Light-DOM autonomous elements, built once, listeners removed through `AbortController`, `:not(:defined)` fallback. |
| Web components | `accessible-web-components`, `styling-web-components` | yes | Follows | Real native roles and controls; style API is custom properties. No shadow DOM, so `ElementInternals` and `::part` don't apply. |
| Web components | `shadow-dom`, `prerendering-custom-elements`, `move-dom-element-without-losing-state`, `progress-ring` | no | n/a | |

### Legacy scan
No new findings. `scan.json` is empty.
