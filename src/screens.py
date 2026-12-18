"""Sync the website screens into the existing self-contained starter."""
from pathlib import Path
import re
src = Path(__file__).resolve().parent
page = src.parent / 'Website Starter.html'
data = page.read_text(encoding='utf8')
for ext, anchor in [('css','</style>'),('html','<!--@@MOTION-HTML-->'),('js','/*@@END-MOTION-JS*/')]:
    a,b = ('<!--','-->') if ext=='html' else ('/*','*/')
    start,end = a+'@@SCREENS-'+ext+b,a+'@@END-SCREENS-'+ext+b
    block = start+'\n'+(src/('screens.'+ext)).read_text(encoding='utf8').strip()+'\n'+end
    if start in data:
        data = data[:data.index(start)]+block+data[data.index(end)+len(end):]
    else:
        assert anchor in data
        data = data.replace(anchor,anchor+'\n'+block if ext=='js' else block+'\n'+anchor,1)
nav='<button id="asMenu" aria-expanded="false" aria-controls="asNav">Menu +</button><nav id="asNav" aria-label="Main"><a href="#home">Home</a><a href="#theme-studio">Theme Studio</a><a href="#components">Components</a><a href="#motion">Motion Library</a><a href="#studio">Motion Studio</a><a href="#docs">Docs</a><a href="https://aboodiqtr.github.io/">Portfolio ↗</a></nav>'
data=re.sub(r'(<header class=flex>.*?</a>).*?</nav>',lambda m:m[1]+nav,data,count=1)
data=data.replace('<section class=hero>','<section class=hero id=home>')
data=data.replace('return {recolor(flood){','return {layout,recolor(flood){')
data=data.replace('  col=colors();const r=hero.getBoundingClientRect(),dpr','  if(hero.hidden)return;col=colors();const r=hero.getBoundingClientRect(),dpr')
page.write_text(data,encoding='utf8')
