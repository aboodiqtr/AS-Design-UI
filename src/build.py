"""Builds Portfolio.html from src/portfolio.template.html.

Inlines Theme.css (your Chroma tokens), the Geist font from Website Starter.html,
the project images in assets/projects/ and the CV in assets/, so the result is one
self-contained file you can open or host anywhere. Run: python3 src/build.py
"""
import base64, mimetypes, pathlib, re

here = pathlib.Path(__file__).resolve().parent.parent
tpl = (here / 'src/portfolio.template.html').read_text()
starter = (here / 'Website Starter.html').read_text()
license = re.search(r'/\* Copyright.*?\*/', starter, re.S).group(0)
face = re.search(r'@font-face\{font-family:Geist;.*?\}', starter, re.S).group(0)
theme = (here / 'Theme.css').read_text()

def data_uri(path, mime=None):
    mime = mime or mimetypes.guess_type(path.name)[0] or 'application/octet-stream'
    return f'data:{mime};base64,' + base64.b64encode(path.read_bytes()).decode()

def image(m):
    return data_uri(here / 'assets/projects' / (m.group(1) + '.webp'), 'image/webp')

files = {'cv': here / 'assets/Abdulrahman_Sharaf_CV.docx'}
out = tpl.replace('/*@@FONT@@*/', license + '\n' + face).replace('/*@@THEME@@*/', theme)
out = re.sub(r'@@IMG:([\w-]+)@@', image, out)
out = re.sub(r'@@FILE:(\w+)@@', lambda m: data_uri(files[m.group(1)]), out)
missing = re.findall(r'@@[\w:-]+@@', out)
if missing:
    raise SystemExit(f'Unfilled placeholders: {missing}')
(here / 'Portfolio.html').write_text(out)
print('Wrote Portfolio.html', len(out), 'bytes')
