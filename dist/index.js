/**
 * Groundwork behaviour, everything at once. No dependencies, no build step, safe under a strict CSP.
 * Each feature is also its own module, so a page can import only what it uses:
 *   groundwork/tabs  groundwork/theme-switch  groundwork/color-scheme
 *   groundwork/header  groundwork/fields  groundwork/dialog
 * Everything is progressive enhancement: without it, every component still works as plain HTML.
 */
import { GwTabs } from './tabs.js';
import { GwThemeSwitch } from './theme-switch.js';
import { getColorScheme, setColorScheme, STORAGE_KEY } from './color-scheme.js';
import { initHeader } from './header.js';
import { initFields, focusFirstInvalid } from './fields.js';
import './dialog.js';

export { GwTabs, GwThemeSwitch, getColorScheme, setColorScheme, STORAGE_KEY, initHeader, initFields, focusFirstInvalid };

/** For inline scripts and the browser console; modules should import instead. */
globalThis.Groundwork = Object.freeze({
  version: '2.0.0',
  GwTabs,
  GwThemeSwitch,
  getColorScheme,
  setColorScheme,
  initHeader,
  initFields,
  focusFirstInvalid,
  STORAGE_KEY,
});
