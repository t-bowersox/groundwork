/**
 * <gw-theme-switch>: Light / Dark / System, for a settings page.
 *   import 'groundwork/theme-switch';
 */
import { nextId } from './util.js';
import { getColorScheme, setColorScheme, systemDark } from './color-scheme.js';

/* ───────────── <gw-theme-switch> ─────────────
 * A native radio group: Light / Dark / System (currently …).
 * Meant for a settings page or panel; most apps should simply follow the OS.
 */
const CHOICES = [
  { value: 'light', label: 'Light', icon: [['circle', { cx: 12, cy: 12, r: 4 }], ['path', { d: 'M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4' }]] },
  { value: 'dark', label: 'Dark', icon: [['path', { d: 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z' }]] },
  { value: 'system', label: 'System', icon: [['rect', { x: 3, y: 4, width: 18, height: 12, rx: 2 }], ['path', { d: 'M8 20h8M12 16v4' }]] },
];

const SVG_NS = 'http://www.w3.org/2000/svg';

const svgIcon = (parts) => {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  for (const [tag, attributes] of parts) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, String(value));
    svg.append(node);
  }
  return svg;
};

export class GwThemeSwitch extends HTMLElement {
  #inputs = new Map();
  #systemNote = null;
  #listeners = null;

  connectedCallback() {
    if (this.#inputs.size === 0) this.#render();
    // One AbortController removes every listener on disconnect.
    this.#listeners = new AbortController();
    const { signal } = this.#listeners;
    document.addEventListener('gw-color-scheme-change', () => this.#sync(), { signal });
    systemDark?.addEventListener('change', () => this.#sync(), { signal });
    this.#sync();
  }

  disconnectedCallback() {
    this.#listeners?.abort();
    this.#listeners = null;
  }

  get value() { return getColorScheme(); }
  set value(scheme) {
    setColorScheme(scheme, { persist: !this.hasAttribute('no-persist') });
    this.dispatchEvent(new CustomEvent('gw-theme-change', { bubbles: true, detail: { value: getColorScheme() } }));
  }

  #render() {
    const name = nextId('gw-scheme');
    const iconsOnly = this.hasAttribute('icons-only');
    const fieldset = document.createElement('fieldset');
    const legend = document.createElement('legend');
    legend.textContent = this.getAttribute('label') ?? 'Colour theme';
    fieldset.append(legend);

    for (const { value, label: text, icon } of CHOICES) {
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = name;
      input.value = value;
      input.addEventListener('change', () => { if (input.checked) this.value = value; });

      const caption = document.createElement('span');
      caption.textContent = text;
      if (iconsOnly) caption.setAttribute('data-visually-hidden', '');
      label.append(input, svgIcon(icon), caption);

      if (value === 'system') {
        // "System (light)": says what System currently resolves to.
        this.#systemNote = document.createElement('small');
        if (iconsOnly) this.#systemNote.setAttribute('data-visually-hidden', '');
        label.append(this.#systemNote);
      }
      fieldset.append(label);
      this.#inputs.set(value, input);
    }
    this.replaceChildren(fieldset);
  }

  #sync() {
    const input = this.#inputs.get(getColorScheme());
    if (input) input.checked = true;
    if (this.#systemNote) this.#systemNote.textContent = `(${systemDark?.matches ? 'dark' : 'light'})`;
  }
}

if (!customElements.get('gw-theme-switch')) customElements.define('gw-theme-switch', GwThemeSwitch);
