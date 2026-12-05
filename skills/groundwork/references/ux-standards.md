# Web app UX standards

The user's own standards. Every web app they build must follow them; Groundwork exists to make that easy. Copied from their "Web app UX standards" document; when the two differ, ask the user which is current.

## Requirements

- Must meet or exceed WCAG 2.X AA standards.
- Must use colors that are easily distinguishable to users with vision deficiencies, such as various forms of colorblindness.
- Must respect a user's operating system preference for preferring reduced motion.
- Must respect a user's operating system preference for preferring high contrast colors.
- Must respect a user's operating system preference for color scheme (light, dark, auto).
- Must utilize HTML 5 semantic elements to provide a meaningful page structure to users of assistive technologies.
- Must only use features that are Baseline newly available or widely available in major browser engines.
- Must give preference to native web platform features for HTML, CSS, JavaScript (ECMAScript), and browser APIs.
- Must only create custom UI widgets when the web platform does not support a specific UI pattern, in which case the widgets must follow all ARIA best practices and requirements.
- Must follow web security best practices to prevent threats including, but not limited to, cross-site scripting (XSS), click-jacking, cross-site request forgery (CSRF), SQL injection, and others.
- Must avoid the introduction of third-party dependencies, including front-end frameworks, component frameworks, CSS frameworks, JavaScript frameworks, icon libraries, and fonts.
- Must provide a consistent UX across the three major browsers: Safari (WebKit), Firefox (Gecko), and Chrome (Blink).
- Must be responsive across various viewport sizes, from smartphones to desktop displays.

## Preferences

- Should style elements using semantic selectors, rather than class names, as much as possible.
- Should utilize CSS cascade layers to allow for sane style customization when it is needed.
- Should utilize CSS custom properties for defining core style and theme tokens.
- Should create web components for creating UI elements that require state, and such components should expose a style API using CSS custom properties.
- Should present intuitive and conventional navigation controls, including top bars, side bars, descriptive labels, jargon-free text, and mobile-optimized menus.
- Should invoke a sense of calm and confidence in users.

## JavaScript conventions

Added by the user while building Groundwork (not in the original document):

- Modern syntax: `const`/`let` (never `var`), private class fields (`#name`), no IIFE wrappers; ES modules loaded through an import map.

## Resources

- [ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/)
- [OWASP Cheat Sheet Series](https://cheatsheetseries.owasp.org/)
- [Modern Web Guidance](https://developer.chrome.com/docs/modern-web-guidance)
- [Modern Font Stacks](https://modernfontstacks.com/)
- [MDN Web Docs](https://developer.mozilla.org/en-US/)
