const V=figma.variables
const tag="chromaOneV1"
const key=x=>x.getSharedPluginData('chroma.one.v1',tag)
const mark=(x,k)=>x.setSharedPluginData('chroma.one.v1',tag,k)
const send=m=>figma.ui.postMessage(m)
const rgba=(hex,a=1)=>({r:parseInt(hex.slice(1,3),16)/255,g:parseInt(hex.slice(3,5),16)/255,b:parseInt(hex.slice(5),16)/255,a})
function transform(deg){
 const a=(deg-90)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),w=Math.abs(c)+Math.abs(s)
 return [[c/w,s/w,.5-(c+s)/(2*w)],[-s,c,.5+(s-c)/2]]
}
const styles=[
 ['Primary',120,'brand-400','brand-600','CTA accents only. Keep labels on solid backgrounds.'],
 ['Vivid',105,'brand-500','accent-500','Hero artwork only. Avoid behind text.'],
 ['Soft',145,'brand-50','surface','Light cards and panels only.'],
 ['Glass',135,'glass-start','glass-end','Use with background blur. Avoid behind text.'],
 ['Text',90,'focus-ring','headline-end','Headlines on plain surfaces only.']
]
async function apply(msg){
 const p=msg.palette
 const plan=msg.connect?inspectSelection(msg):null
 if(plan&&(!pending||pending!==plan.signature))throw Error('Selection changed. Review it again.')
 pending=null
 const collections=await V.getLocalVariableCollectionsAsync()
 const local=await V.getLocalVariablesAsync('COLOR')
 const paints=await figma.getLocalPaintStylesAsync()
 let group=collections.find(x=>key(x)==='theme')
 if(!group){
   group=V.createVariableCollection('AS Design UI • Theme')
   mark(group,'theme')
   group.renameMode(group.defaultModeId,'Light')
 }
 let light=group.modes.find(x=>x.name==='Light'),dark=group.modes.find(x=>x.name==='Dark')
 if(!light)throw Error('Restore the Light mode name in the theme collection and retry.')
 if(!dark){
   try{dark={modeId:group.addMode('Dark')}}catch(e){
    if(!/limit|only 1|upgrade|plan/i.test(String(e.message)))throw e
   }
 }
 const modes=dark?[[light.modeId,'light'],[dark.modeId,'dark']]:[[light.modeId,'light'],[light.modeId,'dark']]
 const refs={},lookup={}
 for(const x of local)if(x.variableCollectionId===group.id&&key(x))lookup[key(x)]=x
 function variable(k,name){
   let x=lookup[k]
   if(!x){x=V.createVariable(name,group,'COLOR');mark(x,k)}
   refs[k]=x
   return x
 }
 const raw={}
 for(const k of Object.keys(p.base)){
   if(k.indexOf('gradient-')===0)continue
   const path=k==='brand'?'Source/Brand':k.indexOf('on-')===0?'Foreground/'+k:'Scale/'+k.replace('-','/')
   variable(k,path)
   raw[k]=rgba(p.base[k])
 }
 for(const k of ['glass-start','glass-end']){
   variable(k,'Glass/'+k)
   raw[k]=k==='glass-start'?rgba(p.brand[400],.35):rgba(p.brand[200],.08)
 }
 for(const k of Object.keys(p.light))variable(k,(dark?'':'Light/')+'Semantic/'+k).name=(dark?'':'Light/')+'Semantic/'+k
 for(const pair of modes){
   const id=pair[0],theme=pair[1],d=theme==='dark'
   const prefix=!dark&&d?'Dark/':''
   const aliases={background:d?'gray-950':'gray-50',surface:d?'gray-900':null,text:d?'gray-50':'gray-950',muted:d?'gray-300':'gray-700',border:d?'gray-700':'gray-200',primary:d?'brand-400':'brand-600','primary-hover':d?'brand-300':'brand-700','primary-pressed':d?'brand-200':'brand-800','primary-subtle':d?'brand-800':'brand-100','focus-ring':d?'brand-300':'brand-700',selection:d?'accent-700':'accent-200',accent:d?'accent-400':'accent-600','headline-end':d?'accent-300':'accent-700'}
   for(const k of Object.keys(raw))refs[k].setValueForMode(id,raw[k])
   for(const k of Object.keys(p[theme])){
     const on=k.indexOf('on-')===0,source=aliases[on?k.slice(3):k]
     const target=source&&refs[(on?'on-':'')+source]
     const dest=prefix?variable(prefix+k,prefix+'Semantic/'+k):refs[k]
     dest.setValueForMode(id,target?V.createVariableAlias(target):rgba(p[theme][k]))
   }
 }
 for(const theme of (dark?['light']:['light','dark'])){
 for(const spec of styles){
   const name=(theme==='dark'?'Dark/':'')+spec[0],angle=spec[1]
   let style=paints.find(x=>key(x)===name)
   if(!style){style=figma.createPaintStyle();mark(style,name);style.name='AS Design UI/'+name}
   style.description=angle+'° · '+spec[4]
   const stops=spec.slice(2,4).map((k,position)=>({position,color:raw[k]||rgba(p[theme][k]),boundVariables:{color:V.createVariableAlias(refs[theme==='dark'&&!raw[k]?'Dark/'+k:k])}}))
   style.paints=[{type:'GRADIENT_LINEAR',gradientTransform:transform(angle),gradientStops:stops}]
 }
 }
 figma.root.setSharedPluginData('chroma.one.v1',tag,p.base.brand)
 const readouts=(figma.currentPage&&figma.currentPage.children||[]).filter(n=>key(n)==='sculptSite').map(n=>n.findOne(t=>key(t)==='brandReadout')).filter(Boolean)
 if(readouts.length){await figma.loadFontAsync({family:'Geist',style:'Medium'});for(const n of readouts)n.characters=p.base.brand.toUpperCase()}
 if(msg.type==='site'){
  const pair=await website(refs,group,dark,light)
  const total=await prototypeSites(pair,refs,group,dark,light)
  for(const root of pair){
    if(root.getSharedPluginData('chroma.one.v1','signatureFit')==='1')continue
    for(const row of root.findAll(n=>n.type==='FRAME'&&n.name==='Studio signature'))row.primaryAxisSizingMode='AUTO'
    root.setSharedPluginData('chroma.one.v1','signatureFit','1')
  }
  figma.currentPage.selection=[pair[0]];figma.viewport.scrollAndZoomIntoView(pair)
  figma.commitUndo();send({done:true,connected:true,message:'Prototypes ready. '+total+' new interactions. Select a desktop or mobile frame and click Present.'});return
 }
 if(msg.showcase)await showcase(refs,group,dark,light)
 if(plan){
  const message=await connect(plan,refs,group,dark,light)
  figma.commitUndo()
  send({done:true,connected:true,message:message+' '+auditSite(refs,p,dark)})
  return
 }
 figma.commitUndo()
 send({done:true,message:auditSite(refs,p,dark)||Object.keys(refs).length+' variables · '+(dark?'5 styles · Light + Dark':'10 styles · Light + Dark groups (1 mode)')})
}
figma.showUI(__html__,{width:380,height:680,title:'AS Design UI'})
let busy=false,pending=null
if(figma.on)figma.on('selectionchange',()=>{pending=null;send({selection:true})})
figma.ui.onmessage=async msg=>{
 if(msg.type==='ready'){send({seed:figma.root.getSharedPluginData('chroma.one.v1',tag)||'#332D52'});return}
 if(msg.type==='site'&&!busy){busy=true;try{await apply(msg)}catch(e){send({error:true,message:String(e.message||e)})}finally{busy=false}return}
 if(msg.type==='review'&&!busy){
  try{
   const plan=inspectSelection(msg);pending=plan.signature
   send({review:true,message:plan.summary,counts:plan.counts})
  }catch(e){send({reviewError:true,message:String(e.message||e)})}
  return
 }
 if(busy||msg.type!=='apply')return
 busy=true
 try{await apply(msg)}catch(e){send({error:true,message:String(e.message||e)+' · Check edit access. Undo any partial changes.'})}
 finally{busy=false}
}


async function showcase(refs,group,dark,light){
 const page=figma.currentPage
 const existing=page.children.find(n=>key(n)==='showcase')
 if(existing){figma.viewport.scrollAndZoomIntoView([existing]);return}
 const paints=await figma.getLocalPaintStylesAsync()
 await Promise.all(['Regular','SemiBold'].map(style=>figma.loadFontAsync({family:'Geist',style})))
 let night=false
 function fill(n,k){
  const v=refs[(night&&!dark&&refs['Dark/'+k]?'Dark/':'')+k]
  n.fills=[V.setBoundVariableForPaint({type:'SOLID',color:{r:0,g:0,b:0}},'color',v)]
 }
 function box(parent,name,x,y,w,h,k,r=0){
  const n=figma.createFrame();parent.appendChild(n);n.name=name;n.resize(w,h);n.x=x;n.y=y;n.cornerRadius=r
  if(k)fill(n,k);else n.fills=[]
  return n
 }
 function label(parent,str,x,y,size,k='text',bold=false){
  const n=figma.createText();parent.appendChild(n);n.fontName={family:'Geist',style:bold?'SemiBold':'Regular'};n.fontSize=size;n.characters=str;n.name=str;fill(n,k);n.x=x;n.y=y;return n
 }
 async function grad(n,name){
  const style=paints.find(x=>key(x)===(night&&!dark?'Dark/':'')+name)
  await n.setFillStyleIdAsync(style.id)
 }
 const board=box(page,'AS Design UI / Color showcase',page.children.reduce((right,n)=>Math.max(right,n.x+n.width+120),-600),-660,1200,1320,'background',32)
 try{
 if(dark)board.setExplicitVariableModeForCollection(group,light.modeId)
 label(board,'AS DESIGN UI     /     COLOR SYSTEM',48,40,15,'focus-ring',true)
 const headline=label(board,'One color, two themes',46,68,54,'text',true);await grad(headline,'Text')
 const chip=box(board,'Brand source',944,55,208,68,'brand',34)
 label(chip,'Brand source',48,23,18,'on-brand',true)
 const tones=[50,100,200,300,400,500,600,700,800,900,950]
 for(const [i,name] of ['Brand','Accent','Gray'].entries()){
  const row=box(board,name,48,166+94*i,1104,82,null)
  label(row,name,0,27,20,'text',true)
  tones.forEach((v,j)=>{
   const k=name.toLowerCase()+'-'+v,n=box(row,k,115+90*j,0,85,82,k,12)
   const t=label(n,String(v),0,31,15,'on-'+k,true);t.x=(85-t.width)/2
  })
 }
 label(board,'Gradients',48,477,26,'text',true)
 for(const [i,name] of ['Primary','Vivid','Soft','Glass','Text'].entries()){
  const tile=box(board,name,48+222*i,526,216,100,name==='Glass'?'brand-700':'surface',16)
  await grad(box(tile,name,0,0,216,100,null),name)
  label(board,name,48+222*i,637,16,'muted',true)
 }
 label(board,'Storefront',48,700,26,'text',true)
 for(const i of [0,1]){
  night=!!i
  const card=box(board,night?'Dark':'Light',48+560*i,752,544,520,'surface',24)
  if(dark)card.setExplicitVariableModeForCollection(group,night?dark.modeId:light.modeId)
  label(card,'Forma  /  Print shop',26,23,20,'text',true)
  label(card,night?'DARK':'LIGHT',450,26,14,'muted',true)
  const art=box(card,'Fold / 01',26,68,492,184,null,14)
  await grad(art,'Vivid')
  for(let j=0;j<16;j++){
   const petal=box(art,'Fold '+j,22+j*25,20+j*3,124,245,'brand-'+tones[(j+2)%11],62)
   petal.rotation=12+j*2
  }
  label(card,'Fold No. 01',26,270,28,'text',true)
  label(card,'$48',460,274,22,'text',true)
  label(card,'Fine art print   /   30 × 40 cm',26,312,16,'muted')
  for(const [j,k] of ['primary','primary-hover','primary-pressed'].entries()){
   const btn=box(card,k,26+j*168,354,156,54,k,12)
   const t=label(btn,['Add to bag','Hover','Pressed'][j],0,17,16,'on-'+k,true);t.x=(156-t.width)/2
  }
  box(card,'Divider',26,434,492,1,'border')
  ;['success','warning','error','info'].forEach((k,j)=>{
   box(card,k,26+j*128,471,12,12,k,6)
   label(card,['Success','Warning','Error','Info'][j],46+j*128,467,15,k,true)
  })
 }
const styles2=await figma.getLocalTextStylesAsync(),floats=await V.getLocalVariablesAsync('FLOAT'),groups=await V.getLocalVariableCollectionsAsync()
const font=style=>({family:'Geist',style})
await Promise.all(['Regular','Medium','SemiBold'].map(s=>figma.loadFontAsync(font(s))))
const tokens={},ts={}
for(const [name,nums,keys] of [['spacing',[0,2,4,8,12,16,24,32,40,48,64,80,96],[0,25,50,75,100,200,300,400,500,600,700,800,900]],['radius',[0,2,4,6,8,12,16,24,9999],[0,2,4,6,8,12,16,24,'full']]]){
 const g=groups.find(x=>key(x)==='studio-'+name)||V.createVariableCollection(groups.some(x=>x.name===name)?'AS Design UI '+name:name);mark(g,'studio-'+name)
 nums.forEach((v,i)=>{let path=name+'/'+keys[i],x=floats.find(y=>y.name===path&&y.variableCollectionId===g.id)
 if(!x){x=V.createVariable(path,g,'FLOAT');x.scopes=[name==='radius'?'CORNER_RADIUS':'GAP'];x.setValueForMode(g.defaultModeId,v)}
 tokens[name+v]=x})
}
for(const [type,sizes,weights] of [['Heading',[60,48,36,30,24,20],'000000'],['Title',[20,18,16,14,12],'11111'],['Body',[16,16,16,14,14,14],'210210'],['Button',[18,16,14,12],'2222'],['Caption',[14,14,12,12,12],'10210']]){
 sizes.forEach((z,i)=>{const name=type+'/'+type+(type==='Button'?'-'+['lg','md','sm','Xsm'][i]:' '+(i+1))
 let s=styles2.find(x=>key(x)==='studio-'+name)
 if(!s){s=figma.createTextStyle();mark(s,'studio-'+name);s.name=styles2.some(x=>x.name===name)?'AS Design UI/'+name:name;s.fontName=font(['Regular','Medium','SemiBold'][weights[i]]);s.fontSize=z;s.lineHeight={unit:'PIXELS',value:({60:60,48:48,36:40,30:36,24:32,20:28,18:28,16:24,14:20,12:16})[z]}}
 ts[type+(i+1)]=s})
}
async function type(n,k,str){await n.setTextStyleIdAsync(ts[k].id);if(str){n.characters=str;n.name=str}return n}
function round(n,r){for(let p of ['topLeftRadius','topRightRadius','bottomLeftRadius','bottomRightRadius'])n.setBoundVariable(p,tokens['radius'+r])}
function layout(n,dir,gap,pad=0,side=pad){
 n.layoutMode=dir;n.primaryAxisSizingMode='AUTO';n.counterAxisSizingMode='FIXED'
 for(let k of ['paddingLeft','paddingRight','paddingTop','paddingBottom','itemSpacing'])n.setBoundVariable(k,tokens['spacing'+(k==='itemSpacing'?gap:k==='paddingLeft'||k==='paddingRight'?side:pad)])
 if(dir==='HORIZONTAL')n.counterAxisAlignItems='CENTER'
 return n
}
function row(parent,name,w,children,gap=0,vertical=false){
 let f=figma.createFrame();parent.appendChild(f);f.name=name;f.fills=[];f.resize(w,1);for(let n of children)f.appendChild(n)
 layout(f,vertical?'VERTICAL':'HORIZONTAL',gap);if(!gap&&!vertical){f.primaryAxisAlignItems='SPACE_BETWEEN';f.primaryAxisSizingMode='FIXED';f.counterAxisSizingMode='AUTO';f.resize(w,Math.max(...children.map(n=>n.height)))}
 return f
}

night=false
const original=board.children.slice()
const base=name=>original.find(n=>n.name===name)
function panel(name,w,h){
 const n=box(board,name,0,0,w,h,'surface',24)
 n.strokes=[V.setBoundVariableForPaint({type:'SOLID',color:{r:0,g:0,b:0}},'color',refs.border)]
 return n
}
async function txt(parent,str,k,color='muted'){return type(label(parent,str,0,0,16,color),k)}
const index=row(board,'Section index',1104,[
 await type(original[0],'Body1','AS DESIGN UI   /   COLOR STUDIO'),
 await txt(board,'01   Palette          02   Gradients          03   Storefront','Title4'),
 await txt(board,'FIGMA   /   LIVE THEME','Caption1','focus-ring')])
const rule=box(board,'Rule',0,0,1104,1,'border')
const copy=row(board,'Introduction',680,[await type(headline,'Heading1','One brand color\nTwo storefront themes'),await txt(board,'Open AS Design UI, enable Live sync and pick a color to update both previews.','Body3')],16,true)
await type(chip.children[0],'Title1','Aa')
layout(chip,'HORIZONTAL',0);chip.primaryAxisSizingMode='FIXED';chip.primaryAxisAlignItems='CENTER';chip.resize(80,80);round(chip,16)
const brandCard=panel('Brand card',320,112)
brandCard.appendChild(chip)
row(brandCard,'Source label',192,[await txt(brandCard,'Brand color','Title1','text'),await txt(brandCard,'Source for both themes','Body3')],4,true)
layout(brandCard,'HORIZONTAL',16,16)
row(board,'Theme overview',1104,[copy,brandCard])
panel('Palette surface',1104,448);panel('Gradient surface',1104,240)
base('Gradients').name='Gradient Library'
base('Gray').children[0].characters='Neutral'
await txt(board,'Tonal Scales','Heading4','text')
await txt(board,'OKLCH    /    11 tones per scale','Title4')
await txt(board,'Default, hover & pressed states','Title4')
for(const angle of ['120°','105°','145°','135°','90°'])await txt(board,angle,'Caption1')
const c=board.children.slice()

const at=(name,t)=>c.find(n=>n.name===name&&(!t||n.type===t))
const palette=at('Palette surface'),library=at('Gradient surface')
for(const n of [palette,library]){round(n,24);layout(n,'VERTICAL',24,24)}
row(palette,'Palette title',1056,[await type(at('Tonal Scales'),'Heading4','01   Tonal scales'),await type(at('OKLCH    /    11 tones per scale'),'Title4','OKLCH   /   11 tones per scale')])
for(const name of ['Brand','Accent','Gray']){
 let r=at(name);palette.appendChild(r);let kids=r.children.slice()
 await type(kids[0],'Title2');kids[0].textAutoResize='HEIGHT';kids[0].resize(88,28)
 for(const a of kids.slice(1)){await type(a.children[0],'Body2');layout(a,'HORIZONTAL',0);a.primaryAxisSizingMode='FIXED';a.primaryAxisAlignItems='CENTER';a.resize(80,96);round(a,12)}
 layout(r,'HORIZONTAL',8)
}
library.appendChild(await type(at('Gradient Library'),'Heading4','02   Gradient library'))
let tiles=[]
for(let i=0;i<5;i++){
 const name=['Primary','Vivid','Soft','Glass','Text'][i],tile=at(name,'FRAME')
 tile.resize(201,96);tile.children[0].resize(201,96);round(tile,12);layout(tile,'VERTICAL',0)
 const labels=row(library,'Gradient labels',201,[await type(at(name,'TEXT'),'Title3'),await type(at(['120°','105°','145°','135°','90°'][i]),'Caption1')])
 tiles.push(row(library,name+' sample',201,[tile,labels],8,true))
}
row(library,'Paint styles',1056,tiles,12)
const section=row(board,'Storefront header',1104,[await type(at('Storefront'),'Heading4','03   Storefront'),await type(at('Default, hover & pressed states'),'Title4','Default, hover and pressed states')])
for(const name of ['Light','Dark']){
 const card=at(name),a=card.children.slice()
 round(card,24)
 const top=row(card,'Shop header',496,[await type(a[0],'Title1','Forma   /   Print shop'),await type(a[1],'Caption3')])
 const art=a[2];art.resize(496,192);round(art,12)
 const product=row(card,'Product details',496,[await type(a[3],'Heading5'),await type(a[4],'Title1')])
 await type(a[5],'Body3')
 const desc=row(card,'Print information',496,[product,a[5]],4,true)
 for(const b of a.slice(6,9)){await type(b.children[0],'Button2');layout(b,'HORIZONTAL',0,8,12);b.primaryAxisSizingMode='FIXED';b.primaryAxisAlignItems='CENTER';b.resize(160,44);round(b,12)}
 const buttons=row(card,'Button states',496,a.slice(6,9),8)
 const tags=[]
 for(let i=10;i<18;i+=2){round(a[i],9999);await type(a[i+1],'Caption1');tags.push(row(card,a[i].name+' status',112,[a[i],a[i+1]],8))}
 const status=row(card,'Feedback',496,tags)
 a[9].resize(496,1)
 for(const n of [top,art,desc,buttons,a[9],status])card.appendChild(n)
 layout(card,'VERTICAL',24,24)
}
const shops=row(board,'Light and Dark',1104,[at('Light'),at('Dark')],16)
const store=row(board,'Shop previews',1104,[section,shops],24,true)
for(const n of [at('Section index'),at('Rule'),at('Theme overview'),palette,library,store])board.appendChild(n)
round(board,24);layout(board,'VERTICAL',32,32,48)

for(const n of board.findAll(x=>x.type==='FRAME'&&x.layoutMode==='HORIZONTAL').reverse()){
 if(['Brand source','primary','primary-hover','primary-pressed'].includes(n.name)||/^(brand|gray|accent)-/.test(n.name))continue
 n.counterAxisSizingMode='AUTO'
}
board.setSharedPluginData('chroma.one.v1','layout','studio')



 mark(board,'showcase');figma.viewport.scrollAndZoomIntoView([board])
 }catch(e){board.remove();throw e}
}


function inspectSelection(options){
 const roots=figma.currentPage.selection
 if(!roots.length)throw Error('Select a frame, group or layer first.')
 const jobs=[],seen=new Set(),counts={},modes=new Set()
 let skipped=0,links=0
 const sum=c=>.213*c.r+.715*c.g+.072*c.b
 const vivid=c=>Math.max(c.r,c.g,c.b)-Math.min(c.r,c.g,c.b)>.095
 function solid(n){return Array.isArray(n.fills)&&n.fills.find(p=>p.visible!==false&&p.type==='SOLID'&&p.opacity!==0)}
 function role(n,c,d,stroke,bg,gradient){
  const name=n.name.toLowerCase(),y=sum(c),text=n.type==='TEXT'
  if(text&&bg)return 'on-'+bg
  if(text&&/muted|caption|secondary|placeholder|subtitle/.test(name))return 'muted'
  if(!text||vivid(c)){
   if(/success|positive|confirmed/.test(name))return 'success'
   if(/error|danger|destructive|invalid/.test(name))return 'error'
   if(/warning|caution/.test(name))return 'warning'
   if(/\binfo\b/.test(name))return 'info'
  }
  if(gradient||/ribbon|illustration|artwork/.test(name))return vivid(c)?'brand-'+(y>.7?300:y>.45?400:y>.28?500:700):'gray-'+(y>.85?50:y>.5?300:y>.25?600:900)
  if(stroke)return vivid(c)?'focus-ring':'border'
  if(text)return vivid(c)?'focus-ring':'text'
  if(/icon|glyph/.test(name)||n.type==='VECTOR')return vivid(c)?'focus-ring':'text'
  if(/accent|secondary button/.test(name))return 'accent'
  if(/pressed|active button/.test(name))return 'primary-pressed'
  if(/hover/.test(name))return 'primary-hover'
  if(/subtle|tint/.test(name))return 'primary-subtle'
  if(vivid(c)||/button|\bcta\b|primary/.test(name))return (!d&&y>.86)||(d&&y<.16)?'primary-subtle':'primary'
  if(/background|canvas/.test(name))return 'background'
  if(d?y<.32:y>.75)return 'surface'
  return d?y>.72?'text':'muted':y<.28?'text':'muted'
 }
 function visit(n,d,bg){
  if(seen.has(n.id))return
  seen.add(n.id)
  if(n.locked||!n.visible||n.isMask||n.type==='SLICE'||key(n)==='showcase'){skipped++;return}
  let childBg=bg
  for(const field of ['fills','strokes']){
   const list=n[field],stroke=field==='strokes',style=stroke?'strokeStyleId':'fillStyleId'
   if(!list||!Array.isArray(list)||!list.length){if(list===figma.mixed)skipped++;continue}
   if(n[style]===figma.mixed||(!options.replace&&n[style])){skipped++;continue}
   const keys=list.map(p=>{
    if(p.visible===false||p.opacity===0)return null
    if(p.type==='SOLID'){
     if(!options.replace&&p.boundVariables&&p.boundVariables.color)return null
     const k=role(n,p.color,d,stroke,bg,false)
     if(!stroke&&n.type!=='TEXT')childBg=null
     if(!stroke&&n.type!=='TEXT'&&p.opacity!==0&&['primary','primary-subtle','primary-hover','primary-pressed','accent','success','error','info','warning','text','muted'].includes(k))childBg=k
     return k
    }
    if(p.gradientStops){
     const stops=p.gradientStops.map(s=>s.color.a<.999||(!options.replace&&s.boundVariables&&s.boundVariables.color)?null:role(n,s.color,d,stroke,bg,true))
     return stops.some(Boolean)?stops:null
    }
    return null
   })
   if(!keys.some(Boolean)){skipped++;continue}
   for(const k of keys)for(const token of Array.isArray(k)?k:[k])if(token)counts[token]=(counts[token]||0)+1
   if(n[style])links++
   jobs.push({n,field,keys,d,style,old:n[style],list})
  }
  if('children' in n)for(const child of n.children)visit(child,d,childBg)
 }
 for(const root of roots){
  let d=options.mode==='dark',blocked=false
  for(let t=root;t&&t.type!=='PAGE';t=t.parent)if(t.locked||!t.visible||key(t)==='showcase')blocked=true
  if(blocked){skipped++;continue}
  if(options.mode==='auto'){
   for(let t=root;t&&t.type!=='PAGE';t=t.parent){
    if(/\bdark\b/i.test(t.name)){d=true;break}
    if(/\blight\b/i.test(t.name))break
    const p=solid(t)
    if(p&&'children' in t&&!vivid(p.color)){d=sum(p.color)<.45;break}
   }
  }
  modes.add(d?'Dark':'Light')
  visit(root,d,null)
 }
 if(!jobs.length)throw Error('No eligible paints. Select editable layers outside the showcase, or enable Replace linked colors.')
 const layers=new Set(jobs.map(j=>j.n.id)).size
 const summary=layers+(layers===1?' layer · ':' layers · ')+Array.from(modes).join(' + ')+' · '+skipped+' skipped items · '+links+' styles to detach'
 return {jobs,roots,summary,counts,signature:JSON.stringify([roots.map(n=>n.id),jobs.map(j=>[j.n.id,j.field,j.d,j.keys,j.old,j.list])])}
}
async function connect(plan,refs,group,dark,light){
 let changed=0,failed=0
 const modeRoots=new Map()
 for(const job of plan.jobs){
  const {n,field,keys,d,style,old,list}=job
  const target=k=>refs[(d&&!dark&&refs['Dark/'+k]?'Dark/':'')+k]
  try{
   const paints=list.map((p,i)=>{
    const k=keys[i]
    if(!k)return p
    if(typeof k==='string')return V.setBoundVariableForPaint(p,'color',target(k))
    return Object.assign({},p,{gradientStops:p.gradientStops.map((s,j)=>k[j]?Object.assign({},s,{boundVariables:{color:V.createVariableAlias(target(k[j]))}}):s)})
   })
   if(old)await n[field==='fills'?'setFillStyleIdAsync':'setStrokeStyleIdAsync']('')
   n[field]=paints
   if(dark)modeRoots.set(plan.roots.find(r=>{for(let t=n;t;t=t.parent)if(t.id===r.id)return true;return false}),d)
   changed++
  }catch(err){
   failed++
   if(old)try{await n[field==='fills'?'setFillStyleIdAsync':'setStrokeStyleIdAsync'](old)}catch(ignore){}
  }
 }
 if(dark)for(const [root,d] of modeRoots)try{root.setExplicitVariableModeForCollection(group,d?dark.modeId:light.modeId)}catch(e){failed++}
 return changed+(changed===1?' paint set connected · ':' paint sets connected · ')+failed+' failures. '+(failed?'Check restricted layers or undo.':'Live sync is on. Undo with Ctrl + Z.')
}


async function website(refs,group,nightMode,lightMode){
 const page=figma.currentPage
 let pair=page.children.filter(n=>key(n)==='sculptSite')
 if(pair.length<4){
 await Promise.all(['Regular','Medium','SemiBold'].map(style=>figma.loadFontAsync({family:'Geist',style})))
 const x=page.children.reduce((v,n)=>Math.max(v,n.x+n.width+160),0)
 for(const mobile of [false,true])for(const dark of [false,true]){
 const title='Website Starter / Forma / '+(mobile?'Mobile':'Desktop')+' / '+(dark?'Dark':'Light')
 if(pair.some(n=>n.name===title))continue
 const paper=dark?'#101114':'#f7f7fa',card=dark?'#202124':'#ffffff',ink=dark?'#fafafa':'#17171a',muted=dark?'#aaaab0':'#56565b',edge=dark?'#414146':'#dddddf',brand='#275ade'
 function target(k){return refs[dark&&!nightMode&&refs['Dark/'+k]?'Dark/'+k:k]}
 const roles={[paper]:'background',[card]:'surface',[ink]:'text',[muted]:'muted',[edge]:'border',[brand]:'primary','#95dafa':'brand-300','#4565d7':'brand-500','#142080':'brand-700'}
 function paint(h){return V.setBoundVariableForPaint({type:'SOLID',color:{r:0,g:0,b:0}},'color',target(roles[h]||h))}
 function frame(p,name,w,h,color,r=0,border=false){
 const n=figma.createFrame();p.appendChild(n);n.name=name;n.resize(w,h);n.fills=color?[paint(color)]:[];n.cornerRadius=r
 if(border)n.strokes=[paint(edge)]
 return n
 }
 function stack(n,gap=16,pad=0,horizontal=false){
 n.layoutMode=horizontal?'HORIZONTAL':'VERTICAL';n.primaryAxisSizingMode=horizontal?'FIXED':'AUTO';n.counterAxisSizingMode=horizontal?'AUTO':'FIXED'
 n.paddingLeft=n.paddingRight=n.paddingTop=n.paddingBottom=pad;n.itemSpacing=gap
 if(horizontal){n.counterAxisAlignItems='CENTER';n.primaryAxisAlignItems='SPACE_BETWEEN'}
 return n
 }
 function txt(p,s,size=16,c=ink,style='Regular',name=s){
 const t=figma.createText();p.appendChild(t);t.name=name;t.fontName={family:'Geist',style};t.fontSize=size;t.lineHeight={unit:'PIXELS',value:Math.round(size*(size>38?1.06:1.4))};t.characters=s;t.fills=[paint(name==='Label'?'on-primary':name==='Link'?'focus-ring':c)];return t
 }
 const row=(p,name,w)=>stack(frame(p,name,w,48),8,0,true)
 function btn(p,s,w,alt=false){
 const n=stack(frame(p,alt?'Subtle button':'Primary button',w,48,alt?'#dce6ff':brand,50),0,12,true);n.primaryAxisAlignItems='CENTER';txt(n,s,16,alt?ink:'#ffffff','SemiBold','Label');return n
 }

 function gradient(deg,keys,positions){
 return {type:'GRADIENT_LINEAR',gradientTransform:transform(deg),gradientStops:keys.map((k,i)=>({position:positions?positions[i]:i/(keys.length-1),color:rgba('#000000'),boundVariables:{color:V.createVariableAlias(target(k))}}))}
 }
 function logo(parent,size){
 const logoRow=row(parent,'Studio signature',size===24?179:142);logoRow.primaryAxisSizingMode='AUTO';logoRow.primaryAxisAlignItems='MIN';logoRow.itemSpacing=size===24?12:6
 const markShape=frame(logoRow,'Studio mark',size*1.18,size*1.18,null,30);markShape.clipsContent=true
 for(let i=0;i<4;i++){const stripe=frame(markShape,'Stripe',size*.24,size*2,brand);stripe.rotation=-25;stripe.x=size*(.05+i*.34);stripe.y=-size*.45}
 const label=txt(logoRow,'Forma Studio',size,ink,'SemiBold');label.letterSpacing={unit:'PERCENT',value:-4.5}
 }
 function art(p,w,h,idx){
 const a=frame(p,'Artwork',w,h,null,18);a.clipsContent=true
 a.fills=[gradient(145,['brand-300','brand-100','accent-200'],[0,.7,1])]
 if(!idx){a.topLeftRadius=a.topRightRadius=h*.5;a.bottomLeftRadius=a.bottomRightRadius=20}
 const fields=[['brand-100','brand-400','brand-700','brand-950'],['brand-100','brand-600'],['accent-800','accent-200'],['brand-200','brand-900']]
 for(let j=0;j<13;j++){
 const k=j-6,angle=[10*k+28,k*4,k*28,-22][idx]*Math.PI/180,cs=Math.cos(angle),sn=Math.sin(angle)
 const u=w*[.38,.38,.46*.78,.24][idx],v=h*(idx===2?.72*.78:.76)
 const cx=w/2+u*[k*.08,k*.1,cs*.28,k*.19][idx],cy=h/2+v*[0,0,sn*.28,.18*Math.sin(k*.45)][idx]
 const n=idx===0||idx===2?figma.createEllipse():figma.createRectangle()
 a.appendChild(n);n.name=['Fold','Sheet','Petal','Object'][idx]+' '+(j+1);n.resize(u,v)
 if(n.type==='RECTANGLE')n.cornerRadius=u*(idx===1?.04:.1)
 n.relativeTransform=[[cs,-sn,cx-(cs*u-sn*v)/2],[sn,cs,cy-(sn*u+cs*v)/2]]
 n.fills=[gradient([118,110,35,160][idx],fields[idx],idx?null:[0,.29,.59,.85])]
 n.strokes=[paint('brand-100')];n.strokeWeight=.55
 n.effects=[{type:'DROP_SHADOW',color:rgba('#000000',.17),offset:{x:-w*.01,y:h*.028},radius:h*.062,spread:0,visible:true,blendMode:'NORMAL'}]
 }
 }
 const root=stack(frame(page,title,mobile?390:1200,100,paper),64,64)
 root.x=x+(mobile?2656:0)+(dark?(mobile?560:1328):0);root.y=0;pair.push(root)
 if(nightMode)root.setExplicitVariableModeForCollection(group,dark?nightMode.modeId:lightMode.modeId)
 root.paddingTop=16
 if(mobile){root.paddingLeft=root.paddingRight=20;root.paddingBottom=40;root.itemSpacing=40}

 const bar=stack(frame(root,'Theme preview',mobile?350:1072,1,card,12,true),8,8,!mobile)
 bar.primaryAxisAlignItems=mobile?'MIN':'CENTER'
 const swatch=row(bar,'Brand color',mobile?334:204);txt(swatch,'Brand',14,ink,'SemiBold');frame(swatch,'Brand swatch',44,36,'brand',8,true)
 const hex=txt(swatch,figma.root.getSharedPluginData('chroma.one.v1',tag).toUpperCase(),14,muted,'Medium','Brand hex');mark(hex,'brandReadout')
 const actions=row(bar,'Theme actions',mobile?334:266)
 const toggle=stack(frame(actions,'Switch theme',mobile?163:127,44,card,10,true),0,12,true);toggle.primaryAxisAlignItems='CENTER'
 txt(toggle,dark?'Light mode':'Dark mode',14,ink,'Medium')
 const link=stack(frame(actions,'Open website',mobile?163:127,44,card,10,true),0,12,true);link.primaryAxisAlignItems='CENTER'
 txt(link,'Live site  ↗',14,ink,'Medium')
 const nav=row(root,'Navigation',1072);logo(nav,mobile?18:24)
 txt(nav,'Work          Services          Contact',16,muted,'Medium','Muted navigation');btn(nav,'Start a project  ↗',mobile?176:188)
 const hero=row(root,'Hero',1072),lead=stack(frame(hero,'Introduction',520,1),24)

 const eyebrow=txt(lead,'━━   INDEPENDENT DESIGN STUDIO',12,brand,'SemiBold','Link');eyebrow.letterSpacing={unit:'PERCENT',value:12}
 const heading=stack(frame(lead,'Headline',mobile?350:520,1),0)
 for(const line of ['From first idea','to finished site.']){
 const t=txt(heading,line,mobile?42:72,line==='From first idea'?ink:brand,'Medium',line==='From first idea'?'Title':'Link')
 t.letterSpacing={unit:'PERCENT',value:-5.5};t.lineHeight={unit:'PERCENT',value:102}
 }
 const desc=txt(lead,'Forma Studio designs brand identities and builds websites for product launches and rebrands.',mobile?16:18,muted,'Regular','Muted description')
 desc.resize(mobile?350:420,24);desc.textAutoResize='HEIGHT';desc.lineHeight={unit:'PERCENT',value:160}
 btn(lead,'Explore our work  ↓',210);art(hero,mobile?350:496,mobile?242:416,0)
 const work=stack(frame(root,'Portfolio',1072,1),24),head=row(work,'Section heading',1072)
 txt(head,'Selected work',36,ink,'Medium')
 const tabs=row(head,'Category tabs',324);btn(tabs,'All work',104);txt(tabs,'Branding',16,muted,'Medium','Muted tab');txt(tabs,'Websites',16,muted,'Medium','Muted tab')
 const cards=row(work,'Project grid',1072)
 for(let i=0;i<3;i++){
 const c=stack(frame(cards,'Project card',mobile?350:344,1,card,24,true),9,10)
 art(c,mobile?330:324,200,i+1);txt(c,['Field Notes','Common Ground','Index Objects'][i],24,ink,'Medium')
 txt(c,['Editorial website','Brand identity','Online store'][i],16,muted,'Regular','Muted category')
 }
 const svc=stack(frame(root,'Services',1072,1),16)
 txt(svc,'How we work',36,ink,'Medium')
 for(let i=0;i<3;i++){
 const line=stack(frame(svc,'Service row',1072,1,card,16,true),16,24,true)
 txt(line,'0'+(i+1),16,brand,'SemiBold','Link')
 txt(line,['Define the brief','Design the system','Build and launch'][i],20,ink,'Medium')
 txt(line,['Audience, goals and a clear scope','Type, color and reusable components','Responsive pages and a handover guide'][i],16,muted,'Regular','Muted detail')
 }
 const contact=stack(frame(root,'Contact',1072,1,card,24,true),24,40,true)
 const copy=stack(frame(contact,'Contact copy',440,1),8)
 contact.fills=[gradient(112,['surface','primary-subtle'])]
 txt(copy,'Plan your project',32,ink,'Medium')
 const prompt=txt(copy,'Use three questions to define your audience, goals and launch plans.',16,muted,'Regular','Muted prompt')
 prompt.resize(395,24);prompt.textAutoResize='HEIGHT'
 const form=row(contact,'Project brief',mobile?302:400);form.primaryAxisAlignItems='MAX'
 btn(form,'Preview the brief',mobile?302:184)
 const foot=row(root,'Footer',1072)
 logo(foot,mobile?18:24);txt(foot,'Work         Services         Contact',16,muted,'Regular','Muted links');txt(foot,'Back to top',16,brand,'Medium','Link')

 /* responsive layout */
 if(mobile){
  function column(n,w=350,gap=16){n.layoutMode='VERTICAL';n.primaryAxisSizingMode='AUTO';n.counterAxisSizingMode='FIXED';n.resize(w,n.height);n.primaryAxisSizingMode='AUTO';n.itemSpacing=gap;n.primaryAxisAlignItems='MIN';n.counterAxisAlignItems='MIN'}
  function type(t,size,w){t.fontSize=size;t.lineHeight={unit:'PIXELS',value:Math.round(size*(size>36?1.06:1.4))};if(w){t.resize(w,t.height);t.textAutoResize='HEIGHT'}}
  nav.resize(350,48);nav.counterAxisSizingMode='AUTO'
  column(hero,350,32);column(lead,350,18)
  column(work,350,24);column(head);type(head.children[0],28);column(cards,350,20)
  for(const c of cards.children)c.resize(350,c.height)
  column(svc);type(svc.children[0],28)
  for(const line of svc.children.slice(1)){line.resize(350,56);line.counterAxisSizingMode='AUTO';line.paddingLeft=line.paddingRight=line.paddingTop=line.paddingBottom=16;type(line.children[1],18)}
  column(contact,350,24);contact.paddingLeft=contact.paddingRight=contact.paddingTop=contact.paddingBottom=24
  column(copy,302,8);type(copy.children[0],27,302);type(copy.children[1],16,302)
  column(foot)
 }
 mark(root,'sculptSite')
 }
 }
 return pair
}
function auditSite(refs,p,dark){
 if(!figma.currentPage||!figma.currentPage.children)return ''
 const report=[]
 for(const root of figma.currentPage.children.filter(x=>['sculptSite','responsiveSite','interactiveSite','site'].includes(key(x))&&x.type==='FRAME'&&x.visible)){
 const d=root.name.endsWith('Dark'),t=d?p.dark:p.light
 let total=0,bound=0,bad=0,stops=0,low=0,clip=0;const overflowNames=[]
 const lookup=new Map(Object.keys(refs).map(k=>[refs[k].id,k]))
 function measure(c){const a=[c.r,c.g,c.b].map(v=>v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4));return .2126*a[0]+.7152*a[1]+.0722*a[2]+.05}
 for(const n of [root].concat(root.findAll())){
 for(const k of ['fills','strokes']){
 if(!Array.isArray(n[k]))continue
 for(const paint of n[k]){
 for(const s of paint.gradientStops||[paint]){
 if(!s.color)continue
 total++;if(paint.gradientStops)stops++
 const id=s.boundVariables&&s.boundVariables.color&&s.boundVariables.color.id
 if(!lookup.has(id))continue
 bound++
 const role=lookup.get(id).replace(/^Dark\//,'')
 const hex=p.base[role]||t[role]
 if(!hex){bad++;continue}
 const expected=rgba(hex)
 if(['r','g','b'].some(ch=>Math.abs(s.color[ch]-expected[ch])>.005))bad++
 }
 }
 }
 if(n.type==='TEXT'&&Array.isArray(n.fills)&&n.fills[0]&&n.fills[0].color){
 let parent=n.parent
 if(parent.parent&&parent.parent.name==='Category tabs'){
  const indicator=parent.parent.children.find(c=>c.name==='Sliding indicator'&&c.visible)
  if(indicator&&parent.x+n.x>=indicator.x-.5&&parent.x+n.x+n.width<=indicator.x+indicator.width+.5)parent=indicator
 }
 while(parent&&parent.type!=='PAGE'&&!parent.fills.length)parent=parent.parent
 if(parent&&parent.fills&&Array.isArray(parent.fills)&&parent.fills[0]&&parent.fills[0].color){
 const a=measure(n.fills[0].color),b=measure(parent.fills[0].color)
 if(Math.max(a/b,b/a)<4.5)low++
 }
 if(n.x<-.5||n.x+n.width>n.parent.width+.5){clip++;overflowNames.push(n.name)}
 }
 }
 report.push((key(root)==='sculptSite'?(root.width===390?'Mobile ':'Desktop '):'')+(d?'Dark':'Light')+' '+bound+'/'+total+' linked, '+stops+' stops, '+bad+' mismatches, '+low+' low contrast, '+clip+' overflows '+overflowNames.join(', '))
 }
 return report.join(' | ')
}


async function prototypeSites(pair,refs,group,dark,light){
 const page=figma.currentPage
 const font=style=>({family:'Geist',style})
 await Promise.all(['Regular','Medium','SemiBold'].map(s=>figma.loadFontAsync(font(s))))
 let count=0
 // AS Design UI motion: the same curve as the web (--ease: cubic-bezier(.22,1,.36,1)).
 const EASE={type:'CUSTOM_CUBIC_BEZIER',easingFunctionCubicBezier:{x1:.22,y1:1,x2:.36,y2:1}}
 async function wire(source,target,type='ON_CLICK',kind='CHANGE_TO',duration=.28,opts={}){
   const delay=opts.delay||2.4
   const trigger=type==='AFTER_DELAY'?{type,delay}:{type}
   const transitionType=opts.transition||(kind==='SCROLL_TO'?'SCROLL_ANIMATE':kind==='NAVIGATE'?'DISSOLVE':'SMART_ANIMATE')
   async function add(easing){
    const transition={type:transitionType,duration,easing}
    if(typeof source.createInteractionAsync==='function'){
     await source.createInteractionAsync({trigger,actions:[{type:kind,destinationId:target.id,transition}]})
    }else{
     const action={type:'NODE',destinationId:target.id,navigation:kind,transition,preserveScrollPosition:kind==='NAVIGATE'}
     const list=source.reactions.slice();list.push({trigger:type==='AFTER_DELAY'?{type:'AFTER_TIMEOUT',timeout:delay}:trigger,actions:[action]})
     await source.setReactionsAsync(list)
    }
   }
   // Older Figma builds may refuse a custom curve: fall back to the built-in ease-out.
   try{await add(EASE)}catch(e){await add({type:'EASE_OUT'})}
   count++
 }
 const baseY=Math.max(...page.children.map(n=>n.y+n.height))+320
 for(const root of pair){
  if(root.getSharedPluginData('chroma.one.v1','prototype')==='1')continue
  const mobile=root.width===390,night=root.name.endsWith('Dark'),mode=(mobile?'Mobile / ':'Desktop / ')+(night?'Dark':'Light')
  const created=[]
  const find=(n,name)=>{let x=n.findOne(k=>k.name===name);if(!x)throw Error('Missing '+name+' in '+mode);return x}
  const color=k=>V.setBoundVariableForPaint({type:'SOLID',color:{r:0,g:0,b:0}},'color',refs[night&&!dark&&refs['Dark/'+k]?'Dark/'+k:k])
  function text(p,s,k='text',size=16){
   let t=figma.createText();p.appendChild(t);t.fontName=font('Medium');t.fontSize=size;t.characters=s;t.name=s;t.fills=[color(k)];return t
  }
  let y=baseY
  function variant(node,value){
   const clone=node.clone();page.appendChild(clone);created.push(clone)
   const c=figma.createComponentFromNode(clone);created.push(c);c.name='State='+value;return c
  }
  function combine(parts,name){
   const set=figma.combineAsVariants(parts,page);created.push(set);set.name='AS Design UI / Forma / '+mode+' / '+name
   set.x=root.x;set.y=y
   if(dark)set.setExplicitVariableModeForCollection(group,night?dark.modeId:light.modeId)
   let offset=32
   for(const part of parts){part.x=32;part.y=offset;offset+=part.height+32}
   set.resize(Math.max(...parts.map(c=>c.width))+64,offset);y+=set.height+96
  }
  function swap(node,component){
   const parent=node.parent,idx=parent.children.indexOf(node),inst=component.createInstance()
   parent.insertChild(idx,inst);inst.name=node.name;node.remove();return inst
  }
  async function hover(node,card=false){
   const a=variant(node,'Rest'),b=variant(node,'Hover')
   if(card){
    b.strokes=[color('focus-ring')];b.strokeWeight=2
    const art=find(b,'Artwork')
    art.children.forEach((r,i)=>{r.rotation+=3+i*.45;r.y-=5+i*1.1})
   }else{
    b.fills=[color('primary-hover')]
    b.children[0].fills=[color('on-primary-hover')]
    for(const [i,c] of [a,b].entries()){
     const fill=figma.createRectangle();c.insertChild(0,fill);fill.name='Rising fill';fill.layoutPositioning='ABSOLUTE';fill.resize(c.width,c.height);fill.x=0;fill.y=i?0:c.height;fill.fills=[color('primary-hover')];c.clipsContent=true
    }
   }
   combine([a,b],card?node.children[1].characters:node.children[0].characters)
   await wire(a,b,'ON_HOVER','CHANGE_TO',.22)
   return swap(node,a)
  }
  const stage=root.clone();created.push(stage);stage.x=root.x;stage.y=baseY-16;mark(stage,'staging')
  try{
   const nav=find(stage,'Navigation'),hero=find(stage,'Hero'),portfolio=find(stage,'Portfolio'),services=find(stage,'Services'),contact=find(stage,'Contact'),footer=find(stage,'Footer')
   await wire(find(stage,'Switch theme'),pair.find(n=>n.width===root.width&&n.id!==root.id),'ON_CLICK','NAVIGATE',.45,{transition:'SMART_ANIMATE'})
   await find(stage,'Open website').setReactionsAsync([{trigger:{type:'ON_CLICK'},actions:[{type:'URL',url:'https://aboodiqtr.github.io/AS-Design-UI-Preview/'}]}]);count++
   const introStart=created.length
   try{
    const heroArt=find(hero,'Artwork'),gathered=variant(heroArt,'Gathered'),fanned=variant(heroArt,'Fanned')
    gathered.children.forEach((n,j)=>{const k=j-6;n.rotation=0;n.x=(gathered.width-n.width)/2+k*2;n.y=(gathered.height-n.height)/2+k*1.5;n.opacity=j<6?.35+j*.1:1})
    combine([gathered,fanned],'Hero intro')
    await wire(gathered,fanned,'AFTER_DELAY','CHANGE_TO',1.1,{delay:.15})
    swap(heroArt,gathered)
   }catch(e){
    // The intro is optional: remove what it made and keep building the prototype.
    for(const n of created.splice(introStart).reverse())try{if(!n.removed)n.remove()}catch(ignore){}
   }
   const topCTA=await hover(find(nav,'Primary button'))
   const workCTA=await hover(find(hero,'Primary button'))
   await wire(topCTA,contact,'ON_CLICK','SCROLL_TO',.45)
   async function links(container,items){
    const n=container.children[1]
    const wrap=figma.createFrame();container.insertChild(1,wrap);wrap.name='Section links';wrap.fills=[];wrap.layoutMode='HORIZONTAL';wrap.primaryAxisSizingMode='AUTO';wrap.counterAxisSizingMode='AUTO';wrap.itemSpacing=32;n.remove();if(mobile&&container===nav){stage.insertChild(2,wrap);wrap.primaryAxisSizingMode='FIXED';wrap.resize(350,24);wrap.primaryAxisAlignItems='SPACE_BETWEEN'}
    for(const [s,dest] of items){const t=text(wrap,s,'muted');if(dest!==portfolio)await wire(t,dest,'ON_CLICK','SCROLL_TO',.4)}
   }
   await links(nav,[['Work',portfolio],['Services',services],['Contact',contact]])
   await links(footer,[['Work',portfolio],['Services',services],['Contact',contact]])
   await wire(footer.children[2],nav,'ON_CLICK','SCROLL_TO',.45)
   const grid=find(portfolio,'Project grid')
   for(const c of grid.children.slice())await hover(c,true)
   const labels=['All work','Branding','Websites']
   const variants=labels.map((name,i)=>{
    const v=variant(portfolio,name),tabs=find(v,'Category tabs')
    for(const child of tabs.children.slice())child.remove()
    tabs.layoutMode='NONE';tabs.resize(mobile?350:324,48);tabs.cornerRadius=30;tabs.fills=[color('surface')];tabs.strokes=[color('border')];const tw=(tabs.width-8)/3
    const pill=figma.createRectangle();tabs.appendChild(pill);pill.name='Sliding indicator';pill.resize(tw,44);pill.cornerRadius=22;pill.x=4+tw*i;pill.y=2;pill.fills=[color('primary')]
    labels.forEach((s,j)=>{
     const hit=figma.createFrame();tabs.appendChild(hit);hit.name=s;hit.fills=[];hit.resize(tw,48);hit.x=4+j*tw;hit.y=0
     const t=text(hit,s,i===j?'on-primary':'muted');t.x=(tw-t.width)/2;t.y=(48-t.height)/2
    })
    const g=find(v,'Project grid');g.layoutMode='NONE';let pos=0;const stride=g.children[0].height+20
    g.children.forEach((c,j)=>{c.name='Project '+j;const show=i===0||(i===1?j===1:j!==1);c.visible=show;if(show){if(mobile){c.x=0;c.y=pos++*stride}else c.x=pos++*364}})
    if(mobile)g.resize(350,pos*stride-20)
    return v
   })
   combine(variants,'Work filters')
   for(const [i,v] of variants.entries())for(const [j,s] of labels.entries())if(i!==j)await wire(find(v,'Category tabs').children[j+1],variants[j])
   const work=swap(portfolio,variants[0])
   const notes=['Identify the audience, agree on goals and choose the pages the first release needs.','Set the type scale, test the palette and build reusable components for both themes.','Check keyboard access and mobile layouts, then document how to edit each section.']
   for(const [i,n] of services.children.slice(1).entries()){
    const a=variant(n,'Closed'),b=variant(n,'Open')
    const detail=b.children[2];detail.characters=notes[i];detail.fontSize=14
    a.children[2].remove();if(!mobile){detail.resize(520,24);detail.textAutoResize='HEIGHT'}
    if(mobile){
     b.layoutMode='VERTICAL';b.primaryAxisSizingMode='AUTO';b.counterAxisSizingMode='FIXED';b.resize(350,100);b.primaryAxisSizingMode='AUTO';b.counterAxisAlignItems='MIN';b.primaryAxisAlignItems='MIN'
     detail.resize(318,22);detail.textAutoResize='HEIGHT'
    }
    text(a,'+','focus-ring',20);text(b,'−','focus-ring',20)
    combine([a,b],'Service '+(i+1));await wire(a,b);await wire(b,a);swap(n,a)
   }
   const form=find(contact,'Project brief'),a=variant(form,'Ready'),b=variant(form,'Confirmation')
   for(const n of b.children.slice())n.remove()
   b.layoutMode='VERTICAL';b.primaryAxisSizingMode='AUTO';b.counterAxisSizingMode='FIXED';b.resize(mobile?302:400,100);b.primaryAxisSizingMode='AUTO';b.counterAxisAlignItems='MIN';b.fills=[color('primary-subtle')];b.paddingLeft=16;b.paddingRight=16;b.paddingTop=12;b.paddingBottom=12;b.cornerRadius=12
   text(b,'Project brief','on-primary-subtle',20)
   const brief=text(b,'Who should visit the site? What should they be able to do? Which pages, content and integrations do you need on launch day?','on-primary-subtle',15);brief.resize(mobile?270:368,24);brief.textAutoResize='HEIGHT';text(b,'Close','on-primary-subtle',14)
   combine([a,b],'Brief feedback')
   await wire(a.children[0],b);await wire(b,a);
   swap(form,a)

   // Replace targets only after creating the final portfolio instance.
   const redirect=n=>wire(n,work,'ON_CLICK','SCROLL_TO',.4)
   await redirect(workCTA);await redirect((mobile?stage.children[2]:nav.children[1]).children[0]);await redirect(footer.children[1].children[0])
   const old=root.children.slice()
   for(const child of stage.children.slice())root.appendChild(child)
   for(const child of old)child.remove()
   root.primaryAxisSizingMode='FIXED';root.resize(mobile?390:1200,mobile?844:900);root.clipsContent=true;root.overflowDirection='VERTICAL'
   stage.remove()
   root.setSharedPluginData('chroma.one.v1','prototype','1')
  }catch(e){
   for(const n of created.reverse())try{if(!n.removed)n.remove()}catch(ignore){}
   throw e
  }
 }
 return count
}
