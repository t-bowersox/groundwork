# Button

Native `<button>` elements for every action; the submit button of a form is automatically the primary one.

## Use
- Use `<button>` for actions and `<a href>` for navigation. Never put `role="button"` on a link or a `div`, and don't use `<input type="button|submit|reset">`; Groundwork styles only `<button>`.
- One primary action per view. Inside a `<form>`, any button without `type="button"` or `type="reset"` renders as primary (accent fill), because submitting is the form's main action. Mark other submit buttons `data-variant="secondary"`.
- Outside a form, and for extra submit buttons inside one, set `data-variant`: `primary`, `secondary` (the default look), `quiet` (text-only, for low-emphasis actions such as "Learn more") or `danger` (destructive, always with a confirming Dialog).
- Give every button outside a submit role `type="button"`.
- Don't disable a submit button to block validation; let people submit and see the errors. Disable it only after a valid submit, to prevent double posts.
- Labels are verbs that say what happens: "Save changes", "Delete project". Not "OK", "Submit" or "Yes".
- Icon-only buttons need `aria-label`; give the SVG `aria-hidden="true"`.

## States
- `disabled` removes the button from the tab order; prefer `aria-disabled="true"` when people should still find it and learn why it is unavailable (pair it with a hint).
- While work is in progress set `aria-busy="true"` and `aria-disabled="true"` and change the label ("Saving…").

## Tokens
Fill `accent` / `on-accent` (primary), `danger` / `on-danger` (danger), `surface` + `line-strong` border (secondary). Height is at least `size-target` (48px, or 52px on touch screens), radius `radius-md`, padding `space-2` × `space-4`.

## Consumer provides
The label text, the `type` inside forms, and `aria-label` for icon-only buttons.
