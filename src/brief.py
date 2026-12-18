"""Sync the "Start a project" brief page into Website Starter.html (idempotent).
Its questions come from brief/src/catalog.js, the same file the brief server uses to write the documents."""
from pathlib import Path
import re
src = Path(__file__).resolve().parent
page = src.parent / 'Website Starter.html'
data = page.read_text(encoding='utf8')
catalog = (src.parent / 'brief/src/catalog.js').read_text(encoding='utf8')
names = re.findall(r'^export const (\w+)=', catalog, re.M)
catalog_js = '(()=>{' + re.sub(r'^export const ', 'const ', catalog, flags=re.M) + '\nreturn {' + ','.join(names) + '}})()'
js = (src / 'brief.js').read_text(encoding='utf8').replace('/*@@BRIEF-CATALOG*/{}', catalog_js)
assert '@@BRIEF-CATALOG' not in js
for ext, anchor, body in [('css', '</style>', (src / 'brief.css').read_text(encoding='utf8')),
                          ('html', '<!--@@MOTION-HTML-->', (src / 'brief.html').read_text(encoding='utf8')),
                          ('js', '/*@@END-SCREENS-js*/', js)]:
    a, b = ('<!--', '-->') if ext == 'html' else ('/*', '*/')
    start, end = a + '@@BRIEF-' + ext + b, a + '@@END-BRIEF-' + ext + b
    block = start + '\n' + body.strip() + '\n' + end
    if start in data:
        data = data[:data.index(start)] + block + data[data.index(end) + len(end):]
    else:
        assert data.count(anchor) == 1, anchor
        data = data.replace(anchor, anchor + '\n' + block if ext == 'js' else block + '\n' + anchor, 1)
# the header's "Start a project" opens the brief
data = data.replace('<a href="#contact" class=cta>Start a project', '<a href="#brief" class=cta>Start a project', 1)
# phones hide the header button, so the menu links the brief too
if 'href="#brief">Start a project</a>' not in data:
    data = data.replace('<a href="#docs">Docs</a>', '<a href="#docs">Docs</a><a href="#brief">Start a project</a>', 1)
# the footer's "Project brief" opens the brief, and the owner's link opens the private briefs page
data = data.replace('<a href="#contact">Project brief</a></nav>', '<a href="#brief">Project brief</a><a href="https://as-design-ui-briefs.3boodi-y7ia.workers.dev/admin" rel="nofollow noopener" target="_blank">Owner</a></nav>', 1)
page.write_text(data, encoding='utf8')
print('Synced the brief page into Website Starter.html')
