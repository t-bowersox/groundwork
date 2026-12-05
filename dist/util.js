/** Shared helpers for Groundwork modules. */

/** Runs `fn` once the document has been parsed (immediately if it already has). */
export const whenParsed = (fn) => {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', fn, { once: true });
  } else {
    fn();
  }
};

let uid = 0;
/** A page-unique id with the given prefix. */
export const nextId = (prefix) => `${prefix}-${++uid}`;
