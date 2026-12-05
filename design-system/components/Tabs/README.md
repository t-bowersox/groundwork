# Tabs

`<gw-tabs>` turns a run of `<section>`s into an accessible tab set, and leaves them as readable stacked sections when JavaScript is off.

Load it with `import 'groundwork/tabs'`.

## Markup
```html
<gw-tabs label="Project settings">
  <section><h2>General</h2>…</section>
  <section><h2>Members</h2>…</section>
</gw-tabs>
```
- Each section's first heading becomes its tab label (or set `data-tab="Label"`). The heading stays in the panel, visually hidden, so the document outline survives; add `data-keep` to show it.
- Attributes: `label` (accessible name of the tab list) or `labelledby`; `selected` (zero-based index, reflects). Property `selected`. Event `gw-tab-change` with `detail.index`, `detail.tab`, `detail.panel`.
- Never use tabs for page navigation; that is a Navigation.

## Behaviour
- Selection follows focus: Left/Right (and Up/Down) move and select, Home/End jump to the ends, only the selected tab is in the Tab order, and arrows flip in right-to-left pages.
- Hidden panels use `hidden="until-found"`, so the browser's find-in-page still searches them and selects their tab on a match (Chrome and Firefox; Safari hides them normally).
- A panel with nothing focusable inside becomes a tab stop itself, so keyboard users can reach and scroll its content.
- Tabs stay on one row; extra tabs scroll sideways and the selected one is kept in view.
- The selected tab is marked by colour and a 3px underline drawn with a border, which survives forced colours. Nothing changes a tab's size.
- Before the script loads, the element is hidden for at most 2 seconds, then shown as plain sections if it never upgrades.

## When not to use
Tabs hide content. Use them for parallel views of one thing (settings groups). For a sequence use separate pages; for content people need to compare, show it all.

## Style API
`--gw-tabs-gap`, `--gw-tabs-ink`, `--gw-tabs-ink-selected`, `--gw-tabs-indicator`, `--gw-tabs-indicator-size`, `--gw-tabs-rule`, `--gw-tabs-panel-gap`.
