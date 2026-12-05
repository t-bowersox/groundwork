"""Renders the site's PNG icons from site/favicon.svg (light colours) with Playwright.

    python scripts/render-site-icons.py

Run it after changing favicon.svg, and commit the PNGs: the site build only copies them.
"""
from pathlib import Path

from playwright.sync_api import sync_playwright

site = Path(__file__).resolve().parent.parent / 'site'
svg = (site / 'favicon.svg').read_text()

# name, size, whether to fill the square (iOS rounds the corners itself)
icons = [('favicon-32.png', 32, False), ('apple-touch-icon.png', 180, True)]

with sync_playwright() as p:
    browser = p.chromium.launch()
    for name, size, full_bleed in icons:
        page = browser.new_page(viewport={'width': size, 'height': size}, color_scheme='light')
        markup = svg.replace('rx="6"', 'rx="0"', 1) if full_bleed else svg
        page.set_content(f'<style>html,body{{margin:0}}svg{{display:block;width:{size}px;height:{size}px}}</style>{markup}')
        page.screenshot(path=str(site / name), omit_background=True)
        page.close()
        print(f'wrote site/{name}')
    browser.close()
