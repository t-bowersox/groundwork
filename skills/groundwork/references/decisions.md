# Groundwork decisions

Choices Groundwork made on purpose, most of them after checking Modern Web Guidance. When a guide, a habit or another tool suggests otherwise, follow this file and the user's standards. Each entry says what to do, what not to do, and why.

## Platform and dependencies

| Do | Don't | Why |
| --- | --- | --- |
| Use only Baseline (widely or newly available) features; newer ones only as enhancements that still work without them | Load polyfills (popover, invoker commands, `focusgroup`, `:user-invalid`) | The standards allow Baseline only and no third-party code. |
| Ship ES modules through an import map, from a versioned folder you host | Use a CDN, npm package or bundler for Groundwork | A CDN is a third-party runtime dependency; a versioned folder can be cached forever and upgraded in one line. |
| Draw icons as `data:` SVGs in the stylesheet, and document that a CSP needs `img-src 'self' data:` | Ship icon files, or an icon font | One stylesheet, no extra requests, nothing else to vendor. `data:` images can't run script, so allowing them in `img-src` doesn't weaken script protection. |
| Keep classic `color-scheme-init.js` as a blocking script in `<head>` | Inline it without a CSP hash | It must run before first paint; a strict CSP blocks unhashed inline scripts. |

## Colour scheme

| Do | Don't | Why |
| --- | --- | --- |
| Follow the OS by default; put the override in `<meta name="color-scheme">` and let CSS map it back | Toggle a `.dark` class from JavaScript | CSS must not depend on JS; with no script the page still follows the OS. (Modern Web Guidance: `dark-mode-toggle`.) |
| Offer `<gw-theme-switch>` on a settings page, with Light, Dark and "System (current)" | Put a permanent theme toggle in the header | Pinning a scheme is rare and deliberate. |
| Write every colour as `light-dark()` | Duplicate tokens in `prefers-color-scheme` blocks | One declaration per token; the theme override works through `color-scheme`. |

## Components

| Do | Don't | Why |
| --- | --- | --- |
| Restyle selects with `appearance: none` and Groundwork's arrow; keep the native picker | Use `appearance: base-select` / `::picker(select)`, or build a custom listbox | Customizable select is not Baseline (no Firefox). |
| Draw checkboxes and radios with `appearance: none` and a masked mark | Rely on `accent-color` alone | Safari's tick contrast varies with the colour (Modern Web Guidance: `checkbox`). |
| Use `appearance: none` on text, date, time and search fields | Add `-webkit-appearance` rules, or let iOS draw inset shadows | One look in every engine; pickers and clear buttons are kept. |
| Collapse the header's links into a popover only when they don't fit (measured by `groundwork/header`) | Collapse at a fixed breakpoint, or put `popover` on the `<nav>` | The landmark must always exist; a breakpoint breaks with new links, translations or larger text (`navbar`). |
| Build tabs with `<gw-tabs>` (roving tabindex, selection follows focus, `hidden="until-found"`) | Use `focusgroup`, `aria-controls` on tabs, or tabs for page navigation | `focusgroup` isn't Baseline; `aria-controls` helps no screen reader (`tabs`). |
| Mark the selected tab and current page with colour plus a border-drawn bar | Use `box-shadow` or colour alone | Forced colours remove shadows; colour alone fails WCAG 1.4.1. |
| Open dialogs with `command="show-modal"`; title is an `h1`; `autofocus` on the safe action | Add `role="dialog"`, `aria-modal`, focus traps, or lock scrolling on `html`/`body` | The native modal does all of that; `overscroll-behavior` on the dialog and backdrop stops scroll chaining (`dialog`). |
| Use `<details>` for disclosure, non-exclusive by default | Put headings in `<summary>`, add arrow-key handling, or default to exclusive accordions | Screen readers drop headings in summary; arrows scroll (`accordion`). |
| Show errors only after interaction (`:user-invalid`), link them with `data-error`, announce once | Use `:invalid`, or reference the error from `aria-describedby` in markup | Premature errors and announcements (`accessible-error-announcement`). |
| Put hints between the label and the control | Put hints below the control | Autocomplete pop-ups cover them. |
| Leave a waiting live region in the page, empty and unstyled (Groundwork draws nothing for an empty `role="status"` or `role="alert"`) | Hide it with `hidden` or `display: none` until there's a message | Screen readers only announce changes to regions already in the accessibility tree (`accessibility`). |

## CSS

| Do | Don't | Why |
| --- | --- | --- |
| Keep Groundwork in cascade layers; write app CSS unlayered or in a later layer | Fight specificity with `!important` or BEM | Unlayered CSS always wins over layers. |
| Reset specific elements | Style `*` | Global resets can't be overridden by components or lower layers (`css`). |
| Add movement only inside `prefers-reduced-motion: no-preference`; keep colour transitions | Zero every duration globally | A global reset also kills harmless colour feedback (`motion`). |
| Keep `scrollbar-width` at `auto` | Use `thin` or `none` | Thin thumbs are too small for some people (`browser-ui-theming`). |
| Cap running text at about 80 characters (`--size-measure`) | Let paragraphs run full width | Readability (`typography`). |
| Use `--size-target` (48px, 52px on touch) for every control | Size controls below 44px | Target size (`forms`, `accessibility`). |
