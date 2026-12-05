# Navigation

A top bar and an optional side bar built from `<header>`, `<nav>`, `<ul>` and links; the top bar's links fold into a native popover menu only when they don't fit.

## Top bar
```html
<header>
  <a href="/">Product name</a>
  <nav aria-label="Main">
    <button type="button" popovertarget="site-menu" aria-controls="site-menu">Menu</button>
    <ul id="site-menu" popover>
      <li><a href="/" aria-current="page">Overview</a></li>
      …
    </ul>
  </nav>
</header>
```
- One `<nav>` landmark at every size. The menu button and the list sit inside it, so the landmark is always present.
- Collapsed is the default, and what you get without JavaScript: the button opens the list as a popover anchored under it, with Esc and click-outside to close, and no script.
- `groundwork/header` measures the header and sets `data-wide` when the brand, links and any actions fit on one row. There is no fixed breakpoint, so adding a link, a translation or larger text moves the switch by itself.
- Mark the current page with `aria-current="page"`. It shows in `accent`, bold, with a 3px bar, so it never relies on colour alone.
- This is site navigation, not an application menu: links stay in the Tab order, with no `role="menu"` or arrow-key handling.

## Side bar
Put `<aside><nav aria-label="Settings">…</nav></aside>` as the first child of `<main>`. From 56rem it becomes a 15rem sticky column beside the content; narrower, it stacks above. Short `h2`s inside the nav label groups.

## Writing
- Labels are short nouns people already use ("Invoices", not "Revenue Hub"). No icons without text.
- Keep the top bar to 5–7 destinations; move the rest into the side bar.
- Give each `<nav>` a distinct `aria-label` when a page has more than one.
- Start the page with a skip link (`<a href="#main">Skip to content</a>` as the first child of body).
