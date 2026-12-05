# Groundwork

A calm, dependency-free design system for web apps: one stylesheet that styles plain semantic HTML, a few small ES modules loaded through an import map, and tokens that follow each person's light, dark, contrast and motion settings.

It is also a Claude Code plugin. Its skill guides coding agents to build UI with Groundwork and the [UX standards](skills/groundwork/references/ux-standards.md) it implements, and its commands set up, update and check projects that use it.

**Live previews and docs:** <https://t-bowersox.github.io/groundwork/>

- **Accessible:** WCAG 2.x AA contrast in light and dark, 48px targets, one visible focus style, colour never the only signal.
- **Respects the person's settings:** colour scheme, increased contrast, forced colours, reduced motion and text size.
- **Native first:** buttons, dialogs, popover menus, disclosures and form controls are real HTML elements. Custom elements exist only for tabs and the theme switch.
- **Nothing to install:** no frameworks, icon sets, web fonts or build step. Only Baseline browser features, no polyfills.
- **Consistent in Safari, Firefox and Chrome:** tested in Chromium, Firefox and WebKit on every push, and on a real iPhone.

## Use it with Claude Code

Add both marketplaces (Groundwork depends on Google's [Modern Web Guidance](https://github.com/GoogleChrome/modern-web-guidance) plugin, which installs with it), then install:

```text
/plugin marketplace add GoogleChrome/modern-web-guidance
/plugin marketplace add t-bowersox/groundwork
/plugin install groundwork@groundwork
```

Then, in a project:

| Command | What it does |
| --- | --- |
| `/groundwork-setup` | Copies Groundwork into `vendor/groundwork/<version>/`, wires up the import map and stylesheet, records the version in `.groundwork.json`, adds a browser-support policy to `CLAUDE.md`, and runs a first check. |
| `/groundwork-update` | Moves the project to the plugin's Groundwork version, following the changelog. |
| `/groundwork-check` | Checks pages, styles and scripts: labels, `name` and `autocomplete`, focus outlines, `innerHTML`, inline handlers, `:invalid`, and more. |

The `groundwork` skill loads by itself whenever an agent works on UI in a project that uses Groundwork.

**Staying current:** turn on auto-update for the `groundwork` marketplace (in `/plugin`, under Marketplaces), or run `/plugin marketplace update groundwork`. New guidance reaches every project straight away. Each app keeps its own pinned copy of the files, and moves to a new version only when you run `/groundwork-update`.

## Use it by hand

Copy everything in [`dist/`](dist) into your site at `/vendor/groundwork/2.0.0/`, then follow **Getting started** in the [design system guide](design-system/README.md#getting-started): the `<head>` setup, the import map, which modules to import, and the Content Security Policy.

## What's here

| Path | What |
| --- | --- |
| `dist/` | What apps load: `groundwork.css`, `color-scheme-init.js` and the ES modules. |
| `design-system/` | The design system guide: foundations, tokens and a guide plus live preview per component. |
| `skills/groundwork/` | The agent skill, your UX standards, and the decisions behind Groundwork. |
| `commands/` | `/groundwork-setup`, `/groundwork-update`, `/groundwork-check`. |
| `scripts/` | The project checker, the contrast checker, and maintenance scripts. |
| `examples/basic/` | A small app wired up the recommended way. |
| `site/` | The public site's icons; `scripts/build-site.mjs` builds the rest from each release. |
| `tests/` | The Chromium, Firefox and WebKit suite and a device-check page for real hardware. |

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Changes are listed in [CHANGELOG.md](CHANGELOG.md).

## License

[MIT](LICENSE)
