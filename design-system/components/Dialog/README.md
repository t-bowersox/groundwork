# Dialog

The native `<dialog>`, always opened as a modal, for confirmations and short focused tasks.

## Markup
```html
<button type="button" data-variant="danger" command="show-modal" commandfor="confirm-delete">Delete project…</button>
<dialog id="confirm-delete" aria-labelledby="confirm-title">
  <h1 id="confirm-title">Delete “Q3 forecast”?</h1>
  <p>This removes the project and its files for everyone. You can’t undo this.</p>
  <form method="dialog">
    <footer>
      <button value="cancel" data-variant="secondary" autofocus>Keep project</button>
      <button value="delete" data-variant="danger">Delete project</button>
    </footer>
  </form>
</dialog>
```
- Open it with `command="show-modal"` and `commandfor` (no JavaScript), or `dialog.showModal()` from script. Never with `show()` or the `open` attribute.
- The browser makes the page inert, keeps focus inside, closes on Esc and the back gesture, and returns focus to the opener. Don't add `role="dialog"`, `aria-modal`, a focus trap or an Esc handler.
- The title is an `h1` (the first heading in the dialog's scope), styled at h3 size, and names the dialog through `aria-labelledby`.
- Put `autofocus` on the safe action in a destructive confirmation, and on the first field in a form.
- Read the choice from `dialog.returnValue` in a `close` listener; `""` means it was dismissed. `groundwork/dialog` clears it afterwards so a stale value never leaks.
- Scrolling inside the dialog or over its backdrop never scrolls the page behind it, and the page's own scrollbar is left alone.
- It fades in, with a short lift when motion is welcome, and fades out where the browser supports exit transitions.
- For panels people work alongside (find bars, inspectors), use `<dialog popover>` with a visible close button instead.

## Tokens
`surface`, `line` outline, `shadow-overlay`, `radius-lg`, padding `space-5`, backdrop ink at 40% (60% dark). Max width 32rem.
