# ThemeSwitch

`<gw-theme-switch>` lets people choose Light, Dark or System; System follows the operating system and shows what it currently is.

Load it with `import 'groundwork/theme-switch'`.

## Markup
```html
<gw-theme-switch></gw-theme-switch>
```
- Belongs on a settings page or panel. Most apps should just follow the OS; a switch that is always in the header suggests a choice few people need.
- Renders a native radio group in a `<fieldset>`, so arrow keys and screen readers work as for any radios. The System option reads "System (light)" or "System (dark)" and updates when the OS changes.
- It sets `<meta name="color-scheme">` to `light`, `dark` or `light dark`. The stylesheet maps that back to `color-scheme`, so with no script the page still follows the OS.
- The choice is saved in `localStorage` (key `color-scheme`) unless you add `no-persist`; choosing System removes it. Other open tabs follow along.
- Add the one-line `color-scheme-init.js` from the README so a saved choice applies before first paint.
- Attributes: `label` (default "Colour theme"), `icons-only` (icons with visually hidden names), `no-persist`. Property `value` (`light`, `dark`, `system`); event `gw-theme-change`. From script: `import { setColorScheme } from 'groundwork/color-scheme'`, then `setColorScheme('dark')`.

## Style API
`--gw-switch-track`, `--gw-switch-thumb`, `--gw-switch-ink`, `--gw-switch-ink-selected`, `--gw-switch-radius`.
