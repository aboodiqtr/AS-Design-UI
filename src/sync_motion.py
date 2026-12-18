"""Puts the Motion Library into Website Starter.html, so the theme preview and the motion
presets are one page with one theme bar.

It fills three marked blocks in Website Starter.html from the motion sources:
  /*@@MOTION-CSS*/ ... /*@@END-MOTION-CSS*/   motion/as-motion.css + the section styles below
  <!--@@MOTION-HTML--> ... <!--@@END-MOTION-HTML-->   the Motion section
  /*@@MOTION-JS*/ ... /*@@END-MOTION-JS*/     the section builder + motion/as-motion.js
Run after editing motion/as-motion.css, motion/as-motion.js or this file: python3 src/sync_motion.py
"""
import pathlib, re

here = pathlib.Path(__file__).resolve().parent.parent
page = here / 'Website Starter.html'
s = page.read_text(encoding='utf-8')
template = (here / 'src/motion-library.template.html').read_text(encoding='utf-8')

# the curve lab and the preset catalogue are shared with the standalone Motion Library page
start = template.index('// ---------- curve lab ----------')
end = template.index('// ---------- pixel field')
builder = template[start:end]

SECTION_CSS = r'''
/* Motion Studio */
#studio{border-top:1px solid var(--border);padding-top:36px}
#studio .lab-head{display:grid;grid-template-columns:1fr 1fr;gap:32px;align-items:end}#studio h2.big{font-size:clamp(34px,5vw,60px);font-weight:500;letter-spacing:-.05em;line-height:1}#studio .lab-head p{font-size:17px;max-width:48ch}
@media(max-width:900px){#studio .lab-head{grid-template-columns:1fr}}
.studio{display:grid;grid-template-columns:260px 1fr;gap:16px;margin-top:28px;align-items:start}
.panel-s{display:flex;flex-direction:column;gap:12px;padding:16px;border:1px solid var(--border);border-radius:24px;background:var(--surface)}
.panel-s label{display:grid;gap:6px;font-size:13px;font-weight:600;color:var(--text)}.panel-s output{float:right;font:12px ui-monospace,monospace;color:var(--muted)}
.panel-s select{font:inherit;font-weight:500;padding:9px 10px;border-radius:10px;border:1px solid var(--border);background:var(--background);color:var(--text);min-height:0}
.panel-s input[type=range],.bar-s input[type=range]{accent-color:var(--primary);padding:0;border:0;min-height:0;background:none}
.drop{position:relative;display:grid!important;place-items:center;text-align:center;gap:2px!important;padding:22px 12px;border:2px dashed var(--border);border-radius:16px;cursor:pointer;transition:border-color .2s,background .2s}
.drop:hover,.drop.over{border-color:var(--focus-ring);background:var(--primary-subtle)}.drop input{position:absolute;inset:0;opacity:0;cursor:pointer}.drop span{font-weight:400;color:var(--muted);font-size:12px}
.panel-s .sample{min-height:0;padding:9px;border-radius:100px;font-size:13px}
.fx{border:1px solid var(--border);border-radius:14px;padding:8px 12px 10px;margin:0;display:grid;grid-template-columns:1fr 1fr;gap:6px}.fx legend{font-size:12px;font-weight:600;padding:0 4px}.fx label{display:flex!important;align-items:center;gap:6px!important;font-weight:500!important;font-size:12.5px!important}.fx input{accent-color:var(--primary);min-height:0;padding:0}
.is-photo .flat-only{display:none!important}
.chips{display:flex;flex-wrap:wrap;gap:6px}.chips[hidden]{display:none}.chips button{min-height:0;padding:5px 10px;border-radius:100px;font-size:12px;background:var(--primary-subtle);color:var(--on-primary-subtle);border-color:transparent}
#studio.picking canvas{cursor:crosshair}
.view-s{display:flex;flex-direction:column;border:1px solid var(--border);border-radius:24px;overflow:hidden;background:var(--surface)}
.view-s canvas{width:100%;aspect-ratio:16/10;display:block;background:repeating-conic-gradient(color-mix(in srgb,var(--border) 45%,transparent) 0 25%,transparent 0 50%) 0 0/18px 18px}
.bar-s{display:flex;align-items:center;gap:12px;padding:12px 14px;border-top:1px solid var(--border)}.bar-s input{flex:1}
.bar-s button{min-height:0;padding:9px 16px;border-radius:100px;font-size:13px}.bar-s .export{background:var(--primary);color:var(--on-primary);border-color:transparent}
.bar-s .count{font:12px ui-monospace,monospace;color:var(--muted);white-space:nowrap}
@media(max-width:860px){.studio{grid-template-columns:1fr}.bar-s{flex-wrap:wrap}.bar-s input{flex-basis:100%;order:3}}

/* the Motion section: one page with the theme preview, sharing its theme bar */
#motion{border-top:1px solid var(--border);padding-top:36px}
#motion .lab-head{display:grid;grid-template-columns:1fr 1fr;gap:32px;align-items:end}
#motion h2.big{font-size:clamp(34px,5vw,60px);font-weight:500;letter-spacing:-.05em;line-height:1}
#motion .lab-head p{font-size:17px;max-width:46ch}
.curves{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;margin-top:32px}
.curve{border:1px solid var(--border);border-radius:28px;background:var(--surface);padding:22px;display:flex;flex-direction:column;gap:14px;cursor:pointer;text-align:start;color:inherit;min-height:0;font-weight:400}
.curve:hover{border-color:var(--focus-ring)}.curve svg{width:100%;aspect-ratio:1.25;overflow:visible}
.curve .grid{display:block;margin:0}.curve .grid line{stroke:var(--border);stroke-width:1}.curve .path{fill:none;stroke:var(--primary);stroke-width:3;stroke-linecap:round}
.curve .handle{stroke:var(--muted);stroke-width:1;stroke-dasharray:3 4}.curve .knob{fill:var(--surface);stroke:var(--muted);stroke-width:1.5}.curve .dot{fill:var(--accent)}
.curve .track{position:relative;height:34px;border-radius:100px;background:var(--primary-subtle)}
.curve .track b{position:absolute;top:5px;left:5px;width:24px;height:24px;border-radius:8px;background:var(--primary);transform:translateX(calc(var(--p,0)*(var(--tw,200px) - 34px)))}
.curve h3{font-size:20px;margin:0;font-weight:600}.curve code{font:13px ui-monospace,monospace;color:var(--muted)}.curve p{margin:4px 0 0;font-size:15px}
.cat{display:grid;grid-template-columns:repeat(12,1fr);gap:16px;margin-top:56px}
.cat-head{grid-column:1/-1;display:flex;align-items:baseline;justify-content:space-between;gap:16px;border-bottom:1px solid var(--border);padding-bottom:12px;margin-bottom:6px}
.cat-head h2{font-size:clamp(26px,3.4vw,40px);font-weight:500;letter-spacing:-.04em}.cat-head p{max-width:40ch;text-align:end}
.tile{grid-column:span var(--span,4);display:flex;flex-direction:column;border-radius:24px;overflow:hidden;border:1px solid var(--border);background:var(--surface);color:var(--text)}
.tile[data-tone=ink]{border-color:transparent}
.stage{flex:1;min-height:240px;display:grid;place-items:center;padding:32px 22px;background:radial-gradient(120% 90% at 20% 0%,color-mix(in srgb,var(--primary-subtle) 70%,transparent),transparent 60%),var(--background);color:var(--text)}
.meta{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 14px 14px 20px;border-top:1px solid var(--border)}
.meta h3{font-size:16px;margin:0}.meta p{font-size:13.5px;margin:2px 0 0}.meta .row{display:flex;gap:6px;flex:none}
.meta .row button{width:40px;height:40px;min-height:0;padding:0;border-radius:50%;background:var(--background);display:grid;place-items:center}.meta .row svg{width:17px;height:17px}
#motion button.as-switch,#motion .as-fab>button,#motion .as-search button{min-height:0}
#motion .as-search input{padding:0 6px;min-height:0;border:0;background:none}
#motion .as-compare input{padding:0;border:0}
.mini{padding:16px;border-radius:14px;height:100%;display:flex;flex-direction:column;justify-content:space-between;align-items:center;text-align:center;background:var(--background);color:var(--text)}
.mini b{font-size:15px}.mini span{font-size:12px;color:var(--muted)}.mini em{font-style:normal;font-size:12px;font-weight:600;background:var(--primary);color:var(--on-primary);padding:6px 12px;border-radius:100px}
.stage .as-cascade,.stage .as-scramble{font-size:clamp(30px,4vw,48px);font-weight:600;letter-spacing:-.04em;text-align:center;line-height:1.05}
.stage .hl{font-size:clamp(22px,3vw,34px);font-weight:500;letter-spacing:-.03em;line-height:1.35;text-align:center;max-width:24ch;margin:0;color:var(--text)}
.chart{width:100%;max-width:420px}.stage .as-compare{max-width:560px}
@media(max-width:900px){#motion .lab-head{grid-template-columns:1fr}.curves{grid-template-columns:1fr}.cat-head{flex-direction:column;align-items:start}.cat-head p{text-align:start}.tile{grid-column:1/-1}}
'''

SECTION_HTML = '''<section id=studio aria-labelledby=studio-title><div class=lab-head><h2 class=big id=studio-title>Motion Studio</h2><p>Drop a logo or illustration, or a real photo: click the things in it and an AI model cuts each one out. Pick a motion personality; the biggest element leads, the rest follow on arcs, with real physics, a cinematic camera, beat sync and a clean exit. Export a video. Your image never leaves this browser.</p></div>
<div class=studio><div class=panel-s>
 <label class=drop><input type=file accept="image/*"><b>Drop an image</b><span>or click to choose · paste works too</span></label>
 <label>Image type<select name=kind><option value=flat>Flat graphic · split by colour</option><option value=photo>Real photo · AI cut-out</option></select></label>
 <button type=button class=sample>Use the sample</button>
 <div class=chips hidden></div>
 <label>Personality<select name=persona><option value=playful>Playful · bouncy</option><option value=premium>Premium · calm</option><option value=corporate>Corporate · clean</option><option value=energetic>Energetic · fast</option><option value=custom>Custom</option></select></label>
 <label>Style<select name=style><option value=drop>Drop · physics</option><option value=cinema>Cinematic reveal</option><option value=assemble>Assemble</option><option value=pop>Pop</option><option value=rise>Rise</option><option value=pixel>Pixel build</option><option value=float>Float</option></select></label>
 <label>Curve<select name=curve><option value=back>Overshoot</option><option value=ease>Ease out</option><option value=spring>Spring</option><option value=premium>Premium</option><option value=corporate>Corporate</option><option value=expo>Expo out</option></select></label>
 <label class=flat-only>Colours <output for=colors>5</output><input type=range name=colors min=2 max=10 value=5></label>
 <label>Duration <output for=dur>0.9 s</output><input type=range name=dur min=0.3 max=2.5 step=0.1 value=0.9></label>
 <label>Stagger <output for=stagger>70 ms</output><input type=range name=stagger min=0 max=300 step=10 value=70></label>
 <label>Ending<select name=ending><option value=exit>Hold, then exit</option><option value=hold>Hold on the final frame</option></select></label>
 <label>Beat sync<select name=bpm><option value=0>Off</option><option value=90>90 BPM</option><option value=120>120 BPM</option><option value=128>128 BPM</option></select></label>
 <fieldset class=fx><legend>Cinematic</legend><label><input type=checkbox name=camera checked> Camera push</label><label><input type=checkbox name=shadow checked> Shadows</label><label><input type=checkbox name=mblur checked> Motion blur</label><label><input type=checkbox name=vignette> Vignette</label><label><input type=checkbox name=light> Light sweep</label></fieldset>
 <label class=flat-only>Background<select name=bg><option value=surface>Surface</option><option value=dark>Dark</option><option value=brand>Brand</option><option value=transparent>Transparent</option></select></label>
</div><div class=view-s><canvas aria-label="Motion Studio preview"></canvas><div class=bar-s><button type=button class=play>▶ Play</button><input type=range name=scrub min=0 max=1 step=0.001 value=0 aria-label="Scrub the timeline"><span class=count>0 elements</span><button type=button class=export>Export video</button></div></div></div></section>
<section id=motion aria-labelledby=motion-title><div class=lab-head><h2 class=big id=motion-title>Motion, in one colour.</h2><p>Twenty-one original motion presets and the three curves behind them. They follow the brand colour and mode you pick above, and rest when a visitor prefers less motion.</p></div>
<div class=curves id=curveList></div><div id=sections></div></section>
'''

SECTION_JS = 'const reduceMotion=reduce\n' + builder.replace("document.createElement('article');t.className='tile'", "document.createElement('div');t.className='tile'").replace("document.createElement('section');sec.className='cat'", "document.createElement('div');sec.className='cat'") + r'''
// the shared theme bar also styles the inverted tiles and the light/dark compare
{const setVars=(el,o)=>{for(const [k,v] of Object.entries(o))el.style.setProperty('--'+k,v)}
 const tones=()=>{all('.tile[data-tone=ink]').forEach(el=>setVars(el,dark?p.light:p.dark));all('.as-compare .side.light').forEach(el=>setVars(el,p.light));all('.as-compare .side.dark').forEach(el=>setVars(el,p.dark))}
 const d1=draw;draw=()=>{d1();tones()};tones()}
''' + (here / 'motion/as-motion.js').read_text(encoding='utf-8') + '\n;\n' + (here / 'motion/as-studio.js').read_text(encoding='utf-8') + r'''
{const notes=[['Payment received','COSMALINE · 240 QAR'],['New message','Sara: Loved the new theme!'],['Build passed','Website Starter · main'],['Export ready','AS-Design-UI.css for both themes']];let ni=0
 $('addNote').onclick=()=>{const [t,b]=notes[ni++%notes.length];ASMotion.push($('notes'),t,b)};ASMotion.push($('notes'),'Welcome','Press the button to send another')
 all('.as-stack').forEach(s=>s.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();s.click()}}))}
'''

def fill(text, start, end, body, anchor=None, before=True):
    if start in text:
        i = text.index(start) + len(start); j = text.index(end)
        return text[:i] + body + text[j:]
    assert anchor and text.count(anchor) == 1, anchor
    block = start + body + end
    return text.replace(anchor, block + anchor if before else anchor + block)

css = (here / 'motion/as-motion.css').read_text(encoding='utf-8') + SECTION_CSS
s = fill(s, '/*@@MOTION-CSS*/', '/*@@END-MOTION-CSS*/', '\n' + css + '\n', anchor='\n</style>')
s = fill(s, '<!--@@MOTION-HTML-->', '<!--@@END-MOTION-HTML-->', '\n' + SECTION_HTML, anchor='<section id=contact')
s = fill(s, '/*@@MOTION-JS*/', '/*@@END-MOTION-JS*/', '\n' + SECTION_JS + '\n', anchor='\n</script></body></html>')
assert '</script' not in SECTION_JS.lower()
page.write_text(s, encoding='utf-8')
print('Updated Website Starter.html', len(s.encode()), 'bytes')
