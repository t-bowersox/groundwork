"""
Groundwork browser tests: Chromium, Firefox and WebKit (plus WebKit emulating an iPhone).

    pip install -r tests/requirements.txt
    python -m playwright install --with-deps chromium firefox webkit
    python tests/run.py [--browsers chromium,firefox,webkit] [--screenshots]

Checks behaviour (navigation, tabs, form validation, dialog, disclosure, theme switch),
user preferences (increased contrast, reduced motion), every input type for overflow, and
the example app loading modules through its import map. Exit code 1 on any failure.
Screenshots, with --screenshots, go to tests/output/.
"""
import argparse
import contextlib
import functools
import http.server
import json
import pathlib
import shutil
import sys
import tempfile
import threading

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'tests' / 'output'
VERSION = json.loads((ROOT / '.claude-plugin' / 'plugin.json').read_text())['version']
CSS = (ROOT / 'dist' / 'groundwork.css').read_text()
BUNDLE = (ROOT / 'design-system' / 'components' / 'bundle.js').read_text()
TOKENS = json.loads((ROOT / 'design-system' / 'tokens.json').read_text())


def tokens_css():
    """The static per-theme tokens the design system page injects, for screenshots that match it."""
    blocks = []
    for theme, selector in (('light', ':root, [data-theme="light"]'), ('dark', '[data-theme="dark"]')):
        decls = []
        for t in TOKENS['color']['tokens']:
            v = t['value'][theme]
            decls.append(f"--{t['name']}:{'var(--' + v[1:-1] + ')' if v.startswith('{') else v}")
        blocks.append(selector + '{' + ';'.join(decls) + '}')
    return '\n'.join(blocks)


def preview_page(component, theme=None):
    body = (ROOT / 'design-system' / 'components' / component / 'preview.html').read_text()
    frame = f'<style>{tokens_css()}</style>' if theme else ''
    attr = f' data-theme="{theme}"' if theme else ''
    return (f'<!doctype html><html lang="en"{attr}><head><meta name="viewport" content="width=device-width, initial-scale=1">'
            f'<meta name="color-scheme" content="light dark">{frame}<style>{CSS}</style><script>{BUNDLE}</script></head><body>{body}</body></html>')


@contextlib.contextmanager
def example_site():
    """Serves examples/basic with dist/ at /vendor/groundwork/<version>/, like a real app."""
    with tempfile.TemporaryDirectory() as tmp:
        site = pathlib.Path(tmp)
        shutil.copytree(ROOT / 'examples' / 'basic', site, dirs_exist_ok=True)
        shutil.copytree(ROOT / 'dist', site / 'vendor' / 'groundwork' / VERSION)
        handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(site))
        handler.log_message = lambda *a: None
        server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            yield f'http://127.0.0.1:{server.server_address[1]}/'
        finally:
            server.shutdown()


COMPONENTS = ['Cover', 'Button', 'FormField', 'Navigation', 'Tabs', 'Notice', 'Dialog', 'Table', 'ThemeSwitch', 'Disclosure']
MEASURE = """() => [...document.querySelectorAll('input, select, textarea, progress, meter')].map(el => {
  const r = el.getBoundingClientRect(), pr = el.parentElement.getBoundingClientRect();
  return { id: el.id || el.type, overflow: Math.round(r.right - pr.right) };
})"""


def run(browsers, screenshots):
    results = []

    def check(engine, label, ok, detail=''):
        results.append((engine, label, bool(ok), detail))

    with sync_playwright() as p, example_site() as site:
        for engine in browsers:
            browser = getattr(p, engine).launch()
            errors = []

            def page(width=960, height=700, **ctx):
                context = browser.new_context(viewport={'width': width, 'height': height}, **ctx)
                pg = context.new_page()
                pg.on('pageerror', lambda e: errors.append(str(e)))
                pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
                return pg

            if screenshots:
                OUT.mkdir(parents=True, exist_ok=True)
                for c in COMPONENTS:
                    for theme in ('light', 'dark'):
                        pg = page()
                        pg.set_content(preview_page(c, theme))
                        pg.wait_for_timeout(250)
                        pg.screenshot(path=str(OUT / f'{engine}-{c}-{theme}.png'), full_page=True)
                        pg.context.close()

            # Navigation
            pg = page(420)
            pg.set_content(preview_page('Navigation'))
            pg.wait_for_timeout(400)
            check(engine, 'nav collapses at 420px', not pg.evaluate("document.querySelector('header').hasAttribute('data-wide')"))
            pg.click('header button')
            pg.wait_for_timeout(300)
            opened = pg.evaluate("document.querySelector('#nav-demo').matches(':popover-open')")
            gap = pg.evaluate("(() => { const b = document.querySelector('header button').getBoundingClientRect(), m = document.querySelector('#nav-demo').getBoundingClientRect(); return Math.round(m.top - b.bottom); })()")
            check(engine, 'menu opens under its button', opened and 0 <= gap <= 16, f'gap {gap}px')
            pg.keyboard.press('Escape')
            pg.wait_for_timeout(300)
            check(engine, 'Esc closes the menu', not pg.evaluate("document.querySelector('#nav-demo').matches(':popover-open')"))
            pg.set_viewport_size({'width': 1000, 'height': 700})
            # ResizeObserver timing varies by machine: wait for the change rather than a fixed delay.
            try:
                pg.wait_for_function("document.querySelector('header').hasAttribute('data-wide')", timeout=3000)
                wide = True
            except Exception:
                wide = False
            sizes = pg.evaluate("(() => { const h = document.querySelector('header'); return `header ${h.clientWidth}px, content ${h.scrollWidth}px, links ${[...h.querySelectorAll('nav li')].map(li => Math.round(li.getBoundingClientRect().width)).join('+')}`; })()")
            check(engine, 'nav goes inline at 1000px', wide, sizes)
            pg.context.close()

            # Tabs
            pg = page()
            pg.set_content(preview_page('Tabs'))
            pg.wait_for_timeout(300)
            pg.focus('[role=tab]')
            pg.keyboard.press('ArrowRight')
            s1 = pg.evaluate("[...document.querySelectorAll('[role=tab]')].map(t => t.getAttribute('aria-selected')).join()")
            pg.keyboard.press('End')
            s2 = pg.evaluate("[document.activeElement.textContent, [...document.querySelectorAll('[role=tabpanel]')].map(p => p.hidden === false).join()]")
            check(engine, 'tabs: arrow keys and End select', s1 == 'false,true,false' and s2 == ['Danger zone', 'false,false,true'], f'{s1} {s2}')
            pg.keyboard.press('Tab')
            check(engine, 'tabs: Tab moves into the panel', pg.evaluate("document.activeElement.getAttribute('role')") == 'tabpanel')
            pg.context.close()

            # Form fields
            pg = page()
            pg.set_content(preview_page('FormField'))
            pg.wait_for_timeout(300)
            state = "[document.getElementById('ff-email').getAttribute('aria-invalid'), getComputedStyle(document.getElementById('ff-email-err')).display]"
            check(engine, 'field starts valid with its error hidden', pg.evaluate(state) == ['false', 'none'], str(pg.evaluate(state)))
            pg.fill('#ff-email', 'nope')
            pg.keyboard.press('Tab')
            pg.wait_for_timeout(700)
            after = pg.evaluate("[document.getElementById('ff-email').getAttribute('aria-invalid'), getComputedStyle(document.getElementById('ff-email-err')).display, document.getElementById('ff-email').getAttribute('aria-describedby'), document.querySelector('[aria-live]')?.textContent]")
            check(engine, 'error shows, is linked and is announced after blur',
                  after[0] == 'true' and after[1] == 'block' and 'ff-email-err' in after[2] and 'Error:' in (after[3] or ''), str(after))
            pg.fill('#ff-email', 'a@b.co')
            check(engine, 'error clears once fixed', pg.evaluate(state) == ['false', 'none'])
            pg.fill('#ff-email', '')
            pg.click('form button:not([type])')
            pg.wait_for_timeout(200)
            check(engine, 'failed submit focuses the first invalid field', pg.evaluate('document.activeElement.id') == 'ff-email')
            pg.context.close()

            # Dialog
            pg = page()
            pg.set_content(preview_page('Dialog'))
            pg.wait_for_timeout(300)
            pg.click('button[commandfor]')
            pg.wait_for_timeout(400)
            d = pg.evaluate("[document.getElementById('dlg-delete').open, document.getElementById('dlg-delete').matches(':modal'), document.activeElement.textContent]")
            check(engine, 'command="show-modal" opens a modal on the safe action', d == [True, True, 'Keep project'], str(d))
            pg.keyboard.press('Escape')
            pg.wait_for_timeout(400)
            check(engine, 'Esc closes and returns focus to the opener',
                  pg.evaluate("[document.getElementById('dlg-delete').open, document.activeElement.hasAttribute('commandfor')]") == [False, True])
            pg.context.close()

            # Disclosure
            pg = page()
            pg.set_content(preview_page('Disclosure'))
            pg.click('details:nth-of-type(2) summary')
            pg.wait_for_timeout(300)
            check(engine, 'details opens', pg.evaluate("document.querySelectorAll('details')[1].open"))
            pg.context.close()

            # Notice: a waiting live region draws nothing until it's filled
            pg = page()
            pg.set_content(preview_page('Notice'))
            pg.evaluate("""(() => {
                const region = Object.assign(document.createElement('div'), { id: 'waiting' });
                region.setAttribute('role', 'status');
                document.querySelector('main, body').append(region);
            })()""")
            box = "(() => { const s = getComputedStyle(document.getElementById('waiting')); return [document.getElementById('waiting').getBoundingClientRect().height, s.borderTopStyle, s.marginBlockStart]; })()"
            empty = pg.evaluate(box)
            check(engine, 'empty role="status" has no box or gap', empty == [0, 'none', '0px'], str(empty))
            pg.evaluate("document.getElementById('waiting').textContent = 'Saved.'")
            filled = pg.evaluate(box)
            check(engine, 'filled role="status" shows the notice', filled[0] > 0 and filled[1] == 'solid', str(filled))
            gaps = pg.evaluate("""(() => {
                const stack = document.createElement('div');
                stack.setAttribute('data-stack', '');
                const region = document.createElement('div');
                region.setAttribute('role', 'status');
                stack.append(document.createElement('p'), region, document.createElement('p'));
                stack.querySelectorAll('p').forEach((p) => { p.textContent = 'Line'; });
                document.querySelector('main, body').append(stack);
                const [a, b] = stack.querySelectorAll('p');
                const between = () => Math.round(b.getBoundingClientRect().top - a.getBoundingClientRect().bottom);
                const empty = between();
                region.textContent = 'Saved.';
                const filled = between();
                return [empty, Math.round(parseFloat(getComputedStyle(stack).rowGap)), filled];
            })()""")
            check(engine, 'empty role="status" adds no flex gap', gaps[0] == gaps[1] and gaps[2] > gaps[1], str(gaps))
            pg.context.close()

            # Theme switch
            pg = page()
            pg.set_content(preview_page('ThemeSwitch'))
            pg.wait_for_timeout(300)
            pg.click('gw-theme-switch label:nth-of-type(2)')
            pg.wait_for_timeout(300)
            t = pg.evaluate("[document.querySelector('meta[name=color-scheme]').content, getComputedStyle(document.documentElement).colorScheme]")
            check(engine, 'theme switch pins dark through the meta tag', t[0] == 'dark' and 'dark' in t[1], str(t))
            pg.click('gw-theme-switch label:nth-of-type(3)')
            pg.wait_for_timeout(200)
            check(engine, 'System goes back to the OS', pg.evaluate("document.querySelector('meta[name=color-scheme]').content") == 'light dark')
            pg.context.close()

            # Preferences
            pg = page(contrast='more')
            pg.set_content(preview_page('FormField'))
            pg.wait_for_timeout(200)
            check(engine, 'prefers-contrast: more thickens borders', pg.evaluate("getComputedStyle(document.getElementById('ff-email')).borderTopWidth") == '2px')
            pg.context.close()
            pg = page(reduced_motion='reduce')
            pg.set_content(preview_page('Dialog'))
            pg.wait_for_timeout(200)
            check(engine, 'reduced motion: dialogs fade without moving', pg.evaluate("getComputedStyle(document.getElementById('dlg-delete')).translate") in ('none', '0px'))
            pg.context.close()

            # Every input type: nothing overflows, light and dark, desktop and (WebKit) iPhone
            inputs = (ROOT / 'tests' / 'inputs.html').read_text()
            html = (f'<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width, initial-scale=1">'
                    f'<meta name="color-scheme" content="light dark"><style>{CSS}</style></head><body>{inputs}</body></html>')
            sizes = [('420px', {'viewport': {'width': 420, 'height': 900}})]
            if engine == 'webkit':
                iphone = dict(p.devices['iPhone 15'])
                iphone.pop('default_browser_type', None)
                sizes.append(('iPhone 15', iphone))
            for label, opts in sizes:
                for scheme in ('light', 'dark'):
                    context = browser.new_context(color_scheme=scheme, **opts)
                    pg = context.new_page()
                    pg.on('pageerror', lambda e: errors.append(str(e)))
                    pg.set_content(html)
                    pg.wait_for_timeout(250)
                    over = [m for m in pg.evaluate(MEASURE) if m['overflow'] > 0]
                    page_over = pg.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')
                    check(engine, f'inputs fit at {label}, {scheme}', not over and page_over <= 0, f'{over} page +{page_over}px')
                    if screenshots:
                        pg.screenshot(path=str(OUT / f'{engine}-inputs-{label.replace(" ", "-")}-{scheme}.png'), full_page=True)
                    context.close()

            # Preview bundle survives a double load
            pg = page()
            pg.set_content(preview_page('Tabs'))
            pg.add_script_tag(content=BUNDLE)
            check(engine, 'preview bundle survives being loaded twice', pg.evaluate('typeof Groundwork.setColorScheme') == 'function')
            pg.context.close()

            # Example app through its import map
            pg = page()
            requested = []
            pg.on('request', lambda r: requested.append(r.url.rsplit('/', 1)[-1]) if '/vendor/groundwork/' in r.url else None)
            pg.goto(site)
            pg.wait_for_timeout(600)
            modules = sorted(m for m in requested if m.endswith('.js') and m != 'color-scheme-init.js')
            check(engine, 'import map loads only the modules the page uses', modules == ['fields.js', 'header.js', 'tabs.js', 'util.js'], str(modules))
            check(engine, 'example app modules run',
                  pg.evaluate("document.querySelectorAll('[role=tab]').length") == 2 and pg.evaluate("document.getElementById('email').getAttribute('aria-invalid')") == 'false')
            pg.context.close()

            # Content Security Policy: Groundwork's icons are data: SVGs, so img-src must allow data:.
            # The example page shows no icons on load, so a notice and a ticked checkbox are added.
            def csp_violations(img_src):
                def with_policy(route):
                    response = route.fetch()
                    route.fulfill(response=response, headers={**response.headers, 'content-security-policy': f'img-src {img_src}'})
                # Its own context: the strict run's console errors are expected, not failures.
                pg = browser.new_context(viewport={'width': 960, 'height': 700}).new_page()
                pg.route(site, with_policy)
                pg.add_init_script("window.__violations = []; document.addEventListener('securitypolicyviolation', e => window.__violations.push(e.blockedURI.slice(0, 20)));")
                pg.goto(site)
                pg.evaluate("""(() => {
                    const note = Object.assign(document.createElement('p'), { textContent: 'Saved.' });
                    note.setAttribute('role', 'note');
                    const box = Object.assign(document.createElement('input'), { type: 'checkbox', checked: true });
                    const label = document.createElement('label');
                    label.append(box, ' Ticked');
                    document.querySelector('main').append(note, label);
                })()""")
                pg.wait_for_timeout(500)
                found = pg.evaluate('window.__violations')
                pg.context.close()
                return found
            documented, strict = csp_violations("'self' data:"), csp_violations("'self'")
            check(engine, "documented CSP (img-src 'self' data:) blocks no icons", not documented and strict, f'documented {documented}, strict {strict[:3]}')

            check(engine, 'no console or script errors', not errors, '; '.join(errors[:5]))
            browser.close()

    failed = 0
    for engine in browsers:
        print(f'\n{engine}')
        for e, label, ok, detail in results:
            if e != engine:
                continue
            failed += not ok
            print(f"  {'pass' if ok else 'FAIL'}  {label}" + (f'   [{detail}]' if detail and not ok else ''))
    total = len(results)
    print(f'\n{total - failed}/{total} checks passed.')
    return failed


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--browsers', default='chromium,firefox,webkit')
    parser.add_argument('--screenshots', action='store_true')
    args = parser.parse_args()
    sys.exit(1 if run([b.strip() for b in args.browsers.split(',') if b.strip()], args.screenshots) else 0)
