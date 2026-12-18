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
/* Motion Studio: an editor (stage, inspector, layer timeline) in a dark chrome that takes the brand accent */
#studio{border-top:1px solid var(--border);padding-top:36px}
#studio .lab-head{display:grid;grid-template-columns:1fr 1fr;gap:32px;align-items:end}#studio h2.big{font-size:clamp(34px,5vw,60px);font-weight:500;letter-spacing:-.05em;line-height:1}#studio .lab-head p{font-size:17px;max-width:50ch}
@media(max-width:900px){#studio .lab-head{grid-template-columns:1fr}}
.ed{--e0:#0c0d11;--e1:#13141a;--e2:#1c1e26;--el:#2a2d38;--et:#ecedf2;--em:#8d90a0;--ea:color-mix(in oklab,var(--primary) 50%,#a9bcff);margin-top:28px;display:grid;grid-template-columns:minmax(0,1fr) 304px;border-radius:24px;overflow:hidden;background:var(--e0);color:var(--et);border:1px solid var(--el);box-shadow:0 40px 90px -40px rgba(0,0,0,.6);font-size:13px;text-align:start}
.ed h3{font-size:11px;letter-spacing:.09em;text-transform:uppercase;color:var(--em);margin:0;font-weight:650}
#studio .ed button,#studio .ed .st-btn{min-height:0;font:inherit;font-weight:560;padding:7px 12px;border-radius:9px;border:1px solid var(--el);background:var(--e2);color:var(--et);cursor:pointer;line-height:1.2;transition:background .15s,border-color .15s,color .15s,transform .15s}
#studio .ed button:hover{border-color:#41455499;background:#232632}#studio .ed button:active{transform:scale(.97)}
#studio .ed button[aria-pressed=true]{background:var(--ea);border-color:transparent;color:#0a0b10}
#studio .ed button:disabled{opacity:.38;cursor:default;transform:none}
#studio .ed :focus-visible{outline:2px solid var(--ea);outline-offset:2px}
.st-bar{grid-column:1/-1;display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:10px 12px;background:var(--e1);border-bottom:1px solid var(--el)}
.st-brand{display:flex;align-items:center;gap:8px;font-weight:700;font-size:14px;margin-right:4px}.st-brand svg{width:18px;height:18px}
.st-seg,.st-seg2,.st-seg4{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;background:var(--e0);border:1px solid var(--el);border-radius:10px;padding:2px;gap:2px}
#studio .st-seg button,#studio .st-seg2 button,#studio .st-seg4 button{border:0;background:transparent;padding:6px 10px}
#studio .st-seg4 button{padding:6px 2px;font-size:12px}
#studio .st-seg button[aria-pressed=true],#studio .st-seg2 button[aria-pressed=true],#studio .st-seg4 button[aria-pressed=true]{background:var(--ea);color:#0a0b10}
.st-file{position:relative;overflow:hidden;display:inline-block}#studio .st-file input{position:absolute;inset:0;opacity:0;cursor:pointer;min-height:0;padding:0}
.st-grow{flex:1}
.st-time{font:12px ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--em);font-variant-numeric:tabular-nums;padding:0 6px}
#studio .st-export{background:var(--ea);color:#0a0b10;border-color:transparent;font-weight:650}
.st-view{position:relative;padding:20px;display:grid;place-items:center;background:radial-gradient(70% 70% at 50% 40%,#1b1d26,var(--e0));min-width:0}
.st-view canvas{width:100%;aspect-ratio:16/9;display:block;border-radius:10px;background:repeating-conic-gradient(#1f2129 0 25%,#17181e 0 50%) 0 0/20px 20px;box-shadow:0 0 0 1px var(--el),0 30px 70px -24px #000;cursor:pointer}
.is-photo .st-view canvas{cursor:crosshair}
.st-view.over::after{content:'Drop to load';position:absolute;inset:12px;border:2px dashed var(--ea);border-radius:16px;display:grid;place-items:center;font-size:17px;font-weight:650;background:rgba(10,11,16,.7)}
.st-status{position:absolute;left:32px;bottom:32px;margin:0;padding:7px 11px;border-radius:9px;background:rgba(10,11,16,.75);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);color:var(--et);font-size:12px;max-width:calc(100% - 64px);pointer-events:none}
.st-status:empty{display:none}
.st-insp{grid-column:2;grid-row:2/4;border-left:1px solid var(--el);background:var(--e1);padding:16px;display:flex;flex-direction:column;gap:22px;min-width:0}
.st-group{display:flex;flex-direction:column;gap:10px}
.st-presets{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
#studio .st-presets button{display:flex;flex-direction:column;align-items:center;gap:7px;padding:9px 4px 8px;font-size:11.5px;border-radius:11px}
#studio .st-presets button[aria-pressed=true]{box-shadow:0 0 0 1px var(--ea),0 8px 22px -10px var(--ea)}
.pv{position:relative;width:46px;height:30px;display:block;perspective:80px}
.pv i{position:absolute;bottom:3px;width:11px;height:11px;border-radius:3px;background:currentColor}
.pv i:nth-child(1){left:5px}.pv i:nth-child(2){left:17px;width:12px;height:19px;border-radius:3px}.pv i:nth-child(3){left:31px;border-radius:50%}
#studio .st-presets button:hover .pv i,#studio .st-presets button[aria-pressed=true] .pv i{animation:var(--pv) 1.6s cubic-bezier(.34,1.56,.64,1) infinite both}
.pv i:nth-child(2){animation-delay:.08s!important}.pv i:nth-child(3){animation-delay:.16s!important}
.pv-pop{--pv:pvPop}.pv-assemble{--pv:pvAsm}.pv-gravity{--pv:pvDrop}.pv-flip{--pv:pvFlip}.pv-wipe{--pv:pvWipe}.pv-pixel{--pv:pvPix}.pv-glitch{--pv:pvGlitch}.pv-orbit{--pv:pvOrbit}.pv-focus{--pv:pvFocus}
@keyframes pvPop{0%{transform:scale(0)}35%,100%{transform:scale(1)}}
@keyframes pvAsm{0%{transform:translate(-14px,-12px) rotate(-60deg);opacity:0}40%,100%{transform:none;opacity:1}}
@keyframes pvDrop{0%{transform:translateY(-26px)}25%{transform:translateY(0) scale(1.15,.85)}35%{transform:translateY(-6px)}45%,100%{transform:none}}
@keyframes pvFlip{0%{transform:rotateY(90deg)}40%,100%{transform:rotateY(0)}}
@keyframes pvWipe{0%{clip-path:inset(0 100% 0 0)}40%,100%{clip-path:inset(0)}}
@keyframes pvPix{0%{opacity:0}10%{opacity:.4}20%{opacity:.15}30%,100%{opacity:1}}
@keyframes pvGlitch{0%,4%{transform:translateX(-5px);opacity:.4}8%{transform:translateX(4px)}12%{transform:translateX(-2px);opacity:1}16%,100%{transform:none}}
@keyframes pvOrbit{0%{transform:rotate(-200deg) translateX(12px) rotate(200deg) scale(.4)}45%,100%{transform:none}}
@keyframes pvFocus{0%{filter:blur(4px);transform:scale(1.4);opacity:0}45%,100%{filter:none;transform:none;opacity:1}}
.st-insp label:not(.chk){display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:8px;font-weight:560}.st-insp label:not(.chk) input{flex-basis:100%}.st-insp output{font:12px ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--em)}
#studio .st-insp input[type=range]{accent-color:var(--ea);padding:0;border:0;min-height:0;background:none;width:100%;margin:0}
.chks{display:grid;grid-template-columns:1fr 1fr;gap:8px 10px}
.st-insp label.chk{display:flex;align-items:center;gap:8px;font-weight:500;color:#c9cbd6}
#studio .st-insp input[type=checkbox]{accent-color:var(--ea);min-height:0;padding:0;width:15px;height:15px;margin:0}
.ed .hint{color:var(--em);font-size:12px;margin:0;line-height:1.45}
.photo-only{display:none!important}.is-photo .photo-only{display:flex!important}.is-photo .flat-only{display:none!important}
.st-tl{grid-column:1;grid-row:3;border-top:1px solid var(--el);background:var(--e1);--col:200px;min-width:0}
.tl-tools{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 12px;border-bottom:1px solid var(--el)}.st-sel{font-weight:650;min-width:92px}
.tl-body{position:relative}
.tl-grid{display:grid;grid-template-columns:var(--col) 1fr;border-bottom:1px solid var(--el);overflow:hidden;scrollbar-gutter:stable}
.tl-head{padding:7px 12px;color:var(--em);font-size:11px;text-transform:uppercase;letter-spacing:.09em;font-weight:650}
.tl-scrub{position:relative;height:30px;cursor:ew-resize;margin-right:18px;touch-action:none}
.tl-ruler{position:absolute;inset:0}.tl-ruler i{position:absolute;top:0;bottom:0;border-left:1px solid var(--el);font:10px ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--em);padding:8px 0 0 5px;font-style:normal}
.tl-rows{max-height:200px;overflow:auto;scrollbar-gutter:stable}
.tl-row{display:grid;grid-template-columns:30px calc(var(--col) - 30px) 1fr;align-items:center;height:38px;border-bottom:1px solid #1c1e26}
.tl-row.on{background:color-mix(in oklab,var(--ea) 14%,var(--e1))}.tl-row.off{opacity:.45}
#studio .ed .tl-eye{border:0;background:none;padding:0;color:var(--em);font-size:11px;width:30px;height:38px}
#studio .ed .tl-name{display:flex;align-items:center;gap:9px;border:0;background:none;padding:0 8px 0 0;font-weight:520;text-align:start;justify-content:flex-start;white-space:nowrap;overflow:hidden;height:38px;border-radius:0}
#studio .ed .tl-name[aria-pressed=true]{background:none;color:var(--et)}
.tl-name canvas{width:40px;height:28px;border-radius:6px;background:#0a0b0f;flex:none;box-shadow:inset 0 0 0 1px var(--el)}
.tl-track{position:relative;height:100%;margin-right:18px}
.tl-track b{position:absolute;top:11px;height:16px;min-width:4px;border-radius:5px;background:var(--c);box-shadow:inset 0 0 0 1px rgba(255,255,255,.22),0 2px 8px -2px var(--c)}
.tl-track b.exit{opacity:.4}
.tl-playhead{position:absolute;top:0;bottom:0;width:2px;background:#ff5a5f;pointer-events:none;z-index:3}
.tl-playhead::before{content:'';position:absolute;top:0;left:-5px;border:6px solid transparent;border-top-color:#ff5a5f}
.tl-empty{padding:16px 12px;color:var(--em);margin:0}
@media(max-width:960px){.ed{grid-template-columns:1fr}.st-insp{grid-column:1;grid-row:auto;border-left:0;border-top:1px solid var(--el)}.st-tl{grid-row:auto}.st-tl{--col:150px}.st-time{display:none}.st-view{padding:10px}.st-status{left:20px;bottom:20px}}
@media(prefers-reduced-motion:reduce){.pv i{animation:none!important}}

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

SECTION_HTML = '''<section id=studio aria-labelledby=studio-title><div class=lab-head><h2 class=big id=studio-title>Motion Studio</h2><p>Turn a logo, illustration or photo into motion graphics. Every shape becomes a layer on a timeline and moves on real springs, with a camera, shadows and film grain. Merge or delete layers when the split isn't right, then export a video. Your image never leaves this browser.</p></div>
<div class=ed>
 <div class=st-bar><span class=st-brand><svg viewBox="-1 -1 18 18" aria-hidden="true"><path fill="#1016da" d="M0 4h4v4h2v2.5h4V13h3v3H0Z"/><path fill="#c9d2ff" d="M16 12h-4V8h-2V5.5H6V3H3V0h13Z"/><path fill="#5b8cff" d="M7 7h2v2H7Z"/></svg>Studio</span>
  <div class=st-seg role=group aria-label="Image type"><button type=button data-mode=flat>Graphic</button><button type=button data-mode=photo>Photo · AI</button></div>
  <label class="st-btn st-file"><input type=file accept="image/*" aria-label="Upload an image">Upload image</label>
  <button type=button class="st-btn st-sample-logo">Logo sample</button><button type=button class="st-btn st-sample-photo">Photo sample</button>
  <span class=st-grow></span><span class=st-time>0.00 / 0.00 s</span>
  <button type=button class="st-btn st-loop" aria-pressed=false>↻ Loop</button><button type=button class="st-btn st-play" aria-pressed=false>▶ Play</button><button type=button class="st-btn st-export">Export video</button></div>
 <div class=st-view><canvas aria-label="Motion Studio stage: click a layer to select it"></canvas><p class=st-status aria-live=polite></p></div>
 <div class=st-insp>
  <div class=st-group><h3>Animation</h3><div class=st-presets></div></div>
  <div class=st-group><h3>Feel</h3><div class=st-seg4 role=group aria-label=Feel><button type=button data-set=feel data-v=soft>Soft</button><button type=button data-set=feel data-v=smooth>Smooth</button><button type=button data-set=feel data-v=bouncy>Bouncy</button><button type=button data-set=feel data-v=snappy>Snappy</button></div>
   <label>Speed <output for=speed>1.00×</output><input type=range name=speed min=0.5 max=2 step=0.05 value=1></label>
   <label>Stagger <output for=spread>55%</output><input type=range name=spread min=0 max=1 step=0.05 value=0.55></label>
   <div class=st-seg2 role=group aria-label=Ending><button type=button data-set=ending data-v=hold>Hold</button><button type=button data-set=ending data-v=exit>Hold, then exit</button></div>
   <label class=chk><input type=checkbox name=idle checked> Idle life after landing</label></div>
  <div class=st-group><h3>Scene</h3>
   <div class="st-seg4 flat-only" role=group aria-label=Background><button type=button data-set=bg data-v=studio>Studio</button><button type=button data-set=bg data-v=light>Light</button><button type=button data-set=bg data-v=brand>Brand</button><button type=button data-set=bg data-v=transparent>None</button></div>
   <div class="st-seg2 photo-only" role=group aria-label=Background><button type=button data-set=bg data-v=photo>Photo</button><button type=button data-set=bg data-v=blurred>Blurred photo</button></div>
   <div class=chks><label class=chk><input type=checkbox name=camera checked> Camera</label><label class=chk><input type=checkbox name=depth checked> Depth</label><label class=chk><input type=checkbox name=blur checked> Motion blur</label><label class=chk><input type=checkbox name=shadow checked> Shadows</label><label class=chk><input type=checkbox name=grain checked> Film grain</label><label class=chk><input type=checkbox name=vignette checked> Vignette</label><label class=chk><input type=checkbox name=light> Light sweep</label></div></div>
  <div class="st-group flat-only"><h3>Split</h3><label>Colour detail <output for=detail>6</output><input type=range name=detail min=2 max=10 value=6></label><p class=hint>Fewer colours give bigger shapes. Click shapes on the stage or in the timeline, then merge or delete them.</p></div>
  <div class="st-group photo-only"><h3>Cut out</h3><p class=hint>Click an object on the stage and the AI cuts it out. Click a cut-out to select it. The first use loads a 6 MB model.</p></div>
 </div>
 <div class=st-tl><div class=tl-tools><span class=st-sel>No layers</span><button type=button class="st-btn st-merge" disabled>Merge</button><button type=button class="st-btn st-delete" disabled>Delete</button><span class=hint>Shift-click to select several</span></div>
  <div class=tl-body><div class=tl-grid><div class=tl-head>Layers</div><div class=tl-scrub tabindex=0 role=slider aria-label="Timeline: drag to scrub"><div class=tl-ruler></div></div></div><div class=tl-rows></div><p class=tl-empty>Load an image to see its layers.</p><div class=tl-playhead></div></div></div>
</div></section>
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
