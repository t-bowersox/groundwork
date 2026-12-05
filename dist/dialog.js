/**
 * Dialogs: clears returnValue after close listeners have read it.
 *   import 'groundwork/dialog';
 */

/* ───────────── Dialog: clear returnValue after it has been read ───────────── */
document.addEventListener('close', (event) => {
  const dialog = event.target;
  if (!(dialog instanceof HTMLDialogElement)) return;
  // Let other close listeners read it first, so a later Esc never reuses a stale value.
  setTimeout(() => { dialog.returnValue = ''; });
}, true);
