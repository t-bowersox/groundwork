# Table

Plain `<table>` styling for data, with a focusable scroll region for narrow screens.

## Markup
```html
<div role="region" aria-labelledby="inv-cap" tabindex="0">
  <table>
    <caption id="inv-cap">Recent invoices</caption>
    <thead><tr><th scope="col">Invoice</th><th scope="col" data-align="end">Amount (USD)</th></tr></thead>
    <tbody>…</tbody>
  </table>
</div>
```
- Always a `<caption>` (it can be visually hidden with `data-visually-hidden`) and `scope` on header cells.
- Units go in the header, not every cell. Numbers use tabular figures; right-align them with `data-align="end"`.
- The region wrapper scrolls sideways on small screens and is keyboard-focusable so the overflow can be reached. Column headers stay pinned while it scrolls; set `--table-max-height` on the region to scroll long tables inside it.
- Use `<th scope="row">` for the first cell of each row when it names the row.
- Mark a selected row with `aria-selected="true"`.

## Tokens
Header `surface-sunken` with `ink-muted` label text, rules `line`, body `surface`, row hover a half-tint of `accent-subtle`, cell padding `space-3`.
