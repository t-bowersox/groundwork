/**
 * Form fields: keeps aria-invalid in step with :user-invalid and announces each error once.
 *   import { focusFirstInvalid } from 'groundwork/fields';
 */
import { whenParsed } from './util.js';

/* ───────────── Form fields: aria-invalid follows :user-invalid ─────────────
 * <input id="email" type="email" required data-error="email-error" aria-describedby="email-hint">
 * <small id="email-hint">…</small>
 * <small id="email-error" data-tone="danger">Enter an email address like name@example.com.</small>
 * The error is listed in aria-describedby only while it shows, and announced once,
 * politely, after the user leaves the field. A server-set aria-invalid="true" is left alone.
 */
const FIELD = 'input, select, textarea';
const flagged = new WeakSet();
const announced = new WeakSet();
let announcer = null;
let announceTimer = 0;
let announcedField = null;

const linkError = (field, shown) => {
  const errorId = field.dataset.error;
  if (!errorId) return;
  const ids = (field.getAttribute('aria-describedby') ?? '')
    .split(/\s+/)
    .filter((id) => id && id !== errorId);
  if (shown) ids.push(errorId);
  if (ids.length > 0) field.setAttribute('aria-describedby', ids.join(' '));
  else field.removeAttribute('aria-describedby');
};

/** Text as a screen reader reads it: aria-hidden parts left out. */
const spokenText = (node) => {
  const copy = node.cloneNode(true);
  for (const hidden of copy.querySelectorAll('[aria-hidden="true"]')) hidden.remove();
  return copy.textContent.replace(/\s+/g, ' ').trim();
};

const announceError = (field) => {
  const error = document.getElementById(field.dataset.error);
  if (!error) return;
  if (!announcer) {
    announcer = document.createElement('div');
    announcer.setAttribute('aria-live', 'polite');
    announcer.setAttribute('data-visually-hidden', '');
    document.body.append(announcer);
  }
  const label = field.labels?.[0] ? `${spokenText(field.labels[0])}: ` : '';
  clearTimeout(announceTimer);
  announcer.textContent = '';
  announcedField = field;
  // Wait until the screen reader has announced whatever receives focus next.
  announceTimer = setTimeout(() => {
    announcer.textContent = `${label}Error: ${spokenText(error)}`;
  }, 500);
};

const syncField = (field, { announce = false } = {}) => {
  if (!(field instanceof Element) || !field.matches(FIELD) || !field.hasAttribute('data-error')) return;

  if (field.matches(':user-invalid')) {
    if (announce && !announced.has(field)) {
      announceError(field);
      announced.add(field);
    }
    field.setAttribute('aria-invalid', 'true');
    linkError(field, true);
    flagged.add(field);
  } else if (flagged.has(field) || field.getAttribute('aria-invalid') !== 'true') {
    field.setAttribute('aria-invalid', 'false');
    linkError(field, false);
    flagged.delete(field);
    announced.delete(field);
    if (announcedField === field && announcer) {
      clearTimeout(announceTimer);
      announcer.textContent = '';
    }
  }
};

/** Brings every field with data-error under `root` to its starting state. */
export const initFields = (root = document) => {
  for (const field of root.querySelectorAll('[data-error]')) syncField(field);
};

/** Focuses and returns the first invalid control in a form (for novalidate forms). */
export const focusFirstInvalid = (form) => {
  const first = form.querySelector(':invalid, [aria-invalid="true"]');
  first?.focus();
  return first;
};

document.addEventListener('blur', (event) => syncField(event.target, { announce: true }), true);
document.addEventListener('change', (event) => syncField(event.target, { announce: true }), true);
document.addEventListener('input', (event) => {
  if (event.target.hasAttribute?.('aria-invalid')) syncField(event.target);
});
// A failed submit marks untouched required fields too; focus moving to the first one reads its error.
document.addEventListener('invalid', (event) => {
  announced.add(event.target);
  syncField(event.target);
}, true);
document.addEventListener('reset', (event) => {
  setTimeout(() => {
    for (const field of event.target.elements ?? []) syncField(field);
  });
}, true);

whenParsed(() => initFields());
