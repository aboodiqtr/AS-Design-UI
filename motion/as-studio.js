// AS Design UI · Motion Studio
// An editor that turns an image into motion graphics:
//  · Graphic: a logo, icon or illustration is split into its shapes (background flood fill, colour groups,
//    connected shapes, anti-aliased edges grown back onto the shape they belong to and un-mixed from the old
//    background so no halo stays).
//  · Photo: click the things in a real photo; Google MediaPipe's interactive segmenter cuts each one out with a
//    feathered edge, and the hole it leaves in the background is filled.
// Shapes become layers on a timeline. They move on damped springs (real mass and bounce, squash from velocity),
// with nine animation presets, a feel (soft, smooth, bouncy, snappy), idle life after they land, and a scene
// layer (camera, depth parallax, motion blur, shadows, light sweep, film grain, vignette).
// Layers can be selected, merged, hidden or deleted when the automatic split is not what you want.
// Everything runs in the browser and exports as a video: the image never leaves the device.
// Direction follows the motion principles in iart-ai/motion-skills (MIT): one personality per piece, a hero
// that leads, size-scaled timing, arcs, squash and follow-through, a capped stagger, enter → hold → exit.
(()=>{
const root=document.getElementById('studio');if(!root)return
const $s=s=>root.querySelector(s),$$=s=>[...root.querySelectorAll(s)]
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
const stage=$s('.st-view canvas'),ctx=stage.getContext('2d')
const W=1280,H=720;stage.width=W;stage.height=H
const MP='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35'
const MODEL='https://storage.googleapis.com/mediapipe-models/interactive_segmenter/magic_touch/float32/1/magic_touch.tflite'
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),smooth=(a,b,v)=>{const x=clamp((v-a)/(b-a));return x*x*(3-2*x)}

// ---- settings ----
const S={preset:'pop',feel:'bouncy',speed:1,spread:.55,ending:'exit',idle:true,bg:'studio',detail:6,
 camera:true,depth:true,blur:true,shadow:true,light:false,grain:true,vignette:true,loop:false}
// a feel is a motion personality: one spring for the whole piece
const FEEL={soft:{f:.9,z:.95},smooth:{f:1.25,z:.82},bouncy:{f:1.55,z:.4},snappy:{f:2.6,z:.68}}
const PRESETS={pop:'Spring pop',assemble:'Assemble',gravity:'Gravity',flip:'3D flip',wipe:'Wipe',pixel:'Pixel build',glitch:'Glitch',orbit:'Orbit',focus:'Focus pull'}

// ---- state ----
let els=[],mode='flat',src=null,srcName='',work=null,bgLayer=null,bgBlur=null,fitBox=null,photoMask=null
let playing=false,t0=0,cur=0,sel=new Set(),seed=1,bgPicked=false
const rand=()=>{seed=(seed*16807)%2147483647;return seed/2147483647}
const hash=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)}
const status=t=>{$s('.st-status').textContent=t}
const css=v=>getComputedStyle(root).getPropertyValue(v).trim()
function fit(w,h,scale){const f=Math.min(W*scale/w,H*scale/h);return {f,ox:(W-w*f)/2,oy:(H-h*f)/2,w:w*f,h:h*f}}
function cover(w,h){const f=Math.max(W/w,H/h);return {f,ox:(W-w*f)/2,oy:(H-h*f)/2,w:w*f,h:h*f}}
function mkEl(sp,x,y,w,h,area){return {sp,x,y,w,h,area,id:Math.random().toString(36).slice(2,8),r:rand(),r2:rand(),r3:rand(),hidden:false,swatch:swatchOf(sp)}}
function swatchOf(sp){const c=document.createElement('canvas');c.width=c.height=16;const x=c.getContext('2d');x.drawImage(sp,0,0,16,16);const d=x.getImageData(0,0,16,16).data;let r=0,g=0,b=0,n=0
 for(let i=0;i<d.length;i+=4)if(d[i+3]>160){r+=d[i];g+=d[i+1];b+=d[i+2];n++}
 if(!n)return '#888';r/=n;g/=n;b/=n;const lum=(.2126*r+.7152*g+.0722*b)/255,k=lum<.3?.3-lum:0 // lift very dark colours so their bar shows on the dark timeline
 return `rgb(${r+(255-r)*k|0},${g+(255-g)*k|0},${b+(255-b)*k|0})`}
function lumOf(sp){const c=document.createElement('canvas');c.width=c.height=16;const x=c.getContext('2d');x.drawImage(sp,0,0,16,16);const d=x.getImageData(0,0,16,16).data;let l=0,n=0;for(let i=0;i<d.length;i+=4)if(d[i+3]>160){l+=(.2126*d[i]+.7152*d[i+1]+.0722*d[i+2])/255;n++}return n?l/n:.5}

// ================= GRAPHICS: split into shapes =================
function analyseFlat(source){
 const max=760,sc=Math.min(1,max/Math.max(source.width,source.height))
 const w=Math.max(1,Math.round(source.width*sc)),h=Math.max(1,Math.round(source.height*sc)),N=w*h
 const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(source,0,0,w,h)
 const data=x.getImageData(0,0,w,h).data,N4=[[1,0],[-1,0],[0,1],[0,-1]]
 const dist=(p,r,g,b)=>Math.hypot(data[p*4]-r,data[p*4+1]-g,data[p*4+2]-b)
 // background: transparent pixels, or the colour flooded in from the border (holes of the same colour inside stay)
 const bgA=new Float32Array(N) // 1 = background, between 0 and 1 = anti-aliased edge
 let transparent=false,un=null;for(let i=0;i<N;i+=3)if(data[i*4+3]<250){transparent=true;break}
 if(transparent){for(let i=0;i<N;i++)bgA[i]=1-data[i*4+3]/255}
 else{const cnt=new Map(),k=p=>(data[p*4]>>3)<<10|(data[p*4+1]>>3)<<5|(data[p*4+2]>>3),edge=[]
  for(let i=0;i<w;i++)edge.push(i,(h-1)*w+i);for(let j=0;j<h;j++)edge.push(j*w,j*w+w-1)
  for(const p of edge)cnt.set(k(p),(cnt.get(k(p))||0)+1)
  const best=[...cnt.entries()].sort((a,b)=>b[1]-a[1])[0][0];un=[((best>>10)&31)*8+4,((best>>5)&31)*8+4,(best&31)*8+4]
  const seen=new Uint8Array(N),st=[];for(const p of edge)if(dist(p,...un)<40&&!seen[p]){seen[p]=1;st.push(p)}
  while(st.length){const q=st.pop();bgA[q]=1;const qx=q%w,qy=(q/w)|0
   for(const [dx,dy] of N4){const nx=qx+dx,ny=qy+dy;if(nx<0||ny<0||nx>=w||ny>=h)continue;const n=ny*w+nx;if(!seen[n]&&dist(n,...un)<40){seen[n]=1;st.push(n)}}}
  // soft edge: pixels next to the flooded background get partial alpha by how far their colour is from it
  const edgeA=new Float32Array(N)
  for(let q=0;q<N;q++){if(bgA[q])continue;const qx=q%w,qy=(q/w)|0
   for(const [dx,dy] of N4){const nx=qx+dx,ny=qy+dy;if(nx>=0&&ny>=0&&nx<w&&ny<h&&bgA[ny*w+nx]===1){edgeA[q]=1-clamp((dist(q,...un)-16)/110);break}}}
  for(let q=0;q<N;q++)if(edgeA[q])bgA[q]=edgeA[q]}
 const isFg=i=>bgA[i]<.5,fg=[];for(let i=0;i<N;i++)if(isFg(i))fg.push(i)
 if(!fg.length)return []
 // colour groups: k-means, then near-identical groups are merged
 let K=Math.min(S.detail,fg.length),cent=[];for(let k=0;k<K;k++){const p=fg[Math.floor((k+.5)/K*fg.length)];cent.push([data[p*4],data[p*4+1],data[p*4+2]])}
 const near=p=>{let b=0,bd=1e9;for(let k=0;k<cent.length;k++){const d=(data[p*4]-cent[k][0])**2+(data[p*4+1]-cent[k][1])**2+(data[p*4+2]-cent[k][2])**2;if(d<bd){bd=d;b=k}}return b}
 const step=Math.max(1,Math.floor(fg.length/60000))
 for(let it=0;it<10;it++){const sum=cent.map(()=>[0,0,0,0]);for(let s=0;s<fg.length;s+=step){const p=fg[s],t=sum[near(p)];t[0]+=data[p*4];t[1]+=data[p*4+1];t[2]+=data[p*4+2];t[3]++}
  cent=cent.map((c,k)=>sum[k][3]?[sum[k][0]/sum[k][3],sum[k][1]/sum[k][3],sum[k][2]/sum[k][3]]:c)}
 cent=cent.filter((c,i)=>!cent.slice(0,i).some(d=>Math.hypot(c[0]-d[0],c[1]-d[1],c[2]-d[2])<26))
 const lab=new Int16Array(N).fill(-1);for(const p of fg)lab[p]=near(p)
 // connected shapes per colour group
 const comp=new Int32Array(N).fill(-1),parts=[],st=[]
 for(const p of fg){if(comp[p]>=0)continue;const id=parts.length,pix=[];comp[p]=id;st.push(p)
  while(st.length){const q=st.pop();pix.push(q);const qx=q%w,qy=(q/w)|0
   for(const [dx,dy] of N4){const nx=qx+dx,ny=qy+dy;if(nx<0||ny<0||nx>=w||ny>=h)continue;const n=ny*w+nx;if(comp[n]<0&&lab[n]===lab[q]&&isFg(n)){comp[n]=id;st.push(n)}}}
  let x0=w,y0=h,x1=0,y1=0,sx=0,sy=0;for(const q of pix){const qx=q%w,qy=(q/w)|0;sx+=qx;sy+=qy;if(qx<x0)x0=qx;if(qy<y0)y0=qy;if(qx>x1)x1=qx;if(qy>y1)y1=qy}
  parts.push({id,pix,cx:sx/pix.length,cy:sy/pix.length,thin:Math.min(x1-x0+1,y1-y0+1)<4||pix.length/((x1-x0+1)*(y1-y0+1))<.07})}
 const minArea=Math.max(14,fg.length*.0025)
 let keep=parts.filter(p=>p.pix.length>=minArea&&!p.thin).sort((a,b)=>b.pix.length-a.pix.length)
 if(!keep.length)keep=[parts.slice().sort((a,b)=>b.pix.length-a.pix.length)[0]]
 // too many: the smallest join their nearest bigger neighbour
 while(keep.length>48){const s=keep.pop(),host=keep.reduce((a,b)=>Math.hypot(b.cx-s.cx,b.cy-s.cy)<Math.hypot(a.cx-s.cx,a.cy-s.cy)?b:a);host.pix.push(...s.pix)}
 // grow kept shapes into every leftover pixel (edges, slivers, specks): each joins the shape it touches
 const owner=new Int32Array(N).fill(-1),queue=[];keep.forEach((p,i)=>{for(const q of p.pix){owner[q]=i;queue.push(q)}})
 for(let qi=0;qi<queue.length;qi++){const q=queue[qi],qx=q%w,qy=(q/w)|0
  for(const [dx,dy] of N4){const nx=qx+dx,ny=qy+dy;if(nx<0||ny<0||nx>=w||ny>=h)continue;const n=ny*w+nx;if(owner[n]<0&&bgA[n]<.98){owner[n]=owner[q];queue.push(n)}}}
 // islands no shape touches join the nearest shape
 for(const p of parts)if(owner[p.pix[0]]<0){let bi=0,bd=1e9;keep.forEach((k,i)=>{const d=Math.hypot(k.cx-p.cx,k.cy-p.cy);if(d<bd){bd=d;bi=i}});for(const q of p.pix)owner[q]=bi}
 const box=fit(w,h,.74);fitBox=box
 const bounds=keep.map(()=>[w,h,-1,-1,0]);for(let q=0;q<N;q++){const o=owner[q];if(o<0)continue;const b=bounds[o],qx=q%w,qy=(q/w)|0;if(qx<b[0])b[0]=qx;if(qy<b[1])b[1]=qy;if(qx>b[2])b[2]=qx;if(qy>b[3])b[3]=qy;b[4]+=1-bgA[q]}
 const imgs=bounds.filter(b=>b[2]>=0).map(b=>{const sw=b[2]-b[0]+1,sh=b[3]-b[1]+1,cv=document.createElement('canvas');cv.width=sw;cv.height=sh;return {cv,id:new ImageData(sw,sh),b}})
 const byOwner=new Map();bounds.forEach((b,i)=>{const m=imgs.find(x=>x.b===b);if(m)byOwner.set(i,m)})
 for(let q=0;q<N;q++){const m=byOwner.get(owner[q]);if(!m)continue;const {id,b}=m,qx=q%w,qy=(q/w)|0,t=((qy-b[1])*(b[2]-b[0]+1)+(qx-b[0]))*4
  const a=transparent?data[q*4+3]/255:1-bgA[q];let r=data[q*4],g=data[q*4+1],bl=data[q*4+2]
  // un-mix an anti-aliased edge pixel from the old background colour, so no halo stays
  if(un&&a<1&&a>.02){r=clamp((r-un[0]*(1-a))/a,0,255);g=clamp((g-un[1]*(1-a))/a,0,255);bl=clamp((bl-un[2]*(1-a))/a,0,255)}
  id.data[t]=r;id.data[t+1]=g;id.data[t+2]=bl;id.data[t+3]=Math.round(a*255)}
 return imgs.map(({cv,id,b})=>{cv.getContext('2d').putImageData(id,0,0);const sw=cv.width,sh=cv.height
  return mkEl(cv,box.ox+(b[0]+sw/2)*box.f,box.oy+(b[1]+sh/2)*box.f,sw*box.f,sh*box.f,b[4])})
}

// ================= PHOTOS: AI cut-outs =================
let segmenter=null,segLoading=null
function getSegmenter(){
 if(segmenter)return Promise.resolve(segmenter)
 if(!segLoading)segLoading=(async()=>{status('Loading the AI model (about 6 MB, once)…')
  const {FilesetResolver,InteractiveSegmenter}=await import(MP+'/vision_bundle.mjs')
  const files=await FilesetResolver.forVisionTasks(MP+'/wasm')
  segmenter=await InteractiveSegmenter.createFromOptions(files,{baseOptions:{modelAssetPath:MODEL},outputCategoryMask:false,outputConfidenceMasks:true})
  return segmenter})()
 return segLoading}
function startPhoto(source,name){
 mode='photo';els=[];sel.clear();src=source;srcName=name||'';stop()
 const max=1400,sc=Math.min(1,max/Math.max(source.width,source.height))
 work=document.createElement('canvas');work.width=Math.round(source.width*sc);work.height=Math.round(source.height*sc);work.getContext('2d').drawImage(source,0,0,work.width,work.height)
 photoMask=new Float32Array(work.width*work.height);fitBox=cover(work.width,work.height)
 if(S.bg!=='photo'&&S.bg!=='blurred')setBg('photo');setEnding('hold');rebuildBackground();syncUI();still()
 status('Click each thing you want to animate')
 getSegmenter().then(()=>status('Model ready · click each thing you want to animate')).catch(()=>status('The AI model could not load: it needs an internet connection'))}
async function cutOut(nx,ny){
 const seg=await getSegmenter().catch(()=>null);if(!seg)return
 status('Cutting out…')
 const res=seg.segment(work,{keypoint:{x:nx,y:ny}}),m=res.confidenceMasks[0],conf=m.getAsFloat32Array().slice(),mw=m.width,mh=m.height;res.close&&res.close()
 const sx=work.width/mw,sy=work.height/mh
 // bilinear sample of the confidence, then a smooth ramp: a feathered, halo-free edge
 const at=(x,y)=>{x=clamp(x/sx-.5,0,mw-1);y=clamp(y/sy-.5,0,mh-1);const x0=x|0,y0=y|0,x1=Math.min(mw-1,x0+1),y1=Math.min(mh-1,y0+1),fx=x-x0,fy=y-y0
  return (conf[y0*mw+x0]*(1-fx)+conf[y0*mw+x1]*fx)*(1-fy)+(conf[y1*mw+x0]*(1-fx)+conf[y1*mw+x1]*fx)*fy}
 let x0=mw,y0=mh,x1=-1,y1=-1;for(let i=0;i<conf.length;i++)if(conf[i]>.5){const x=i%mw,y=(i/mw)|0;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
 if(x1<0){status('Nothing found there: click the middle of the object');return}
 const gx0=Math.max(0,Math.floor((x0-3)*sx)),gy0=Math.max(0,Math.floor((y0-3)*sy)),gx1=Math.min(work.width,Math.ceil((x1+4)*sx)),gy1=Math.min(work.height,Math.ceil((y1+4)*sy)),cw=gx1-gx0,ch=gy1-gy0
 const sp=document.createElement('canvas');sp.width=cw;sp.height=ch;const c=sp.getContext('2d');c.drawImage(work,gx0,gy0,cw,ch,0,0,cw,ch)
 const id=c.getImageData(0,0,cw,ch);let area=0
 for(let y=0;y<ch;y++)for(let x=0;x<cw;x++){const a=smooth(.38,.72,at(gx0+x,gy0+y));id.data[(y*cw+x)*4+3]=Math.round(a*255);area+=a
  const g=(gy0+y)*work.width+gx0+x;if(a>photoMask[g])photoMask[g]=a}
 c.putImageData(id,0,0)
 const b=fitBox,e=mkEl(sp,b.ox+(gx0+cw/2)*b.f,b.oy+(gy0+ch/2)*b.f,cw*b.f,ch*b.f,area);e.gx=gx0;e.gy=gy0
 els.push(e);sel.clear();sel.add(e.id);rebuildBackground();syncUI();still()
 status(els.length+(els.length===1?' layer':' layers')+' · click more things, then press Play')}
// fill the holes the cut-outs leave: push-pull fill from the surrounding photo
function rebuildBackground(){
 const w=work.width,h=work.height,bg=document.createElement('canvas');bg.width=w;bg.height=h;const b=bg.getContext('2d')
 b.drawImage(work,0,0)
 if(els.length){const hole=document.createElement('canvas');hole.width=w;hole.height=h;const hx=hole.getContext('2d'),md=hx.createImageData(w,h)
  for(let i=0;i<w*h;i++)md.data[i*4+3]=photoMask[i]>.08?255:0;hx.putImageData(md,0,0)
  // widen the hole a little so no edge of the object stays behind
  const wide=document.createElement('canvas');wide.width=w;wide.height=h;const wx=wide.getContext('2d');wx.filter='blur(4px)';wx.drawImage(hole,0,0);wx.filter='none'
  b.globalCompositeOperation='destination-out';for(let i=0;i<3;i++)b.drawImage(wide,0,0);b.globalCompositeOperation='source-over'
  const rest=document.createElement('canvas');rest.width=w;rest.height=h;rest.getContext('2d').drawImage(bg,0,0)
  for(const r of [2,4,8,16,32,64,128]){b.save();b.filter='blur('+r+'px)';b.globalCompositeOperation='destination-over';b.drawImage(rest,0,0);b.restore()}
  b.save();b.globalCompositeOperation='destination-over';b.fillStyle='#777';b.fillRect(0,0,w,h);b.restore();b.drawImage(rest,0,0)}
 bgLayer=bg;bgBlur=null}

// ================= MOTION =================
const spring=(t,f,z)=>{if(t<=0)return 0;const w=2*Math.PI*f;if(z>=1)return 1-Math.exp(-w*t)*(1+w*t);const wd=w*Math.sqrt(1-z*z);return 1-Math.exp(-z*w*t)*(Math.cos(wd*t)+z*w/wd*Math.sin(wd*t))}
function physics(e,t){const g=3200,bounce=S.feel==='bouncy'?.48:S.feel==='soft'?.2:.36,h0=H*.8+e.r*H*.3
 let y=-h0,v=0,rot=(e.r2-.5)*.9,vr=(e.r3-.5)*3.2,tt=0,dt=1/240,hit=-1,hv=0
 while(tt<t){v+=g*dt;y+=v*dt;rot+=vr*dt;if(y>=0){y=0;if(Math.abs(v)<90)v=0;else{hit=tt;hv=Math.abs(v);v=-v*bounce;vr*=-.45}}if(y===0&&!v)rot*=.86;tt+=dt}
 const since=hit<0?1:t-hit,sq=Math.min(.26,hv/9000)*Math.max(0,1-since/.14)
 return {dy:y,rot,sq,hit:hit>=0&&since<.25?(1-since/.25)*Math.min(1,hv/2600):0}}
let plan={end:1,enter:1,hold:1.4,exit:.5,hero:null}
function order(){
 const vis=els.filter(e=>!e.hidden)
 if(!vis.length){plan={end:1,enter:1,hold:1.4,exit:.5,hero:null};renderTimeline();return}
 const max=Math.max(1,...vis.map(e=>e.area)),hero=vis.reduce((a,b)=>b.area>a.area?b:a,vis[0])
 const fe=FEEL[S.feel],sp=S.speed
 els.forEach(e=>{e.hero=e===hero;e.size=Math.sqrt(e.area/max)})
 const by={wipe:e=>e.x+e.y*.3,flip:e=>e.x,gravity:e=>e.r,glitch:e=>e.r3,pixel:e=>-e.area}[S.preset]||(e=>e.hero?-1:Math.hypot(e.x-hero.x,e.y-hero.y))
 vis.map(e=>[e,by(e)]).sort((a,b)=>a[1]-b[1]).forEach(([e],n)=>e.n=n)
 // stagger: capped so the group never drags, spread sets how much of that window is used
 const n=vis.length,win=S.spread*.9/sp,stepT=n>1?Math.min(.16/sp,win/(n-1)):0
 for(const e of vis){e.delay=.15+e.n*stepT
  // the hero is heaviest; small support shapes are lighter and quicker
  e.f=fe.f*sp*(e.hero?.9:1+.35*(1-e.size));e.z=fe.z
  e.settle=S.preset==='gravity'?1.5/Math.sqrt(sp):S.preset==='glitch'?.55/sp:Math.min(2.4,4.6/(e.z*2*Math.PI*e.f))}
 const enter=Math.max(...vis.map(e=>e.delay+e.settle)),hold=S.idle?1.8:1.2,exit=.5
 plan={enter,hold,exit,hero,n,end:S.ending==='exit'?enter+hold+exit+.25:enter+hold}
 renderTimeline()}
// one pose per layer at time t: position, rotation, scale and the effect amounts
function pose(e,t){
 const lt=t-(e.delay||0),base={x:e.x,y:e.y,rot:0,sx:1,sy:1,a:1,blur:0,shade:0,wipe:1,pix:1,glitch:0,lift:0,tick:0}
 if(lt<=0)return {...base,a:0}
 const p=spring(lt,e.f,e.z),pv=(spring(lt+1/120,e.f,e.z)-p)*120/(2*Math.PI*e.f),q=clamp(p),appear=clamp(lt*7)
 const d=Math.max(W,H)*.5,ang=e.r*Math.PI*2,hero=plan.hero||e
 let o=base
 switch(S.preset){
  case 'pop':{const s=Math.max(0,p),st=clamp(pv*.25,-.2,.2);o={...base,sx:s*(1-st*.6),sy:s*(1+st),rot:(1-p)*(e.r2-.5)*.7,a:appear,lift:(1-q)*50};break}
  case 'assemble':{const sx=e.x+Math.cos(ang)*d,sy=e.y+Math.sin(ang)*d*.7,cx=(sx+e.x)/2-Math.sin(ang)*d*.4,cy=(sy+e.y)/2+Math.cos(ang)*d*.4,u=1-p,k=p
   o={...base,x:u*u*sx+2*u*k*cx+k*k*e.x,y:u*u*sy+2*u*k*cy+k*k*e.y,rot:(1-p)*(e.r2-.5)*3,sx:.45+.55*p,sy:.45+.55*p,a:appear,lift:(1-q)*90};break}
  case 'gravity':{const ph=physics(e,lt);o={...base,y:e.y+ph.dy,rot:ph.rot,sx:1+ph.sq*.7,sy:1-ph.sq,lift:-ph.dy,hit:ph.hit};break}
  case 'flip':{const th=(1-p)*Math.PI*.5*(e.r<.5?1:-1),c=Math.cos(th);o={...base,sx:c,y:e.y+(1-q)*24,shade:(1-c)*.75,a:appear,lift:(1-q)*30};break}
  case 'wipe':{const dir=e.r<.5?1:-1;o={...base,wipe:q,x:e.x+(1-p)*-60*dir,dir};break}
  case 'pixel':o={...base,pix:q,a:clamp(lt*4),sx:.92+.08*p,sy:.92+.08*p};break
  case 'glitch':{const k=clamp(lt/e.settle),g=1-smooth(.15,1,k),tick=Math.floor(lt*24)
   o={...base,glitch:g,tick,x:e.x+(hash(tick+e.r*99)-.5)*90*g,a:k<.75?(hash(tick*3+e.r2*77)>.35?1:.25):1,sx:1+(hash(tick+5)-.5)*.2*g};break}
  case 'orbit':{const vx=e.x-hero.x,vy=e.y-hero.y,R=1+(1-p)*1.1,th=(1-p)*Math.PI*1.25*(e.r<.5?1:-1),c=Math.cos(th),s=Math.sin(th)
   o={...base,x:hero.x+(vx*c-vy*s)*R+(e.hero?(1-p)*-120:0),y:hero.y+(vx*s+vy*c)*R+(e.hero?(1-p)*40:0),rot:th*.6,sx:.35+.65*p,sy:.35+.65*p,a:appear,lift:(1-q)*60};break}
  case 'focus':o={...base,blur:(1-q)*22,sx:1.16-.16*p,sy:1.16-.16*p,y:e.y+(1-p)*18,a:clamp(lt*3)};break
 }
 // idle life once a layer has landed: a slow breath, out of phase with its neighbours
 if(S.idle&&!reduce){const live=smooth(e.delay+e.settle*.8,e.delay+e.settle+.6,t),ph=e.r*6.28
  o.y+=Math.sin(t*1.5+ph)*4*live*(1.2-e.size*.5);o.rot+=Math.sin(t*1.1+e.r2*6.28)*.014*live;o.lift+=(Math.sin(t*1.5+ph)+1)*3*live}
 // exit: ease-in, reverse order, quicker than the entrance
 if(S.ending==='exit'){const ex=plan.enter+plan.hold+((plan.n||1)-1-(e.n||0))*.025,k=clamp((t-ex)/plan.exit);if(k>0){const c=k*k*k
  o={...o,y:o.y-30*c,sx:o.sx*(1-.12*c),sy:o.sy*(1-.12*c),a:o.a*(1-c),blur:o.blur+10*c}}}
 return o}
function camera(t){if(!S.camera)return {z:1,x:0,y:0,shake:[0,0]}
 const k=smooth(0,plan.end,t),z=1.1-.1*(1-(1-k)**2),hit=S.preset==='gravity'&&plan.hero?pose(plan.hero,t).hit||0:0
 return {z,x:(1-k)*-30,y:(1-k)*16,shake:[(hash(t*60)-.5)*hit*14,(hash(t*60+9)-.5)*hit*18]}}

// ================= RENDER =================
const tmp=document.createElement('canvas'),tx=tmp.getContext('2d')
let grainTex=null
function grain(){if(grainTex)return grainTex;const c=document.createElement('canvas');c.width=c.height=192;const x=c.getContext('2d'),d=x.createImageData(192,192)
 for(let i=0;i<d.data.length;i+=4){const v=Math.random()*255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}x.putImageData(d,0,0);return grainTex=c}
function paintBackground(cam){ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,W,H)
 const bg=S.bg,p=css('--primary')||'#1016da'
 if(mode==='photo'&&work&&(bg==='photo'||bg==='blurred')){let L=bgLayer
  if(bg==='blurred'){if(!bgBlur){bgBlur=document.createElement('canvas');bgBlur.width=bgLayer.width;bgBlur.height=bgLayer.height;const b=bgBlur.getContext('2d');b.filter='blur('+Math.round(bgLayer.width/90)+'px) brightness(.85)';b.drawImage(bgLayer,0,0)}L=bgBlur}
  const b=fitBox,k=S.depth?.4:1,pz=1+(cam.z-1)*k;ctx.save();ctx.translate(W/2+cam.x*k,H/2+cam.y*k);ctx.scale(pz,pz);ctx.drawImage(L,b.ox-W/2-2,b.oy-H/2-2,b.w+4,b.h+4);ctx.restore();return}
 if(bg==='transparent')return
 if(bg==='light'){const g=ctx.createRadialGradient(W/2,H*.42,40,W/2,H/2,W*.75);g.addColorStop(0,'#ffffff');g.addColorStop(1,'#e4e3e8');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);return}
 if(bg==='brand'){ctx.fillStyle=p;ctx.fillRect(0,0,W,H);const g=ctx.createRadialGradient(W*.5,H*.3,20,W*.5,H*.5,W*.75);g.addColorStop(0,'rgba(255,255,255,.3)');g.addColorStop(1,'rgba(0,0,0,.3)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);return}
 // studio: a dark cyclorama with a soft key light and a floor glow tinted by the brand colour
 const g=ctx.createRadialGradient(W*.5,H*.38,20,W*.5,H*.55,W*.72);g.addColorStop(0,'#2b2d38');g.addColorStop(.55,'#15161c');g.addColorStop(1,'#08080b');ctx.fillStyle=g;ctx.fillRect(0,0,W,H)
 ctx.save();ctx.globalAlpha=.22;const g2=ctx.createRadialGradient(W*.5,H*1.02,10,W*.5,H*1.02,W*.5);g2.addColorStop(0,p);g2.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g2;ctx.fillRect(0,0,W,H);ctx.restore()}
function sprite(e,o){// effects that need an offscreen copy: 3D shading, wipe, pixel build, glitch split
 const sw=e.sp.width,sh=e.sp.height
 if(!(o.shade>.01||o.wipe<1||o.pix<1||o.glitch>.02))return e.sp
 tmp.width=sw;tmp.height=sh;tx.clearRect(0,0,sw,sh)
 if(o.pix<1){const st=Math.max(1,Math.round((1-o.pix)**1.5*28*sw/Math.max(1,e.w))),tw=Math.max(1,Math.ceil(sw/st)),th=Math.max(1,Math.ceil(sh/st))
  tx.imageSmoothingEnabled=false;tx.drawImage(e.sp,0,0,tw,th);tx.drawImage(tmp,0,0,tw,th,0,0,sw,sh);tx.clearRect(tw,0,sw,th);tx.imageSmoothingEnabled=true
  // the pixel blocks reveal in a random order
  if(o.pix<.999){const bs=Math.max(4,st),cols=Math.ceil(sw/bs);tx.globalCompositeOperation='destination-out';for(let y=0;y<sh;y+=bs)for(let x=0;x<sw;x+=bs){const i=(y/bs)*cols+x/bs;if(hash(i+e.r*500)>o.pix*1.3)tx.fillRect(x,y,bs,bs)}tx.globalCompositeOperation='source-over'}}
 else if(o.glitch>.02){const slices=7;for(let i=0;i<slices;i++){const y=sh*i/slices,hh=sh/slices+1,off=(hash(i+o.tick*7+e.r*33)-.5)*sw*.25*o.glitch;tx.drawImage(e.sp,0,y,sw,hh,off,y,sw,hh)}
  tx.globalCompositeOperation='lighter';tx.globalAlpha=.5*o.glitch;tx.filter='hue-rotate(160deg)';tx.drawImage(e.sp,sw*.04*o.glitch,0);tx.filter='none';tx.globalAlpha=1;tx.globalCompositeOperation='source-over'}
 else tx.drawImage(e.sp,0,0)
 if(o.shade>.01){tx.globalCompositeOperation='source-atop';tx.fillStyle='rgba(0,0,0,'+clamp(o.shade)+')';tx.fillRect(0,0,sw,sh);tx.globalCompositeOperation='source-over'}
 if(o.wipe<1){const dir=o.dir||1,edge=o.wipe*(sw+sh*.4)-sh*.2;tx.globalCompositeOperation='destination-in';tx.beginPath()
  if(dir>0){tx.moveTo(0,0);tx.lineTo(edge+sh*.2,0);tx.lineTo(edge-sh*.2,sh);tx.lineTo(0,sh)}else{tx.moveTo(sw,0);tx.lineTo(sw-edge-sh*.2,0);tx.lineTo(sw-edge+sh*.2,sh);tx.lineTo(sw,sh)}
  tx.fill();tx.globalCompositeOperation='source-over'
  // a bright line runs along the wipe edge
  if(o.wipe>.01){tx.globalCompositeOperation='source-atop';tx.strokeStyle='rgba(255,255,255,.9)';tx.lineWidth=Math.max(2,sw*.012);tx.beginPath();if(dir>0){tx.moveTo(edge+sh*.2,0);tx.lineTo(edge-sh*.2,sh)}else{tx.moveTo(sw-edge-sh*.2,0);tx.lineTo(sw-edge+sh*.2,sh)}tx.stroke();tx.globalCompositeOperation='source-over'}}
 return tmp}
function paintEl(e,o,alpha,withShadow){
 ctx.save();ctx.globalAlpha=clamp(o.a*alpha);ctx.translate(o.x,o.y);ctx.rotate(o.rot)
 if(o.sx!==1||o.sy!==1){ctx.translate(0,e.h/2);ctx.scale(o.sx,o.sy);ctx.translate(0,-e.h/2)}
 if(o.blur>.4)ctx.filter='blur('+o.blur.toFixed(1)+'px)'
 if(withShadow){const l=Math.max(0,o.lift||0);ctx.shadowColor='rgba(0,0,0,'+(.34-Math.min(.2,l/600)).toFixed(3)+')';ctx.shadowBlur=16+l*.25;ctx.shadowOffsetY=10+l*.18}
 ctx.drawImage(sprite(e,o),-e.w/2,-e.h/2,e.w,e.h);ctx.restore()}
function contactShadow(e,o){const ground=e.y+e.h/2,l=Math.max(0,o.lift||0),k=Math.max(0,.42-l/700)*clamp(o.a)
 if(k<.01)return;ctx.save();ctx.translate(o.x,ground+3);const rw=e.w*.5*(1+l/400),g=ctx.createRadialGradient(0,0,0,0,0,rw);g.addColorStop(0,'rgba(0,0,0,'+k+')');g.addColorStop(1,'rgba(0,0,0,0)')
 ctx.fillStyle=g;ctx.scale(1,.12);ctx.beginPath();ctx.arc(0,0,rw,0,7);ctx.fill();ctx.restore()}
function draw(t){cur=t;const cam=camera(t);paintBackground(cam)
 const vis=els.filter(e=>!e.hidden)
 ctx.save();ctx.translate(W/2+cam.x+cam.shake[0],H/2+cam.y+cam.shake[1]);ctx.scale(cam.z,cam.z);ctx.translate(-W/2,-H/2)
 // depth: bigger layers sit closer to the camera and drift more
 const par=e=>S.depth&&S.camera?((e.size||0)-.5)*(cam.z-1)*240:0
 const list=vis.map(e=>{const o=pose(e,t);o.x+=par(e);return [e,o]}).filter(([,o])=>o.a>0.002)
 const flat=mode==='flat'&&S.bg!=='transparent'
 if(S.shadow&&flat)for(const [e] of list){const lag=pose(e,t-.05);lag.x+=par(e);contactShadow(e,lag)}
 const heavy=list.length>36
 for(const [e,o] of list){
  if(S.blur&&!reduce){const prev=pose(e,t-1/40);prev.x+=par(e);if(Math.hypot(o.x-prev.x,o.y-prev.y)>4){const n=heavy?3:6;for(let i=n;i>=1;i--){const q=pose(e,t-i/(40*n)*1.6);q.x+=par(e);paintEl(e,q,.5/n,false)}}}
  paintEl(e,o,1,S.shadow&&!heavy&&S.bg!=='transparent')}
 ctx.restore()
 if(S.light){const x=((t/(plan.end+.5))*1.7-.35)*W;if(x>-W*.4&&x<W*1.4){const g=ctx.createLinearGradient(x-220,0,x+220,0);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.5,'rgba(255,255,255,.2)');g.addColorStop(1,'rgba(255,255,255,0)');ctx.save();ctx.globalCompositeOperation='screen';ctx.fillStyle=g;ctx.fillRect(0,0,W,H);ctx.restore()}}
 if(S.vignette&&S.bg!=='transparent'){const g=ctx.createRadialGradient(W/2,H/2,H*.4,W/2,H/2,H*1.05);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,'+(S.bg==='light'?.16:.5)+')');ctx.fillStyle=g;ctx.fillRect(0,0,W,H)}
 if(S.grain&&S.bg!=='transparent'){ctx.save();ctx.globalAlpha=.07;ctx.globalCompositeOperation='overlay';ctx.translate(-((hash(Math.floor(t*24))*192)|0),-((hash(Math.floor(t*24)+3)*192)|0));ctx.fillStyle=ctx.createPattern(grain(),'repeat');ctx.fillRect(0,0,W+192,H+192);ctx.restore()}
 tick(t)}
const restAt=()=>S.ending==='exit'?plan.enter+plan.hold*.4:plan.end
function still(){order();if(mode==='photo'&&work&&!els.length){paintBackground({z:1,x:0,y:0});ctx.drawImage(work,fitBox.ox,fitBox.oy,fitBox.w,fitBox.h);tick(0);return}
 draw(restAt());outline()}
function outline(){if(playing)return;ctx.save();ctx.lineWidth=2;ctx.setLineDash([7,6]);ctx.strokeStyle='#8fb0ff'
 for(const e of els)if(sel.has(e.id)&&!e.hidden)ctx.strokeRect(e.x-e.w/2-5,e.y-e.h/2-5,e.w+10,e.h+10);ctx.restore()}

// ================= PLAYBACK =================
function frame(now){if(!playing)return;let t=(now-t0)/1000
 if(t>=plan.end){if(S.loop){t0=now;t=0}else{stop();draw(restAt());return}}
 draw(t);requestAnimationFrame(frame)}
function play(from=0){if(!els.length)return;order();if(reduce){draw(restAt());return}t0=performance.now()-from*1000;if(!playing){playing=true;requestAnimationFrame(frame)}setPlayLabel()}
function stop(){playing=false;setPlayLabel()}
function setPlayLabel(){const b=$s('.st-play');if(b){b.textContent=playing?'❚❚ Pause':'▶ Play';b.setAttribute('aria-pressed',playing)}}
function tick(t){const ph=$s('.tl-playhead'),sc=$s('.tl-scrub');if(ph&&sc){const b=ph.parentElement.getBoundingClientRect(),r=sc.getBoundingClientRect();ph.style.left=(r.left-b.left+clamp(t/plan.end)*r.width-1)+'px'}const tm=$s('.st-time');if(tm)tm.textContent=t.toFixed(2)+' / '+plan.end.toFixed(2)+' s'}

// ================= LAYERS + TIMELINE =================
function renderTimeline(){const rows=$s('.tl-rows');if(!rows)return;rows.innerHTML=''
 const ruler=$s('.tl-ruler');ruler.innerHTML='';for(let s=0;s<=plan.end+1e-6;s+=.5){const m=document.createElement('i');m.style.left=(s/plan.end*100)+'%';m.textContent=Number.isInteger(s)?s+'s':'';ruler.append(m)}
 els.forEach((e,i)=>{const r=document.createElement('div');r.className='tl-row'+(sel.has(e.id)?' on':'')+(e.hidden?' off':'')
  const th=document.createElement('canvas');th.width=40;th.height=28;const x=th.getContext('2d'),f=Math.min(36/e.sp.width,24/e.sp.height);x.drawImage(e.sp,20-e.sp.width*f/2,14-e.sp.height*f/2,e.sp.width*f,e.sp.height*f)
  const label=(e.hero?'Hero · ':'')+(mode==='photo'?'Cut-out ':'Shape ')+(i+1)
  const name=document.createElement('button');name.type='button';name.className='tl-name';name.setAttribute('aria-pressed',sel.has(e.id));name.append(th,document.createTextNode(label))
  name.onclick=ev=>{const multi=ev.shiftKey||ev.metaKey||ev.ctrlKey;if(!multi)sel.clear();if(multi&&sel.has(e.id))sel.delete(e.id);else sel.add(e.id);syncUI();if(!playing)still()}
  const eye=document.createElement('button');eye.type='button';eye.className='tl-eye';eye.setAttribute('aria-label',(e.hidden?'Show ':'Hide ')+label);eye.textContent=e.hidden?'○':'●';eye.onclick=()=>{e.hidden=!e.hidden;syncUI();if(!playing)still()}
  const track=document.createElement('div');track.className='tl-track'
  if(!e.hidden&&e.delay!==undefined){const bar=document.createElement('b');bar.style.left=(e.delay/plan.end*100)+'%';bar.style.width=(e.settle/plan.end*100)+'%';bar.style.setProperty('--c',e.swatch);track.append(bar)
   if(S.ending==='exit'){const ex=document.createElement('b');ex.className='exit';const s=plan.enter+plan.hold+((plan.n||1)-1-(e.n||0))*.025;ex.style.left=(s/plan.end*100)+'%';ex.style.width=(plan.exit/plan.end*100)+'%';ex.style.setProperty('--c',e.swatch);track.append(ex)}}
  r.append(eye,name,track);rows.append(r)})
 $s('.tl-empty').hidden=!!els.length}
function syncUI(){root.classList.toggle('is-photo',mode==='photo');$$('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode))
 const n=sel.size;$s('.st-merge').disabled=n<2;$s('.st-delete').disabled=!n;$s('.st-sel').textContent=n?n+' selected':els.length?els.length+' layers':'No layers'
 order()}
function merge(){const list=els.filter(e=>sel.has(e.id));if(list.length<2)return
 const f=list[0].w/list[0].sp.width,x0=Math.min(...list.map(e=>e.x-e.w/2)),y0=Math.min(...list.map(e=>e.y-e.h/2)),x1=Math.max(...list.map(e=>e.x+e.w/2)),y1=Math.max(...list.map(e=>e.y+e.h/2))
 const cv=document.createElement('canvas');cv.width=Math.max(1,Math.round((x1-x0)/f));cv.height=Math.max(1,Math.round((y1-y0)/f));const c=cv.getContext('2d')
 for(const e of list)c.drawImage(e.sp,(e.x-e.w/2-x0)/f,(e.y-e.h/2-y0)/f,e.w/f,e.h/f)
 const m=mkEl(cv,(x0+x1)/2,(y0+y1)/2,x1-x0,y1-y0,list.reduce((s,e)=>s+e.area,0));m.gx=Math.min(...list.map(e=>e.gx??0));m.gy=Math.min(...list.map(e=>e.gy??0))
 const at=els.indexOf(list[0]);els=els.filter(e=>!sel.has(e.id));els.splice(at,0,m);sel.clear();sel.add(m.id);syncUI();still();status('Merged '+list.length+' layers into one')}
function del(){if(!sel.size)return;const n=sel.size;els=els.filter(e=>!sel.has(e.id));sel.clear()
 if(mode==='photo'){photoMask.fill(0);for(const k of els){const d=k.sp.getContext('2d').getImageData(0,0,k.sp.width,k.sp.height).data
   for(let y=0;y<k.sp.height;y++)for(let x=0;x<k.sp.width;x++){const gx=k.gx+x,gy=k.gy+y;if(gx<work.width&&gy<work.height){const a=d[(y*k.sp.width+x)*4+3]/255,g=gy*work.width+gx;if(a>photoMask[g])photoMask[g]=a}}}
  rebuildBackground()}
 syncUI();still();status('Deleted '+n+(n===1?' layer':' layers'))}
function hitTest(sx,sy){for(let i=els.length-1;i>=0;i--){const e=els[i];if(e.hidden)continue;const lx=(sx-(e.x-e.w/2))/e.w*e.sp.width,ly=(sy-(e.y-e.h/2))/e.h*e.sp.height
  if(lx>=0&&ly>=0&&lx<e.sp.width&&ly<e.sp.height){const a=e.sp.getContext('2d').getImageData(lx|0,ly|0,1,1).data[3];if(a>40)return e}}return null}

// ================= INPUT =================
function loadFlat(source,name){mode='flat';src=source;srcName=name||'';bgLayer=null;work=null;sel.clear();stop()
 if(S.bg==='photo'||S.bg==='blurred')setBg('studio')
 status('Splitting into shapes…');setTimeout(()=>{els=analyseFlat(source)
  // dark artwork reads better on the light stage, light artwork on the studio stage (until a background is picked)
  if(!bgPicked&&els.length){const tot=els.reduce((t,e)=>t+e.area,0),l=els.reduce((t,e)=>t+lumOf(e.sp)*e.area,0)/tot;setBg(l<.3?'light':'studio')};syncUI();status(els.length+(els.length===1?' shape':' shapes')+(name?' · '+name:'')+' · click shapes to select, merge or delete');play()},20)}
function load(source,name){mode==='photo'?startPhoto(source,name):loadFlat(source,name)}
const file=$s('.st-file input'),drop=$s('.st-view')
const readFile=f=>{if(!f||!/^image\//.test(f.type))return;const url=URL.createObjectURL(f),im=new Image();im.onload=()=>{load(im,f.name);URL.revokeObjectURL(url)};im.src=url}
file.addEventListener('change',()=>{readFile(file.files[0]);file.value=''})
;['dragenter','dragover'].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.add('over')}))
;['dragleave','drop'].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.remove('over')}))
drop.addEventListener('drop',e=>readFile(e.dataTransfer.files[0]))
addEventListener('paste',e=>{const it=[...((e.clipboardData||{}).items||[])].find(i=>i.type.startsWith('image/'));if(it&&root.matches(':hover,:focus-within'))readFile(it.getAsFile())})
stage.addEventListener('click',e=>{const r=stage.getBoundingClientRect(),sx=(e.clientX-r.left)/r.width*W,sy=(e.clientY-r.top)/r.height*H
 if(playing)stop()
 const hit=hitTest(sx,sy),multi=e.shiftKey||e.metaKey||e.ctrlKey
 if(hit){if(!multi)sel.clear();if(multi&&sel.has(hit.id))sel.delete(hit.id);else sel.add(hit.id);syncUI();still();return}
 if(mode==='photo'&&work){const nx=(sx-fitBox.ox)/fitBox.w,ny=(sy-fitBox.oy)/fitBox.h;if(nx>=0&&ny>=0&&nx<=1&&ny<=1)cutOut(nx,ny);return}
 if(sel.size){sel.clear();syncUI();still()}})
addEventListener('keydown',e=>{if(!root.matches(':hover,:focus-within')||/input|select|textarea/i.test(e.target.tagName))return
 if((e.key==='Delete'||e.key==='Backspace')&&sel.size){e.preventDefault();del()}})
$s('.st-play').addEventListener('click',()=>{if(playing){stop();outline()}else play(cur>=plan.end-.05||cur>=restAt()-.01?0:cur)})
$s('.st-merge').addEventListener('click',merge);$s('.st-delete').addEventListener('click',del)
$s('.st-sample-logo').addEventListener('click',sampleLogo)
$s('.st-sample-photo').addEventListener('click',samplePhoto)
$$('[data-mode]').forEach(b=>b.addEventListener('click',()=>{if(mode===b.dataset.mode)return;if(b.dataset.mode==='photo'){src?startPhoto(src,srcName):samplePhoto()}else{src?loadFlat(src,srcName):sampleLogo()}}))
// the timeline scrubs
{const tl=$s('.tl-scrub');let down=false;const go=e=>{const r=tl.getBoundingClientRect();stop();draw(clamp((e.clientX-r.left)/r.width)*plan.end);outline()}
 tl.addEventListener('pointerdown',e=>{down=true;tl.setPointerCapture(e.pointerId);go(e)});tl.addEventListener('pointermove',e=>down&&go(e));tl.addEventListener('pointerup',()=>down=false)
 tl.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();stop();draw(clamp(cur+(e.key==='ArrowRight'?.1:-.1),0,plan.end));outline()}})}
// inspector
function seg(name,v){$$('[data-set="'+name+'"]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===String(v)))}
function setBg(v){S.bg=v;bgBlur=null;seg('bg',v)}
function setEnding(v){S.ending=v;seg('ending',v)}
$$('[data-set]').forEach(b=>b.addEventListener('click',()=>{const k=b.dataset.set,v=b.dataset.v;S[k]=v;if(k==='bg')bgPicked=true;seg(k,v);if(k==='bg')bgBlur=null;order();play()}))
$$('.st-insp input[type=range]').forEach(r=>r.addEventListener('input',()=>{S[r.name]=+r.value;const out=$s('output[for='+r.name+']')
 if(out)out.textContent=r.name==='speed'?(+r.value).toFixed(2)+'×':r.name==='spread'?Math.round(r.value*100)+'%':r.value
 if(r.name==='detail'){if(mode==='flat'&&src){clearTimeout(r.t);r.t=setTimeout(()=>loadFlat(src,srcName),200)}return}order();if(!playing)still()}))
$$('.st-insp input[type=range]').forEach(r=>r.addEventListener('change',()=>{if(r.name!=='detail')play()}))
$$('.st-insp input[type=checkbox]').forEach(c=>c.addEventListener('input',()=>{S[c.name]=c.checked;order();if(!playing)still()}))
$s('.st-loop').addEventListener('click',e=>{S.loop=!S.loop;e.currentTarget.setAttribute('aria-pressed',S.loop);if(S.loop&&!playing)play()})

// ================= EXPORT =================
$s('.st-export').addEventListener('click',async()=>{
 if(!els.length||!stage.captureStream||!window.MediaRecorder){alert('Video export needs a browser with MediaRecorder (Chrome, Edge, Firefox or Safari).');return}
 const btn=$s('.st-export'),label=btn.textContent;btn.disabled=true;stop();sel.clear();syncUI()
 const mime=['video/mp4;codecs=avc1.640028','video/mp4','video/webm;codecs=vp9','video/webm'].find(m=>MediaRecorder.isTypeSupported(m)),ext=mime.startsWith('video/mp4')?'mp4':'webm'
 const rec=new MediaRecorder(stage.captureStream(60),{mimeType:mime,videoBitsPerSecond:12e6}),chunks=[]
 rec.ondataavailable=e=>e.data.size&&chunks.push(e.data);const done=new Promise(r=>rec.onstop=r);rec.start()
 const end=plan.end+.15,start=performance.now()
 await new Promise(res=>{const f=now=>{const t=(now-start)/1000;draw(Math.min(t,plan.end));btn.textContent='Recording '+Math.round(clamp(t/end)*100)+'%';if(t<end)requestAnimationFrame(f);else res()};requestAnimationFrame(f)})
 rec.stop();await done
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(chunks,{type:mime.split(';')[0]}));a.download='as-motion-studio.'+ext;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)
 btn.disabled=false;btn.textContent=label;still()})

// ================= PRESET CARDS =================
{const box=$s('.st-presets');for(const [k,label] of Object.entries(PRESETS)){const b=document.createElement('button');b.type='button';b.dataset.preset=k;b.setAttribute('aria-pressed',k===S.preset)
  b.innerHTML='<span class="pv pv-'+k+'" aria-hidden="true"><i></i><i></i><i></i></span><span>'+label+'</span>';b.onclick=()=>{S.preset=k;$$('[data-preset]').forEach(x=>x.setAttribute('aria-pressed',x===b));order();play()};box.append(b)}}

// ================= SAMPLES =================
function sampleLogo(){const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 18 18" width="720" height="720"><path fill="#1016da" d="M0 4h4v4h2v2.5h4V13h3v3H0Z"/><path fill="#090f30" d="M16 12h-4V8h-2V5.5H6V3H3V0h13Z"/><path fill="#005aff" d="M7 7h2v2H7Z"/></svg>'
 const im=new Image();im.onload=()=>loadFlat(im,'AS mark');im.src='data:image/svg+xml,'+encodeURIComponent(svg)}
function samplePhoto(){const c=document.createElement('canvas');c.width=1280;c.height=760;const x=c.getContext('2d')
 let g=x.createLinearGradient(0,0,0,760);g.addColorStop(0,'#ece6dc');g.addColorStop(.6,'#d9d0c2');g.addColorStop(.61,'#bba98e');g.addColorStop(1,'#8d7a5f');x.fillStyle=g;x.fillRect(0,0,1280,760)
 const shadow=(cx,cy,rx)=>{const s=x.createRadialGradient(cx,cy,0,cx,cy,rx);s.addColorStop(0,'rgba(40,25,10,.5)');s.addColorStop(1,'rgba(40,25,10,0)');x.save();x.translate(cx,cy);x.scale(1,.2);x.translate(-cx,-cy);x.fillStyle=s;x.beginPath();x.arc(cx,cy,rx,0,7);x.fill();x.restore()}
 shadow(360,610,180);shadow(720,612,160);shadow(1000,616,120)
 g=x.createRadialGradient(305,400,20,360,460,170);g.addColorStop(0,'#ffb6a2');g.addColorStop(.45,'#e2492f');g.addColorStop(1,'#7a1a0e');x.fillStyle=g;x.beginPath();x.arc(360,460,160,0,7);x.fill()
 x.fillStyle='#5a3b1c';x.fillRect(353,280,14,44);x.fillStyle='#4f8a2f';x.beginPath();x.ellipse(395,292,36,14,-.5,0,7);x.fill()
 g=x.createLinearGradient(615,0,825,0);g.addColorStop(0,'#1f5f6b');g.addColorStop(.35,'#3fa3b3');g.addColorStop(1,'#123e46');x.fillStyle=g;x.beginPath();x.moveTo(625,360);x.lineTo(815,360);x.lineTo(795,600);x.quadraticCurveTo(720,622,645,600);x.closePath();x.fill()
 x.fillStyle='rgba(255,255,255,.35)';x.fillRect(655,376,14,190);x.strokeStyle='#2c7f8d';x.lineWidth=24;x.beginPath();x.arc(815,470,52,-1.2,1.2);x.stroke()
 g=x.createLinearGradient(940,0,1070,0);g.addColorStop(0,'#c9a227');g.addColorStop(.4,'#f6d76b');g.addColorStop(1,'#8c6a10');x.fillStyle=g;x.beginPath();x.moveTo(960,280);x.lineTo(1040,280);x.lineTo(1062,606);x.lineTo(940,606);x.closePath();x.fill();x.fillStyle='#f3efe6';x.fillRect(976,236,48,46)
 const im=new Image();im.onload=()=>startPhoto(im,'sample still life');im.src=c.toDataURL('image/png')}

window.ASStudio={get layers(){return els},get plan(){return plan},get mode(){return mode},S,draw,play,stop,merge,del,select:ids=>{sel=new Set(ids);syncUI();still()},cutOut,loadFlat,startPhoto}
seg('feel',S.feel);seg('bg',S.bg);seg('ending',S.ending);syncUI();sampleLogo()
})();
