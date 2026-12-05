# FormField

Labelled inputs, selects, textareas, checkboxes and radios, styled from the plain elements with no wrapper classes.

## Markup
```html
<div>
  <label for="email">Email address</label>
  <small id="email-hint">We only use this to send receipts.</small>
  <input id="email" name="email" type="email" autocomplete="email" required
         aria-describedby="email-hint" data-error="email-error">
  <small id="email-error" data-tone="danger">Enter an email address like name@example.com.</small>
</div>
```
- Every control has a visible `<label>` before it (tied by `for`/`id`); checkboxes and radios sit inside their label, before the text. Placeholders are examples, never labels.
- `required` adds a red "*" to the label (hidden from screen readers, which announce "required" themselves).
- Hints are a `<small>` between the label and the control, in `aria-describedby`. Above the control, autocomplete pop-ups can't cover them. Errors go after the control.
- 2–5 exclusive options: radios in a `<fieldset>` with a `<legend>`. Six or more: `<select>`.
- Use the right `type`, `name`, `autocomplete`, `inputmode` and `enterkeyhint`; turn off autocorrect on emails, usernames and codes. See Autocomplete below.

## Autocomplete
`autocomplete` tells the browser and password manager what a field holds, so they can fill it correctly. It is required for fields about the person (WCAG 1.3.5) and is the attribute most often got wrong.

| Field | `type` | `autocomplete` |
| --- | --- | --- |
| Full name | `text` | `name` (one field; don't split into first and last for a global audience) |
| Email on a contact or profile form | `email` | `email` |
| Email or username on a sign-in form | `email` or `text` | `username` |
| Password when signing in | `password` | `current-password` |
| New password, and its confirmation, on sign-up or change | `password` | `new-password` on both |
| One-time code from SMS or an authenticator app | `text` + `inputmode="numeric"` | `one-time-code` |
| Phone | `tel` | `tel` |
| Address (international) | `textarea` | `street-address` |
| Address in separate fields | `text` | `address-line1`, `address-line2`, `address-level2` (city), `address-level1` (state or province) |
| Postal code | `text` (never `number`) | `postal-code` |
| Country, values are ISO codes | `select` | `country` (`country-name` if the values are names) |
| Company | `text` | `organization` |
| Card number, expiry, security code, name on card | `text` + `inputmode="numeric"` | `cc-number`, `cc-exp`, `cc-csc`, `cc-name` |

Rules:
- Every field that collects something about the person gets a token from the HTML spec's list, and its `type` must agree with it (`autocomplete="email"` on `type="email"`).
- Every field also has a `name`; autofill and password managers use both.
- Where a form collects two addresses, prefix the tokens: `shipping street-address`, `billing postal-code`.
- Use `autocomplete="off"` only for values that are never the person's own reusable data: a new workspace name, a search-within-results box, a CAPTCHA. Never on sign-in, password, one-time-code or payment fields, and never on the whole `<form>`; it breaks password managers, and browsers ignore it on password fields anyway.
- On a change-password form, include the username (it can be a hidden `autocomplete="username"` field) so password managers know whose password to update.
- Don't invent values: an unknown token is treated as if `autocomplete` were missing.

## Selects
- Use `<select>` for six or more exclusive options; fewer are radios.
- Drop-down selects are restyled with the standard `appearance: none`: Groundwork draws the box and arrow so it looks the same in every engine (no `-webkit-` rules), and the open list stays the platform's own, including the iOS picker wheel. Multi-select and `size` list boxes keep their native look, and Windows High Contrast gets the native control back.
- For a required choice, make the first option a prompt with an empty value: `<option value="">Choose a country</option>`.
- Fully custom pickers (`appearance: base-select`, `::picker(select)`) aren't Baseline yet (no Firefox support), so Groundwork doesn't use them.

## Validation
- Use native constraints (`required`, `type`, `minlength`, `pattern`). Fields turn red only after the person has interacted with them (`:user-invalid`), never while they first type.
- Point `data-error` at the error message instead of listing it in `aria-describedby`. The message stays hidden until the field is invalid; `groundwork/fields` then sets `aria-invalid`, adds the message to `aria-describedby` and announces it once, politely, after the person leaves the field.
- Server-side errors: render `aria-invalid="true"` on the control and the error in `aria-describedby`; the message shows straight away.
- On a failed submit, move focus to the first invalid field (`focusFirstInvalid(form)` from `groundwork/fields` for `novalidate` forms).
- The stylesheet prefixes errors with "Error:" so the state never depends on colour.

## Tokens
Border `line-strong` (3:1 on `surface`), focus `focus-ring`, invalid `danger` at 2px, hint text `ink-muted`, label style `label`. Controls are at least `size-target` tall (48px, or 52px on touch screens), text at least 16px, and capped at 32rem wide.
