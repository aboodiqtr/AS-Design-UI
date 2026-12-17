"""Builds Portfolio.html from src/portfolio.template.html.
Inlines Theme.css (your Chroma tokens) and the Geist font from Website Starter.html,
so the result is a single self-contained file. Run: python3 src/build.py"""
import re, pathlib
here = pathlib.Path(__file__).resolve().parent.parent
tpl = (here / 'src/portfolio.template.html').read_text()
starter = (here / 'Website Starter.html').read_text()
license = re.search(r'/\* Copyright.*?\*/', starter, re.S).group(0)
face = re.search(r'@font-face\{font-family:Geist;.*?\}', starter, re.S).group(0)
theme = (here / 'Theme.css').read_text()
out = tpl.replace('/*@@FONT@@*/', license + '\n' + face).replace('/*@@THEME@@*/', theme)
(here / 'Portfolio.html').write_text(out)
print('Wrote Portfolio.html', len(out), 'bytes')
