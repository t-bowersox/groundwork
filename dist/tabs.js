/**
 * <gw-tabs>: tabs, which HTML has no element for.
 *   import 'groundwork/tabs';
 */
import { whenParsed, nextId } from './util.js';

const FOCUSABLE = 'a[href], button, input, select, textarea, summary, iframe, [tabindex]:not([tabindex="-1"]), [contenteditable]';

/* ───────────── <gw-tabs> ─────────────
 * <gw-tabs label="Account settings">
 *   <section><h2>Profile</h2> …</section>
 *   <section><h2>Billing</h2> …</section>
 * </gw-tabs>
 * APG tabs with selection following focus: arrows move and select, Home/End jump,
 * only the selected tab is in the tab order. Hidden panels use hidden="until-found",
 * so find-in-page can still reach them (and selects their tab when it does).
 */
export class GwTabs extends HTMLElement {
  static observedAttributes = ['selected'];

  #tabs = [];
  #panels = [];
  #index = -1;

  connectedCallback() {
    // connectedCallback runs again whenever the element moves: build only once.
    whenParsed(() => {
      if (this.isConnected && this.#tabs.length === 0) this.#build();
    });
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (this.#tabs.length === 0 || oldValue === newValue) return;
    const index = Number.parseInt(newValue, 10);
    if (!Number.isNaN(index) && index !== this.#index) this.select(index);
  }

  get selected() { return Math.max(this.#index, 0); }
  set selected(index) { this.setAttribute('selected', String(index)); }

  /** Selects a tab by index (wraps around). */
  select(index, { focus = false, silent = false } = {}) {
    if (this.#tabs.length === 0) return;
    const count = this.#tabs.length;
    const next = ((index % count) + count) % count;

    this.#tabs.forEach((tab, i) => {
      const isSelected = i === next;
      const panel = this.#panels[i];
      tab.setAttribute('aria-selected', String(isSelected));
      tab.tabIndex = isSelected ? 0 : -1;
      if (isSelected) {
        panel.hidden = false;
        // A panel with nothing focusable inside is itself a tab stop, so its content is reachable.
        if (panel.querySelector(FOCUSABLE)) panel.removeAttribute('tabindex');
        else panel.tabIndex = 0;
      } else {
        panel.hidden = 'until-found'; // plain `hidden` where until-found is unsupported
        panel.removeAttribute('tabindex');
      }
    });

    const tab = this.#tabs[next];
    if (focus) tab.focus();
    try {
      tab.scrollIntoView({ block: 'nearest', inline: 'nearest', container: 'nearest' });
    } catch {
      // Engines without scrollIntoView options: the tab is simply not scrolled.
    }

    const changed = this.#index !== next;
    this.#index = next;
    if (this.getAttribute('selected') !== String(next)) this.setAttribute('selected', String(next));
    if (changed && !silent) {
      this.dispatchEvent(new CustomEvent('gw-tab-change', {
        bubbles: true,
        detail: { index: next, tab, panel: this.#panels[next] },
      }));
    }
  }

  #build() {
    const panels = [...this.children].filter((el) => el.localName === 'section');
    if (panels.length === 0) return;

    const list = document.createElement('div');
    list.setAttribute('role', 'tablist');
    if (this.hasAttribute('label')) list.setAttribute('aria-label', this.getAttribute('label'));
    else if (this.hasAttribute('labelledby')) list.setAttribute('aria-labelledby', this.getAttribute('labelledby'));

    this.#panels = panels;
    this.#tabs = panels.map((panel, i) => {
      const heading = panel.querySelector(':scope > :is(h1, h2, h3, h4, h5, h6)');
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.setAttribute('role', 'tab');
      tab.id = nextId('gw-tab');
      tab.textContent = panel.dataset.tab ?? heading?.textContent.trim() ?? `Tab ${i + 1}`;
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', tab.id);
      if (heading && !heading.hasAttribute('data-keep')) heading.setAttribute('data-visually-hidden', '');
      tab.addEventListener('click', () => this.select(i));
      panel.addEventListener('beforematch', () => this.select(i));
      return tab;
    });

    list.append(...this.#tabs);
    list.addEventListener('keydown', (event) => this.#onKeydown(event));
    this.insertBefore(list, panels[0]);

    const start = Number.parseInt(this.getAttribute('selected') ?? '0', 10);
    this.select(Number.isNaN(start) ? 0 : start, { silent: true });
  }

  #onKeydown(event) {
    const i = this.#index;
    const rtl = getComputedStyle(this).direction === 'rtl';
    const targets = {
      ArrowRight: rtl ? i - 1 : i + 1,
      ArrowLeft: rtl ? i + 1 : i - 1,
      ArrowDown: i + 1,
      ArrowUp: i - 1,
      Home: 0,
      End: this.#tabs.length - 1,
    };
    if (!Object.hasOwn(targets, event.key)) return;
    event.preventDefault();
    this.select(targets[event.key], { focus: true });
  }
}

if (!customElements.get('gw-tabs')) customElements.define('gw-tabs', GwTabs);
