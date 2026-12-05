/**
 * Colour scheme override: get and set the page's <meta name="color-scheme">.
 *   import { setColorScheme } from 'groundwork/color-scheme';
 */

/* ───────────── Colour scheme ─────────────
 * The override lives in <meta name="color-scheme">: "light dark" follows the OS,
 * "light" or "dark" pins it. CSS maps the meta back to color-scheme, so this
 * module only ever updates the meta and remembers the choice.
 */
export const STORAGE_KEY = 'color-scheme';
const SCHEMES = new Set(['light', 'dark']);
/** MediaQueryList for the OS dark preference (null where matchMedia is missing). */
export const systemDark = globalThis.matchMedia?.('(prefers-color-scheme: dark)') ?? null;

const schemeMeta = () => {
  let meta = document.querySelector('meta[name="color-scheme"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.name = 'color-scheme';
    meta.content = 'light dark';
    document.head.append(meta);
  }
  return meta;
};

const readStored = () => {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return SCHEMES.has(value) ? value : null;
  } catch {
    return null; // storage blocked
  }
};

/** @returns {'light' | 'dark' | 'system'} */
export const getColorScheme = () => {
  const content = schemeMeta().content.trim();
  return SCHEMES.has(content) ? content : 'system';
};

/** @param {'light' | 'dark' | 'system'} value */
export const setColorScheme = (value, { persist = true } = {}) => {
  const scheme = SCHEMES.has(value) ? value : 'system';
  schemeMeta().content = scheme === 'system' ? 'light dark' : scheme;
  if (persist) {
    try {
      if (scheme === 'system') localStorage.removeItem(STORAGE_KEY);
      else localStorage.setItem(STORAGE_KEY, scheme);
    } catch {
      // Storage blocked: the choice still applies to this page.
    }
  }
  document.dispatchEvent(new CustomEvent('gw-color-scheme-change', { detail: { value: scheme } }));
};

// Another tab changed the choice: follow it.
globalThis.addEventListener('storage', (event) => {
  if (event.key === STORAGE_KEY || event.key === null) {
    setColorScheme(readStored() ?? 'system', { persist: false });
  }
});
