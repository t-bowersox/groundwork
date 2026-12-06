# Notice

A tinted message box with a glyph and a bold lead word, for information, success, warnings and errors.

## Pick the role
- `role="note"` (usually on `<aside>`): static information that was on the page from the start.
- `role="status"`: a polite live update ("Saved."). Put the empty element in the page first, then fill it, so screen readers announce it.
- `role="alert"`: urgent and interruptive. Only for errors that block the task.

Add `data-tone="success" | "warning" | "danger"`; no tone means info.

## Waiting live regions
An empty `role="status"` or `role="alert"` shows nothing and takes no space: no box, no glyph, no gap. The notice appears when you fill it and disappears when you empty it again (`element.replaceChildren()`).
- Keep the waiting element truly empty, with no spaces or line breaks inside: `<div role="status" id="save-status"></div>`. Whitespace counts as content and draws an empty box.
- Never hide a waiting live region with `hidden` or `display: none`. Screen readers only announce changes to regions that were already in the page.

## Writing
Lead with a bold word or two that carries the meaning on its own ("Payment failed."), then one sentence on what to do. Each tone has its own glyph, so meaning never rests on colour.

## Tokens
Background `<tone>-subtle`, glyph and lead in `<tone>`, body in `ink`, border at 35% of the tone, `radius-md`. Every pair passes 4.5:1 in both themes.
