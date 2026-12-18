// Additional screens share Website Starter's palette, view transitions and motion engine.
;(()=>{
const q=s=>document.querySelector(s)
const options={asFont:'Geist',asRadius:'12px',asDensity:'24px',asDepth:'soft'}
const query=new URLSearchParams(location.search)
if(/^#[a-f0-9]{6}$/i.test(query.get('brand')))$('picker').value=query.get('brand')
if(['light','dark'].includes(query.get('mode')))dark=query.get('mode')==='dark'
let saved={}
try{saved=JSON.parse(localStorage.getItem('as.studio'))||{}}catch{}
for(const key in options){
 const value=query.get(key)||saved[key]
 if([...$(key).options].some(o=>o.value===value))$(key).value=value
 $(key).onchange=()=>draw()
}
function prefs(){return Object.fromEntries(Object.keys(options).map(key=>[key,$(key).value]))}
function copyText(value){
 if(navigator.clipboard)return navigator.clipboard.writeText(value).then(()=>toast('Copied')).catch(()=>manual(value))
 manual(value)
}
function manual(value){
 const box=document.createElement('dialog'),area=document.createElement('textarea'),close=document.createElement('button')
 area.value=value;area.readOnly=true;area.style.cssText='width:100%;height:12em;margin-bottom:12px';area.setAttribute('aria-label','Select and copy')
 close.textContent='Close';close.onclick=()=>box.close();box.onclose=()=>box.remove()
 box.append(area,close);document.body.append(box);box.showModal();area.select()
}
for(const [name,hex] of presets){
 const b=document.createElement('button');b.title=name;b.setAttribute('aria-label',name);b.style.background=hex;b.dataset.hex=hex
 b.onclick=()=>vt(()=>choose(hex));q('.as-options').append(b)
}
for(const n of steps){
 const b=document.createElement('button');b.innerHTML='<i></i>'+n
 b.onclick=()=>copyText(p.brand[n]);$('asScale').append(b)
}
function choose(hex){$('picker').value=hex;draw();markPreset()}
$('seed').oninput=e=>choose(e.target.value)
$('seedHex').oninput=e=>{if(/^#?[a-f0-9]{6}$/i.test(e.target.value))choose('#'+e.target.value.replace('#',''))}
$('seedHex').onblur=()=>{$('seedHex').value=p.base.brand.toUpperCase()}
$('seedHex').onkeydown=e=>{if(e.key==='Enter')e.target.blur()}
$('asReset').onclick=()=>{for(const k in options)$(k).value=options[k];choose($('picker').defaultValue);toast('Theme reset')}
$('asShare').onclick=()=>{
 const args=new URLSearchParams({...prefs(),brand:p.base.brand,mode:dark?'dark':'light'})
 const url=new URL(location.href);url.search=args;url.hash='theme-studio'
 if(url.protocol==='file:')manual('Open Website Starter.html with these settings appended to its URL:\n?'+args+'#theme-studio')
 else copyText(url.href)
}
const monthly=[39,52,44,65,53,79,70,88,61,84,76,100].map((h,i)=>{
 const s='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[i]+'   $'+Math.round(h*248.6).toLocaleString('en-US')
 const bar=document.createElement('i');bar.style.setProperty('--h',h+'%');bar.title=s;$('asBars').append(bar);return s
})
$('asReport').onclick=()=>manual('Monthly revenue · USD\n\n'+monthly.join('\n'))
const cards=all('.as-examples [data-type]'),tabs=all('#asTabs button')
let group='All'
function filterCards(){
 const term=$('asFind').value.toLowerCase().trim()
 cards.forEach(c=>c.hidden=(group!=='All'&&group!==c.dataset.type)||!c.querySelector('h3').textContent.toLowerCase().includes(term))
 tabs.forEach(b=>b.setAttribute('aria-pressed',String(b.textContent===group)))
 $('asEmpty').hidden=cards.some(c=>!c.hidden)
}
tabs.forEach(b=>b.onclick=()=>{group=b.textContent;filterCards()});$('asFind').oninput=filterCards;filterCards()
for(const c of cards){
 const b=document.createElement('button');b.className='as-snippet';b.textContent='Copy HTML'
 b.setAttribute('aria-label','Copy '+c.querySelector('h3').textContent+' HTML')
 b.onclick=()=>copyText(c.querySelector('div').outerHTML);c.append(b)
}
let demo={name:'',flags:[true,false],value:75}
try{demo=JSON.parse(localStorage.getItem('as.demo.v1'))||demo}catch{}
const flags=all('.as-examples [role=switch]')
$('asProgress').oninput=()=>q('output[for=asProgress]').textContent=$('asProgress').value+'%'
function restore(){
 $('asName').value=demo.name;flags.forEach((c,i)=>c.checked=demo.flags[i]);$('asProgress').value=demo.value;$('asProgress').oninput()
}
restore()
$('asSave').onclick=()=>{
 demo={name:$('asName').value,flags:flags.map(c=>c.checked),value:$('asProgress').value}
 try{localStorage.setItem('as.demo.v1',JSON.stringify(demo))}catch{}
 toast('Component settings saved')
}
$('asCancel').onclick=()=>{restore();toast('Changes discarded')}
const topics=all('#asTopics button:not(#asTokens)')
let topic=2
function read(){
 const label=topics[topic].textContent,t=dark?p.dark:p.light
 const [title,body,step,code]=[
 ['AS Design UI','Start with one colour. Use the same theme in your site, components and motion previews.','Use the theme','body {\n  background: var(--background);\n  color: var(--text);\n}'],
 ['Installation','Export the CSS and link the file in your document head.','Load the stylesheet','<link rel="stylesheet" href="AS-Design-UI.css">'],
 ['Your first theme','Choose a colour in Theme Studio, then export your theme as CSS variables.','Add your tokens',':root {\n  --brand: '+p.base.brand+';\n  --primary: '+t.primary+';\n  --on-primary: '+t['on-primary']+';\n}'],
 ['Colours','Set data-theme="dark" on the root element to switch the exported stylesheet to dark mode.','Use semantic colours','button {\n  background: var(--primary);\n  color: var(--on-primary);\n}'],
 ['Typography','Your CSS uses the font selected in Theme Studio. Load the font separately if needed.','Choose the typeface','body { font-family: var(--as-font), system-ui; }'],
 ['Spacing','Density sets the padding on preview cards. Use the same spacing in your own panels.','Space your panels','.panel {\n  padding: var(--as-gap);\n  border-radius: var(--as-radius);\n}'],
 ['Motion','Copy a preset from the motion library and include the two motion assets from the project.','Add the motion library','<link rel="stylesheet" href="motion/as-motion.css">\n<script defer src="motion/as-motion.js"></'+'script>']
 ][topic]
 $('asTopic').value=String(topic)
 topics.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===topic)))
 $('asPath').textContent=(topic<3?'GET STARTED':'FOUNDATIONS')+'   /   '+label.toUpperCase()
 q('.as-reading h2').textContent=title;q('.as-reading p').textContent=body;q('.as-reading h3').textContent='01   '+step
 q('.as-sample pre').textContent=code;q('.as-sample span').textContent=code.startsWith('<')?'index.html':'theme.css'
 $('asNext').textContent='Next   /   '+topics[(topic+1)%topics.length].textContent+' →'
}
topics.forEach((b,i)=>{b.onclick=()=>{topic=i;read()};$('asTopic').add(new Option(b.textContent,i))})
$('asTopic').onchange=e=>{topic=+e.target.value;read()}
$('asNext').onclick=()=>{topic=(topic+1)%topics.length;read();$('docs').scrollIntoView()}
$('asTokens').onclick=()=>$('export').click()
$('asCopy').onclick=()=>copyText(q('.as-sample pre').textContent)
$('asPageCopy').onclick=()=>copyText(q('.as-reading').innerText)
const original=draw
draw=()=>{
 original()
 const pref=prefs(),shadow={soft:'0 2px 6px rgb(0 0 0 / 4%)',raised:'0 12px 36px rgb(0 0 0 / 14%)',flat:'none'}
 const extra={'as-font':'"'+pref.asFont+'"','as-radius':pref.asRadius,'as-gap':pref.asDensity,'as-shadow':shadow[pref.asDepth]}
 Object.assign(p.base,extra)
 Object.entries(extra).forEach(([k,v])=>document.documentElement.style.setProperty('--'+k,v))
 try{localStorage.setItem('as.studio',JSON.stringify(pref))}catch{}
 $('seed').value=p.base.brand;$('seedHex').value=p.base.brand.toUpperCase()
 $('asMode').textContent=dark?'DARK':'LIGHT'
 all('.as-options button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.hex===p.base.brand)))
 all('#asScale button').forEach((b,i)=>{const v=p.brand[steps[i]];b.firstChild.style.background=v;b.title='Copy '+v})
 const t=dark?p.dark:p.light
 $('asContrast').textContent='Button text contrast   '+contrast(t.primary,t['on-primary']).toFixed(2)+' : 1'
 read()
}
$('picker').oninput=()=>draw();draw();markPreset()
const menu=open=>{q('header nav').classList.toggle('open',open);$('asMenu').textContent=open?'Close ×':'Menu +';$('asMenu').setAttribute('aria-expanded',String(open))}
$('asMenu').onclick=()=>menu(!q('header nav').classList.contains('open'))
q('header nav').addEventListener('click',()=>menu(false))
addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)})
// Keep the original preset elements, replay controls and event handlers intact.
const categories=all('#sections .cat')
const jumps=document.createElement('nav')
jumps.className='preset-jumps'
jumps.setAttribute('aria-label','Motion categories')
for(const category of categories){
 const a=document.createElement('a')
 a.href='#'+category.id
 a.textContent=category.querySelector('h2').textContent
 jumps.append(a)
}
$('motion-title').textContent='Three curves move everything.'
$('curveList').before(jumps)
const more=document.createElement('a')
more.href='#motion'
more.className='browse-motion'
more.textContent='Explore all 21 motion presets →'
$('studio').querySelector('.lab-head p').append(document.createElement('br'),more)
const browse=more.cloneNode(true)
$('components').querySelector('.as-heading p').append(document.createElement('br'),browse)
function route(){
 const id=location.hash.slice(1),target=$(id)
 const view=target?.closest('#motion')?'motion':target?.closest('#studio')?'studio':['docs','components','theme-studio','brief'].includes(id)?id:'home'
 for(const section of all('main>section')){
 const belongs=section.classList.contains('as-page')?section.id:['studio','motion'].includes(section.id)?section.id:'home'
 section.hidden=belongs!==view
 }
 for(const a of all('header nav a')){
 if(a.hash==='#'+view)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')
 }
 document.title=({home:'Home',motion:'Motion Library',studio:'Motion Studio',components:'Components',docs:'Documentation','theme-studio':'Theme Studio',brief:'Start a project'})[view]+' · AS Design UI'
 menu(false)
 if(view==='home'){slide();field?.layout()}
 if(view!=='studio')q('#studio .st-play[aria-pressed=true]')?.click()
 if(target&&!['home','top','motion','studio','docs','components','theme-studio','brief'].includes(id))target.scrollIntoView({behavior:'instant'})
 else window.scrollTo({top:0,behavior:'instant'})
}
addEventListener('hashchange',route);route()
})()
