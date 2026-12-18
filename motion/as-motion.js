// AS Design UI · Motion extras (behaviour for as-motion.css)
// Include once after the page content, e.g. a script tag with src="as-motion.js".
// Presets with a ".play" state start when they scroll into view. Call ASMotion.replay(el) to run one again.
(()=>{
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
const all=(q,r=document)=>[...r.querySelectorAll(q)]
const PLAYS='.as-cascade,.as-highlight,.as-ring,.as-bars,.as-line,.as-logo,.as-scramble'

// Split text into letters for the cascade
function split(el){
 if(el.dataset.split)return;el.dataset.split='1'
 const text=el.textContent;el.setAttribute('aria-label',text);el.textContent=''
 ;[...text].forEach((c,i)=>{const s=document.createElement('span');s.className='ch';s.textContent=c;s.style.setProperty('--i',i);s.setAttribute('aria-hidden','true');el.append(s)})
}

// Decode text letter by letter
function scramble(el){
 const target=el.dataset.text||el.textContent;el.dataset.text=target
 if(reduce){el.textContent=target;return}
 const glyphs='ABCDEFGHJKLMNPRSTUVWXYZ0123456789#%&*+<>/'
 let frame=0;const total=target.length*2+12
 cancelAnimationFrame(el._raf)
 const tick=()=>{
  const done=Math.max(0,Math.floor((frame-10)/2))
  el.innerHTML=[...target].map((c,i)=>i<done||c===' '?c.replace(/[&<>]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[m])):'<span class="glyph">'+glyphs[(Math.random()*glyphs.length)|0]+'</span>').join('')
  if(frame++<total)el._raf=requestAnimationFrame(tick);else el.textContent=target
 }
 tick()
}

// Count a number up to its value
function count(el){
 const end=+el.dataset.count;if(reduce){el.textContent=end;return}
 const t0=performance.now(),d=1400
 const f=t=>{const p=Math.min(1,(t-t0)/d);el.textContent=Math.round(end*(1-Math.pow(1-p,3)));if(p<1)requestAnimationFrame(f)}
 requestAnimationFrame(f)
}

function play(el){
 if(el.matches('.as-cascade'))split(el)
 if(el.matches('.as-scramble'))scramble(el)
 el.classList.add('play')
 all('[data-count]',el).forEach(count)
}
function replay(el){el.classList.remove('play');void el.offsetWidth;requestAnimationFrame(()=>play(el))}

const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){play(e.target);io.unobserve(e.target)}}),{threshold:.35})
all(PLAYS).forEach(el=>{if(el.matches('.as-cascade'))split(el);io.observe(el)})

// Glow button follows the pointer
all('.as-glow').forEach(b=>{
 const position=e=>{
  const r=b.getBoundingClientRect()
  b.style.setProperty('--gx',(e.clientX-r.left)+'px')
  b.style.setProperty('--gy',(e.clientY-r.top)+'px')
 }
 b.addEventListener('pointerdown',position)
 b.addEventListener('pointermove',position)
})

// Confirm button: busy, then done, then back to idle
all('.as-confirm').forEach(b=>b.addEventListener('click',()=>{
 if(b.dataset.state)return
 const label=b.querySelector('.label').textContent
 b.dataset.state='busy';b.setAttribute('aria-busy','true')
 setTimeout(()=>{b.dataset.state='done';b.removeAttribute('aria-busy');b.setAttribute('aria-label',b.dataset.done||'Done')},1200)
 setTimeout(()=>{delete b.dataset.state;b.setAttribute('aria-label',label)},2900)
}))

// Switch
all('.as-switch').forEach(s=>{s.setAttribute('role','switch');if(!s.hasAttribute('aria-checked'))s.setAttribute('aria-checked','false');s.addEventListener('click',()=>s.setAttribute('aria-checked',String(s.getAttribute('aria-checked')!=='true')))})

// Card stack: depth from order; click sends the top card to the back
function depth(stack){[...stack.children].forEach((c,i)=>c.style.setProperty('--d',i))}
all('.as-stack').forEach(st=>{depth(st);st.addEventListener('click',()=>{const top=st.firstElementChild;if(!top||top.classList.contains('out'))return;top.classList.add('out');setTimeout(()=>{top.classList.remove('out');st.append(top);depth(st)},reduce?0:380)})})

// Flip card: also turns with Enter or Space
all('.as-flip').forEach(f=>{f.tabIndex=0;f.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();f.classList.toggle('on')}});f.addEventListener('click',()=>f.classList.toggle('on'))})

// Notifications: push() adds one on top, keeps three
function push(box,title,body){
 const n=document.createElement('div');n.className='note';n.setAttribute('role','status')
 n.innerHTML='<i></i><div><strong></strong><small></small></div>';n.querySelector('strong').textContent=title;n.querySelector('small').textContent=body
 box.prepend(n);[...box.children].forEach((c,i)=>{c.style.setProperty('--d',i);if(i>2)c.remove()})
}

// Search reveal
all('.as-search').forEach(s=>{const b=s.querySelector('button'),i=s.querySelector('input');b.setAttribute('aria-expanded','false');b.addEventListener('click',()=>{const open=!s.classList.contains('open');s.classList.toggle('open',open);b.setAttribute('aria-expanded',String(open));if(open)setTimeout(()=>i.focus(),200)})})

// Action menu: actions spread over a quarter circle
all('.as-fab').forEach(f=>{const b=f.querySelector('button'),items=all('a',f);const rtl=getComputedStyle(f).direction==='rtl'
 items.forEach((a,i)=>{a.style.setProperty('--i',i);a.style.setProperty('--r',((rtl?1:-1)*(i*45))+'deg');a.tabIndex=-1})
 b.setAttribute('aria-expanded','false')
 b.addEventListener('click',()=>{const open=!f.classList.contains('open');f.classList.toggle('open',open);b.setAttribute('aria-expanded',String(open));items.forEach(a=>a.tabIndex=open?0:-1)})})

// Compare slider
all('.as-compare input').forEach(r=>{const set=()=>r.parentElement.style.setProperty('--split',r.value+'%');r.addEventListener('input',set);set()})


// Code tree: folders open and close, a bar slides to the selected file, its code fades in
function hl(code){
 const esc=code.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
 return esc.replace(/(\/\/[^\n]*)|('[^'\n]*'|"[^"\n]*"|`[^`]*`)|\b(import|from|export|default|function|const|let|return|type|interface|async|await|new|if|else)\b|\b(\d+)\b/g,(m,c,str,k,n)=>c?'<span class="c">'+c+'</span>':str?'<span class="s">'+str+'</span>':k?'<span class="k">'+k+'</span>':'<span class="n">'+n+'</span>')
}
all('.as-code').forEach(box=>{
 const tree=box.querySelector('.as-tree'),bar=document.createElement('i'),tab=box.querySelector('.tab span')
 bar.className='bar';tree.prepend(bar)
 all('pre',box).forEach(pre=>{pre.innerHTML=hl(pre.textContent)})
 const place=()=>{const sel=tree.querySelector('[aria-selected=true]>button');if(!sel)return;const t=tree.getBoundingClientRect(),r=sel.getBoundingClientRect();bar.style.setProperty('--y',(r.top-t.top)+'px');bar.style.setProperty('--h',r.height+'px')}
 const show=li=>{all('[aria-selected]',tree).forEach(x=>x.setAttribute('aria-selected','false'));li.setAttribute('aria-selected','true')
  const id=li.dataset.file;all('pre',box).forEach(pre=>{const on=pre.dataset.file===id;pre.hidden=!on;if(on&&!reduce){pre.classList.remove('in');void pre.offsetWidth;pre.classList.add('in')}})
  if(tab)tab.textContent=li.querySelector('button').textContent.trim();place()}
 all('li',tree).forEach(li=>{li.setAttribute('role','treeitem');const b=li.querySelector(':scope>button')
  b.addEventListener('click',()=>{if(li.hasAttribute('aria-expanded')){li.setAttribute('aria-expanded',String(li.getAttribute('aria-expanded')!=='true'));const t0=performance.now();const follow=()=>{place();if(performance.now()-t0<450)requestAnimationFrame(follow)};follow()}else show(li)})})
 tree.setAttribute('role','tree')
 const first=tree.querySelector('[aria-selected=true]')||tree.querySelector('li[data-file]');if(first)show(first)
 addEventListener('resize',place)
})

// Pricing plans: prices roll digit by digit when the billing period changes
function roll(el,value){
 const text=String(value);el.setAttribute('aria-label',(el.dataset.prefix||'')+text)
 if(el.children.length!==text.length){el.innerHTML='';[...text].forEach((_,i)=>{const d=document.createElement('span');d.className='dg';d.setAttribute('aria-hidden','true');d.innerHTML='<span style="--i:'+i+'">'+'0123456789'.split('').map(n=>'<i>'+n+'</i>').join('')+'</span>';el.append(d)})}
 ;[...el.children].forEach((d,i)=>{const n=Number(text[i]);d.firstChild.style.transform='translateY('+(-n*10)+'%)';d.style.width=d.firstChild.children[n].getBoundingClientRect().width+'px'})
}
all('.as-plans').forEach(box=>{
 const sw=box.querySelector('.as-switch'),labels=all('.billing [data-period]',box)
 const set=yearly=>{labels.forEach(l=>l.classList.toggle('on',(l.dataset.period==='yearly')===yearly));all('.as-roll',box).forEach(r=>roll(r,yearly?r.dataset.yearly:r.dataset.monthly))}
 set(sw.getAttribute('aria-checked')==='true')
 sw.addEventListener('click',()=>requestAnimationFrame(()=>set(sw.getAttribute('aria-checked')==='true')))
})
window.ASMotion={play,replay,push,scramble,roll,highlight:hl}
})()
