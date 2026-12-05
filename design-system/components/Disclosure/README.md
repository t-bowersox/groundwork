# Disclosure

Native `<details>` and `<summary>` for content people can show and hide, such as FAQs and advanced options.

## Use
```html
<section aria-labelledby="faq">
  <h2 id="faq">Billing questions</h2>
  <details>
    <summary>Can I change my plan later?</summary>
    <p>Yes. Upgrades apply right away…</p>
  </details>
</section>
```
- The summary is a question or a clear label; the answer goes inside. Never put a heading inside `summary` (some screen readers drop it).
- Name a group by putting it in a `section` labelled by its heading. Don't wrap every small group in a landmark.
- Avoid exclusive accordions (the same `name` on each `details`): people often want two answers open at once, and content jumping away hurts magnifier users.
- No arrow-key handling: arrows are how keyboard users scroll long answers.
- Never hide anything a person must read to complete the task.

## Behaviour
The chevron sits right before the label, follows the text colour and turns over 200ms when motion is welcome. Where the browser supports it, the content slides open; elsewhere it opens instantly. Closed content stays searchable with find-in-page.

## Tokens
Outline `line`, surface `surface`, hover `surface-sunken`, radius `radius-md`, summary at least `size-target` tall.
