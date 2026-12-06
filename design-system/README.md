# Groundwork

Groundwork is a calm, dependency-free design system for web apps: one stylesheet that styles plain semantic HTML, two small web components, and tokens that follow each person's light, dark, contrast and motion settings.

It is built from the *Web app UX standards*: WCAG 2.x AA, colour-blind-safe colour, respect for OS preferences, semantic HTML, Baseline-only platform features, native elements before custom widgets, no third-party dependencies, consistent behaviour in Safari, Firefox and Chrome, and layouts that work from phones to desktops.

## Principles

1. **The platform first.** If HTML has an element for it (`button`, `dialog`, `details`, `select`, `popover`), use it. Groundwork styles it; it does not replace it.
2. **Semantics are the API.** Styles hang off elements, roles and ARIA states (`form button`, `[role="note"]`, `[aria-current="page"]`), so accessible markup is also the only markup that looks right. Use `data-*` attributes for the few visual choices that have no semantic signal (`data-variant`, `data-tone`).
3. **The person's settings win.** Colour scheme, contrast, reduced motion and text size come from the operating system unless the person chooses otherwise in the app.
4. **Calm by default.** One accent hue, warm neutral surfaces, hairlines instead of shadows, generous spacing, motion under 200ms and only where it explains a change.
5. **Nothing to install.** No frameworks, icon sets, web fonts or build step: one stylesheet and a folder of small ES modules, loaded through an import map.

## How the standards are met

| Standard | How Groundwork meets it |
| --- | --- |
| WCAG 2.x AA | Text pairs reach 4.5:1 and borders and focus rings 3:1 in both themes; 48px minimum targets (`size-target`); one visible 2px focus style; rem sizing that scales with the browser's text size. |
| Colour-vision deficiencies | Status colours differ in lightness as well as hue (teal success, amber warning, red-orange danger); every status also has a glyph and a lead word, and errors are prefixed "Error:". |
| Reduced motion | Movement (lifts, slides, rotating chevrons, smooth scrolling) is only added inside `prefers-reduced-motion: no-preference`. Under `reduce`, dialogs and menus get a 100ms fade instead, and colour changes keep their timing. |
| High contrast | `prefers-contrast: more` makes muted text near-full ink, hairlines solid, borders 2px; `forced-colors: active` falls back to system colours. |
| Colour scheme | Every colour is `light-dark()`; `color-scheme: light dark` follows the OS. An override lives in `<meta name="color-scheme">`, which the CSS maps back to `color-scheme`, so styling never depends on JavaScript. `<gw-theme-switch>` offers Light, Dark and System. |
| Semantic HTML | Layout keys off `header`, `main`, `aside`, `nav`, `footer`, `article`; there are no layout classes to forget. |
| Baseline only | Relies only on features that are Baseline widely or newly available: cascade layers, nesting, `:has()`, `light-dark()`, `:user-invalid`, popover, invoker commands (`command`/`commandfor`), anchor positioning, `@starting-style`. Newer features are used only as enhancements that fail quietly (`hidden="until-found"`, `interpolate-size`, `overlay`); nothing is polyfilled. |
| Native features first | Buttons, dialogs (opened with `command="show-modal"`), disclosures, selects and the mobile menu (popover) are all native. Custom widgets exist only for Tabs (no native element) and the theme switch, and follow the ARIA Authoring Practices. |
| Security | The modules build DOM with `createElement` and `textContent`, never `innerHTML`; no inline event handlers, no `eval`, no network calls, so it runs under a strict Content Security Policy. |
| No third-party dependencies | System font stacks (from Modern Font Stacks), inline SVG drawn in-house, plain CSS and JavaScript. |
| Cross-browser | Form controls use the standard `appearance: none` so Safari's depth effects, Firefox's and Chrome's own styles give way to one look: text fields, selects, checkboxes, radios, colour pickers, progress bars and meters. Where a part has no standard selector (the colour swatch, progress and meter bars, iOS date values), engine pseudo-elements are used, one rule each, so other engines skip just that rule. Tested in Chromium, Firefox and WebKit (including iPhone emulation), and on a real iPhone in Safari. |
| Responsive | Fluid gutters and headings; the header's links collapse into a popover menu only when they no longer fit (measured, not a fixed breakpoint); a sidebar that stacks below 56rem; tables that scroll inside a focusable region with pinned headers. |

## Getting started

In Claude Code with the Groundwork plugin, run `/groundwork-setup`. By hand: copy everything in the repository's `dist/` folder into a versioned folder in your site, such as `/vendor/groundwork/2.0.1/`. Then:

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light dark">
  <script src="/vendor/groundwork/2.0.1/color-scheme-init.js"></script>
  <script type="importmap">
  {
    "imports": {
      "groundwork": "/vendor/groundwork/2.0.1/index.js",
      "groundwork/tabs": "/vendor/groundwork/2.0.1/tabs.js",
      "groundwork/theme-switch": "/vendor/groundwork/2.0.1/theme-switch.js",
      "groundwork/color-scheme": "/vendor/groundwork/2.0.1/color-scheme.js",
      "groundwork/header": "/vendor/groundwork/2.0.1/header.js",
      "groundwork/fields": "/vendor/groundwork/2.0.1/fields.js",
      "groundwork/dialog": "/vendor/groundwork/2.0.1/dialog.js"
    }
  }
  </script>
  <link rel="modulepreload" href="/vendor/groundwork/2.0.1/header.js">
  <link rel="modulepreload" href="/vendor/groundwork/2.0.1/fields.js">
  <link rel="modulepreload" href="/vendor/groundwork/2.0.1/util.js">
  <link rel="stylesheet" href="/vendor/groundwork/2.0.1/groundwork.css">
  <link rel="stylesheet" href="/app.css">
  <script type="module" src="/app.js"></script>
  <title>Invoices · Ledgerline</title>
</head>
<body>
  <a href="#main">Skip to content</a>
  <header>…</header>
  <main id="main">…</main>
  <footer>…</footer>
</body>
</html>
```

```js
// app.js: import only what this page uses
import 'groundwork/header';
import { focusFirstInvalid } from 'groundwork/fields';
```

### Modules

| Specifier | What it does on import | Exports |
| --- | --- | --- |
| `groundwork/header` | Puts every header's nav links inline when they fit | `initHeader` |
| `groundwork/fields` | Syncs `aria-invalid` with `:user-invalid`, announces errors once | `initFields`, `focusFirstInvalid` |
| `groundwork/tabs` | Defines `<gw-tabs>` | `GwTabs` |
| `groundwork/theme-switch` | Defines `<gw-theme-switch>` (pulls in `color-scheme`) | `GwThemeSwitch` |
| `groundwork/color-scheme` | Follows theme changes made in other tabs | `getColorScheme`, `setColorScheme`, `STORAGE_KEY`, `systemDark` |
| `groundwork/dialog` | Clears `dialog.returnValue` after it is read | none |
| `groundwork` | All of the above, plus a frozen `window.Groundwork` for inline scripts and the console | everything above |

### Why an import map

- **One place for the version.** App code imports `groundwork/tabs`; only the map knows the file lives at `/vendor/groundwork/2.0.1/`. Upgrading is a one-line change, and because each version has its own URL, those files can be served with a year-long `Cache-Control: immutable`.
- **Only what a page needs.** Each feature is its own small module, so a page with no tabs never downloads them.
- **No waterfall.** A browser only discovers a module's imports after downloading it. Add `<link rel="modulepreload">` for the modules a page uses (and `util.js`, which most of them share) so they all download in parallel and arrive already parsed.
- **Rules to keep:** the import map must come before any `type="module"` script; use one map per page; and modules import each other by relative path (`./util.js`), so keep the folder together.

### Content Security Policy

Groundwork needs two things from a strict policy:

- **`img-src 'self' data:`.** The stylesheet draws its notice, checkbox, select and other icons as `data:` SVGs, so a policy with `img-src 'self'` (or `default-src 'self'` and no `img-src`) blocks them and the icons disappear.
- **The import map's hash in `script-src`.** `groundwork/*` modules need only `script-src 'self'`, but the import map is an inline script, so allow it by its hash (`script-src 'self' 'sha256-…'`; most browsers' devtools print the expected hash when they block it), and regenerate the hash whenever the map changes. Avoid inline `type="module"` scripts; put page code in a file like `app.js`.

A policy that works: `default-src 'self'; script-src 'self' 'sha256-…'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'`.

### Restoring a saved theme

Only needed if you offer a theme choice: `color-scheme-init.js` (in `dist/`) is a classic, blocking script that runs right after the `<meta>`, before the import map, and restores a saved choice before first paint. Keep it a separate file (or inline it with a CSP hash):

```js
try { const s = localStorage.getItem('color-scheme'); if (s === 'light' || s === 'dark') document.querySelector('meta[name="color-scheme"]').content = s; } catch {}
```

The design system's previews run from `design-system/components/bundle.js`, a single classic script generated from these modules by `scripts/sync-design-system.mjs`. Use the modules in your apps.

## Customizing

Groundwork lives entirely in cascade layers: `gw.reset`, `gw.tokens`, `gw.base`, `gw.layout`, `gw.components`, `gw.utilities`. **Any CSS you write outside a layer beats all of them**, whatever its specificity, so overrides never need `!important`.

- **Re-theme:** redefine tokens on `:root`, keeping `light-dark()` so both schemes stay covered: `:root { --accent: light-dark(#7a3e1d, #f0b48c); }` Check new pairs against the contrast notes on each token.
- **Adjust one component:** components expose private `--_*` variables (buttons: `--_bg`, `--_ink`, `--_border`, `--_bg-hover`) and the web components expose public `--gw-*` properties.
- **Add your own layer:** declare `@layer gw.reset, gw.tokens, gw.base, gw.layout, gw.components, gw.utilities, app;` and put app styles in `app` to keep them ordered but still above Groundwork.

## Colour

One brand hue (`accent`, a steady blue) over warm, paper-like neutrals. Most screens should be ink on `canvas` and `surface`, with `accent` reserved for links, the primary action and the current location.

- `canvas` is the page; `surface` is anything placed on it (cards, inputs, dialogs); `surface-sunken` is wells and headers.
- `ink` for text, `ink-muted` for secondary text. Both pass 4.5:1 on all three backgrounds in both themes.
- `line` is decoration only. Anything interactive gets a `line-strong` border (3:1).
- Status colours (`success`, `warning`, `danger`, `info`) always come with words and a glyph. Use the `*-subtle` tint as the background and the tone itself for the glyph and lead word.
- Never introduce a second accent hue for decoration. If something needs emphasis, use weight or space first.

## Typography

System fonts, so pages render instantly and feel native on every OS: `system-ui` for everything, `ui-monospace` (with fallbacks) for code. Sizes are in rem and the two largest headings are fluid with `clamp()`.

| Style | Size | Weight | Use |
| --- | --- | --- | --- |
| display | 2–2.5rem | 650 | Once per page, landing or empty states |
| h1 | 1.75–2rem | 650 | Page title, one per page |
| h2 | 1.5rem | 600 | Sections |
| h3 | 1.25rem | 600 | Cards, dialogs, sub-sections |
| body | 1rem / 1.6 | 400 | All running text |
| label | 0.9375rem | 550 | Labels, buttons, table headers |
| small | 0.875rem | 400 | Hints and metadata, in `ink-muted` |

Lines of prose stop at `size-measure` (64ch, about 80 characters). Headings use `text-wrap: balance`, paragraphs `text-wrap: pretty`.

## Space, size and shape

- A 4px-based scale from `space-1` (0.25rem) to `space-8` (4rem). Flow content gets `space-4` between siblings automatically; sections get `space-6`; forms `space-5`.
- Every interactive control is at least `size-target` tall: 3rem (48px), rising to 3.25rem (52px) on touch screens.
- Radii: `radius-sm` for small chips and code, `radius-md` for controls and notices, `radius-lg` for cards and dialogs. `radius-full` only for avatars and pills.
- Elevation is rare: `shadow-raised` for menus, `shadow-overlay` for modal dialogs. Everything else is separated by a `line` hairline or a change of surface.

## Motion

Two durations, `--duration-quick` (120ms, colour and border changes) and `--duration-calm` (200ms, things that move or appear), on one ease-out curve. Motion only confirms a change of state (a dialog arriving, a menu dropping in, a chevron turning). Nothing loops, bounces or plays on load. Movement is opt-in: it is written inside `prefers-reduced-motion: no-preference`, and under `reduce` overlays fade in `--duration-fade` (100ms) instead.

## Writing

- Plain words over product jargon: "Invoices", not "Revenue Hub". Write for someone in a hurry.
- Buttons are verbs that name the outcome: "Save changes", "Delete project". Avoid "OK", "Submit", "Yes".
- Labels are short nouns; hints explain why we ask; errors say what to do ("Use at least 3 characters").
- Sentence case everywhere. No exclamation marks in system messages.
- Confirmations repeat the consequence: "This removes the project for everyone. You can't undo this."

## Iconography

No icon library. Groundwork's own glyphs are `--icon-*` tokens (single-colour SVG data URIs drawn with `mask`, so they take the text colour). Draw the few icons your app needs as inline SVG on a 24px grid, 1.75–2px round strokes, `stroke="currentColor"`, so they take the text colour and work in forced-colours mode. Decorative icons get `aria-hidden="true"`; an icon alone in a button needs an `aria-label` on the button. Never use an icon without a text label in navigation.

## Theme choice

Most apps should simply follow the operating system. If you offer a choice, put `<gw-theme-switch>` on a settings page or panel rather than in the header: pinning a scheme is a rare, deliberate decision, and the switch always includes System so people can go back.

## Accessibility checklist for every screen

- One `h1`, headings in order, landmarks (`header`, `nav`, `main`, `footer`) present, skip link first.
- Every control reachable and operable by keyboard, with the visible focus ring.
- Every input has a visible label, a `name` and the right `autocomplete` token (see FormField); required fields use `required`; error messages are linked with `data-error` so they are announced only once they apply.
- Status updates use `role="status"`; only blocking errors use `role="alert"`.
- Checked at 200% zoom, at 320px wide, with dark mode, increased contrast and reduced motion on.

## Browser support

Current and previous major versions of Safari (WebKit), Firefox (Gecko) and Chrome (Blink), on desktop and mobile. Groundwork's core relies only on features that are Baseline newly or widely available. Features not yet in Baseline appear only as enhancements that degrade to working behaviour: `hidden="until-found"` (hidden tab panels stay findable), `interpolate-size` (disclosures slide), `overlay` (exit fades). Features it waits for: `focusgroup` for tabs, `closedby` on dialogs and `field-sizing`.

### Tested

| Where | How | Result |
| --- | --- | --- |
| Chromium 158, Firefox 155, WebKit 26.6 | Automated suite: navigation, tabs, form validation, dialog, disclosure, theme switch, import map, contrast and reduced-motion preferences, every input type measured for overflow | All pass, light and dark |
| WebKit 26.6 emulating iPhone 15 | Same suite at 393px | No overflow, no errors |
| Safari on iPhone | Device check page, every component and input type | No overflow or display issues, light and dark (5 December 2026) |
| Not yet checked | Safari on macOS; Windows High Contrast with the custom checkboxes and radios | |

## Components

| Component | Element | Needs JS |
| --- | --- | --- |
| Button | `button` | No |
| FormField | `label` + `input`/`select`/`textarea`, `fieldset` | Only to sync `aria-invalid` |
| Navigation | `header` > `nav` > `button` + `ul[popover]`, `aside nav` | Only to go inline when the links fit |
| Tabs | `<gw-tabs>` around `section`s | Yes (degrades to sections) |
| Disclosure | `details` / `summary` | No |
| Dialog | `dialog` + `command="show-modal"` | No |
| Notice | `[role="note" / "status" / "alert"]` | No |
| Table | `table` in a focusable region | No |
| ThemeSwitch | `<gw-theme-switch>` | Yes |

Cards need no component: an `article` inside a list, grid or section gets a `surface` card with `radius-lg`. Layout helpers `data-stack`, `data-cluster` and `data-grid` cover the common vertical stack, wrapping row and responsive grid.

## Resources

- [ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/)
- [OWASP Cheat Sheet Series](https://cheatsheetseries.owasp.org/)
- [Modern Web Guidance](https://developer.chrome.com/docs/modern-web-guidance)
- [Modern Font Stacks](https://modernfontstacks.com/)
- [MDN Web Docs](https://developer.mozilla.org/en-US/)
