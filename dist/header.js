/**
 * Site header: puts the nav links inline when they fit, in their popover menu when they don't.
 * Enhances every <header> on the page when imported; call initHeader() for headers added later.
 *   import 'groundwork/header';
 */
import { whenParsed } from './util.js';

/* ───────────── Site header: collapse only when needed ─────────────
 * <header><a href="/">Name</a><nav aria-label="Main">
 *   <button type="button" popovertarget="site-menu" aria-controls="site-menu">Menu</button>
 *   <ul id="site-menu" popover>…</ul></nav></header>
 * No breakpoint: the links go inline whenever the whole row fits, so a new link,
 * a translation or larger text moves the switch point by itself.
 */
const enhancedHeaders = new WeakSet();

export const initHeader = (header) => {
  const list = header.querySelector(':scope > nav > ul[popover]');
  if (!list || enhancedHeaders.has(header)) return;
  enhancedHeaders.add(header);
  let collapsedWidth = 0;

  const measure = () => {
    const isWide = header.hasAttribute('data-wide');
    // Collapsed and no wider than when it last collapsed: it still won't fit.
    if (!isWide && collapsedWidth && header.clientWidth <= collapsedWidth) return;

    const wasOpen = list.matches(':popover-open');
    header.setAttribute('data-measuring', '');
    header.setAttribute('data-wide', '');
    list.removeAttribute('popover');

    if (header.scrollWidth > header.clientWidth) {
      header.removeAttribute('data-wide');
      list.setAttribute('popover', 'auto');
      collapsedWidth = header.clientWidth;
      if (wasOpen) list.showPopover();
    } else {
      collapsedWidth = 0;
    }
    requestAnimationFrame(() => header.removeAttribute('data-measuring'));
  };

  const observer = new ResizeObserver(measure);
  observer.observe(header);
  observer.observe(list);
};

whenParsed(() => {
  for (const header of document.querySelectorAll('header')) initHeader(header);
});
