# Notice

A tinted message box with a glyph and a bold lead word, for information, success, warnings and errors.

## Pick the role
- `role="note"` (usually on `<aside>`): static information that was on the page from the start.
- `role="status"`: a polite live update ("Saved."). Put the empty element in the page first, then fill it, so screen readers announce it.
- `role="alert"`: urgent and interruptive. Only for errors that block the task.

Add `data-tone="success" | "warning" | "danger"`; no tone means info.

## Writing
Lead with a bold word or two that carries the meaning on its own ("Payment failed."), then one sentence on what to do. Each tone has its own glyph, so meaning never rests on colour.

## Tokens
Background `<tone>-subtle`, glyph and lead in `<tone>`, body in `ink`, border at 35% of the tone, `radius-md`. Every pair passes 4.5:1 in both themes.
