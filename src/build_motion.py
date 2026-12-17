"""Builds "Motion Library.html" from src/motion-library.template.html.

Inlines the Geist font (with its licence) from Website Starter.html, palette.js,
motion/as-motion.css and motion/as-motion.js, so the page is one self-contained file.
Run: python3 src/build_motion.py
"""
import pathlib, re

here = pathlib.Path(__file__).resolve().parent.parent
starter = (here / 'Website Starter.html').read_text(encoding='utf-8')
font = re.search(r'/\* Copyright 2024 The Geist Project Authors.*?\*/\s*@font-face\{[^}]*\}', starter, re.S).group(0)
out = (here / 'src/motion-library.template.html').read_text(encoding='utf-8')
for key, value in {
    '/*@@FONT@@*/': font,
    '/*@@MOTION_CSS@@*/': (here / 'motion/as-motion.css').read_text(encoding='utf-8'),
    '/*@@PALETTE_JS@@*/': (here / 'palette.js').read_text(encoding='utf-8'),
    '/*@@MOTION_JS@@*/': (here / 'motion/as-motion.js').read_text(encoding='utf-8'),
}.items():
    assert out.count(key) == 1, key
    out = out.replace(key, value)
assert '@@' not in out, 'unfilled placeholder'
(here / 'Motion Library.html').write_text(out, encoding='utf-8')
print('Wrote Motion Library.html', len(out.encode()), 'bytes')
