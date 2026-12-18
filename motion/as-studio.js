// AS Design UI · Motion Studio
// Two ways in:
//  · Flat graphic: the studio splits a logo, icon or illustration into elements (colour groups → connected shapes).
//  · Photo (AI): click the things you want in a real photo; Google MediaPipe's interactive segmenter cuts each one
//    out, and the hole it leaves in the background is filled.
// Then the elements move with physics (gravity, bounce, weight, shadows) or the AS curves, under a cinematic layer
// (camera push and pan, depth parallax, motion blur, vignette, light sweep), and the result exports as a WebM video.
// Everything runs in the browser: the image never leaves the device. The AI model loads only when it is used.
// Direction follows the motion principles in iart-ai/motion-skills (MIT): one motion personality per piece,
// hero/support/texture layers, size-scaled durations, arcs, squash and follow-through, a capped stagger that
// radiates from the hero, beat-quantised entrances, and a finished clip shape (enter → hold → exit).
(()=>{
const root=document.getElementById('studio');if(!root)return
const $s=sel=>root.querySelector(sel)
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
const stage=$s('canvas'),ctx=stage.getContext('2d')
const W=960,H=600;stage.width=W;stage.height=H
const MP='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35'
const MODEL='https://storage.googleapis.com/mediapipe-models/interactive_segmenter/magic_touch/float32/1/magic_touch.tflite'

// ---- curves (same as the design system) ----
function bezier(x1,y1,x2,y2){const cx=3*x1,bx=3*(x2-x1)-cx,ax=1-cx-bx,cy=3*y1,by=3*(y2-y1)-cy,ay=1-cy-by
 const X=t=>((ax*t+bx)*t+cx)*t,Y=t=>((ay*t+by)*t+cy)*t,dX=t=>(3*ax*t+2*bx)*t+cx
 return x=>{if(x<=0)return 0;if(x>=1)return 1;let t=x;for(let i=0;i<8;i++){const e=X(t)-x,d=dX(t);if(Math.abs(e)<1e-5||!d)break;t-=e/d}return Y(Math.min(1,Math.max(0,t)))}}
const curves={ease:bezier(.22,1,.36,1),back:bezier(.34,1.36,.64,1),spring:bezier(.5,1.6,.4,.9),premium:bezier(.4,0,.2,1),corporate:bezier(.2,0,0,1),expo:bezier(.16,1,.3,1)}
const exitIn=bezier(.7,0,.84,0)
// motion personalities: one named preset per piece (curve, base duration, stagger)
const PERSONA={playful:{curve:'back',dur:.55,stagger:60},premium:{curve:'premium',dur:1.1,stagger:90},corporate:{curve:'corporate',dur:.7,stagger:50},energetic:{curve:'expo',dur:.4,stagger:35}}

// ---- state ----
let els=[],img=null,mode='flat',bgLayer=null,fitBox=null,start=0,playing=false,seed=1,photoMask=null,work=null
const opt=()=>({ending:$s('[name=ending]').value,bpm:+$s('[name=bpm]').value,style:$s('[name=style]').value,colors:+$s('[name=colors]').value,dur:+$s('[name=dur]').value,stagger:+$s('[name=stagger]').value,bg:$s('[name=bg]').value,curve:$s('[name=curve]').value,
 camera:$s('[name=camera]').checked,shadow:$s('[name=shadow]').checked,blur:$s('[name=mblur]').checked,vignette:$s('[name=vignette]').checked,light:$s('[name=light]').checked})
const rand=()=>{seed=(seed*16807)%2147483647;return seed/2147483647}
const status=t=>{$s('.count').textContent=t}

// ---- layout: fit the image on the stage ----
function fit(w,h,scale=.8){const f=Math.min(W*scale/w,H*scale/h);return {f,ox:(W-w*f)/2,oy:(H-h*f)/2,w:w*f,h:h*f}}

// ---- flat graphics: colour groups → connected shapes ----
function analyseFlat(source){
 const o=opt(),max=420,sc=Math.min(1,max/Math.max(source.width,source.height))
 const w=Math.max(1,Math.round(source.width*sc)),h=Math.max(1,Math.round(source.height*sc))
 const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(source,0,0,w,h)
 const data=x.getImageData(0,0,w,h).data,N=w*h
 const key=i=>(data[i*4]>>4)<<8|(data[i*4+1]>>4)<<4|(data[i*4+2]>>4),count={}
 let transparent=false;for(let i=0;i<N;i++){if(data[i*4+3]<128){transparent=true;break}}
 let bgRGB=null
 if(!transparent){const add=p=>count[key(p)]=(count[key(p)]||0)+1;for(let i=0;i<w;i++){add(i);add((h-1)*w+i)}for(let j=0;j<h;j++){add(j*w);add(j*w+w-1)}
  const k=+Object.entries(count).sort((a,b)=>b[1]-a[1])[0][0];bgRGB=[((k>>8)&15)*16+8,((k>>4)&15)*16+8,(k&15)*16+8]}
 const isBg=i=>data[i*4+3]<128||(bgRGB&&Math.hypot(data[i*4]-bgRGB[0],data[i*4+1]-bgRGB[1],data[i*4+2]-bgRGB[2])<42)
 const fg=[];for(let i=0;i<N;i++)if(!isBg(i))fg.push(i)
 if(!fg.length)return []
 const K=Math.min(o.colors,fg.length);let cent=[];for(let k=0;k<K;k++){const p=fg[Math.floor((k+.5)/K*fg.length)];cent.push([data[p*4],data[p*4+1],data[p*4+2]])}
 const near=p=>{let best=0,bd=1e9;for(let k=0;k<K;k++){const d=(data[p*4]-cent[k][0])**2+(data[p*4+1]-cent[k][1])**2+(data[p*4+2]-cent[k][2])**2;if(d<bd){bd=d;best=k}}return best}
 for(let it=0;it<8;it++){const sum=cent.map(()=>[0,0,0,0]),step=fg.length>40000?3:1
  for(let s=0;s<fg.length;s+=step){const p=fg[s],t=sum[near(p)];t[0]+=data[p*4];t[1]+=data[p*4+1];t[2]+=data[p*4+2];t[3]++}
  cent=cent.map((c,k)=>sum[k][3]?[sum[k][0]/sum[k][3],sum[k][1]/sum[k][3],sum[k][2]/sum[k][3]]:c)}
 const lab=new Int16Array(N).fill(-1);for(const p of fg)lab[p]=near(p)
 const comp=new Int32Array(N).fill(-1),parts=[],stack=[]
 for(const p of fg){if(comp[p]>=0)continue;const id=parts.length,pix=[];comp[p]=id;stack.push(p)
  while(stack.length){const q=stack.pop();pix.push(q);const qx=q%w,qy=(q/w)|0
   for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=qx+dx,ny=qy+dy;if(nx<0||ny<0||nx>=w||ny>=h)continue;const n=ny*w+nx;if(comp[n]<0&&lab[n]===lab[q]){comp[n]=id;stack.push(n)}}}
  parts.push({pix,k:lab[p]})}
 parts.sort((a,b)=>b.pix.length-a.pix.length)
 // slivers (anti-aliased edges, 1–3 px wide) are not elements: fold them into their colour group
 for(const p of parts){let x0=w,y0=h,x1=0,y1=0;for(const q of p.pix){const qx=q%w,qy=(q/w)|0;if(qx<x0)x0=qx;if(qy<y0)y0=qy;if(qx>x1)x1=qx;if(qy>y1)y1=qy}p.thin=Math.min(x1-x0+1,y1-y0+1)<5||p.pix.length/((x1-x0+1)*(y1-y0+1))<.08}
 const minArea=Math.max(6,fg.length*.004),keep=parts.filter(p=>p.pix.length>=minArea&&!p.thin).slice(0,80)
 if(!keep.length&&parts[0])keep.push(parts[0])
 for(const p of parts)if(!keep.includes(p)){const host=keep.find(k=>k.k===p.k)||keep[0];if(host)host.pix.push(...p.pix)}
 const box=fit(w,h,.78);fitBox=box
 return keep.map((p,i)=>{let x0=w,y0=h,x1=0,y1=0;for(const q of p.pix){const qx=q%w,qy=(q/w)|0;if(qx<x0)x0=qx;if(qy<y0)y0=qy;if(qx>x1)x1=qx;if(qy>y1)y1=qy}
  const sw=x1-x0+1,sh=y1-y0+1,sp=document.createElement('canvas');sp.width=sw;sp.height=sh;const sx=sp.getContext('2d'),id=sx.createImageData(sw,sh)
  for(const q of p.pix){const t=(((q/w)|0)-y0)*sw*4+(q%w-x0)*4;id.data.set([data[q*4],data[q*4+1],data[q*4+2],data[q*4+3]],t)}
  sx.putImageData(id,0,0)
  return el(sp,box.ox+(x0+sw/2)*box.f,box.oy+(y0+sh/2)*box.f,sw*box.f,sh*box.f,p.pix.length,i)})
}
function el(sp,x,y,w,h,area,i){return {sp,x,y,w,h,area,i,r:rand(),r2:rand(),r3:rand()}}

// ---- photos: MediaPipe interactive segmenter ----
let segmenter=null,segLoading=null
async function getSegmenter(){
 if(segmenter)return segmenter
 if(!segLoading)segLoading=(async()=>{status('Loading the AI model (about 6 MB, once)…')
  const {FilesetResolver,InteractiveSegmenter}=await import(MP+'/vision_bundle.mjs')
  const files=await FilesetResolver.forVisionTasks(MP+'/wasm')
  segmenter=await InteractiveSegmenter.createFromOptions(files,{baseOptions:{modelAssetPath:MODEL},outputCategoryMask:false,outputConfidenceMasks:true})
  return segmenter})()
 return segLoading
}
function startPhoto(source,name){
 mode='photo';els=[];img=source;playing=false;$s('[name=ending]').value='hold'
 const max=1100,sc=Math.min(1,max/Math.max(source.width,source.height))
 work=document.createElement('canvas');work.width=Math.round(source.width*sc);work.height=Math.round(source.height*sc);work.getContext('2d').drawImage(source,0,0,work.width,work.height)
 photoMask=new Float32Array(work.width*work.height)
 fitBox=fit(work.width,work.height,1);fitBox=coverBox(work.width,work.height)
 rebuildBackground();root.classList.add('picking');renderChips()
 status('Click each thing you want to animate'+(name?' · '+name:''));drawStill()
 getSegmenter().then(()=>status('Model ready · click each thing you want to animate')).catch(()=>status('The AI model could not load (it needs an internet connection)'))
}
function coverBox(w,h){const f=Math.max(W/w,H/h);return {f,ox:(W-w*f)/2,oy:(H-h*f)/2,w:w*f,h:h*f}}
async function pick(nx,ny){
 const seg=await getSegmenter().catch(()=>null);if(!seg)return
 status('Cutting out…')
 const res=seg.segment(work,{keypoint:{x:nx,y:ny}}),m=res.confidenceMasks[0],conf=m.getAsFloat32Array(),w=m.width,h=m.height
 // soft alpha from confidence, cropped to the object
 let x0=w,y0=h,x1=-1,y1=-1;for(let i=0;i<conf.length;i++)if(conf[i]>.5){const x=i%w,y=(i/w)|0;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
 res.close&&res.close()
 if(x1<0){status('Nothing found there, try clicking the middle of the object');return}
 const pad=4;x0=Math.max(0,x0-pad);y0=Math.max(0,y0-pad);x1=Math.min(w-1,x1+pad);y1=Math.min(h-1,y1+pad)
 const sx=work.width/w,sy=work.height/h,cw=Math.round((x1-x0+1)*sx),ch=Math.round((y1-y0+1)*sy)
 const sp=document.createElement('canvas');sp.width=cw;sp.height=ch;const c=sp.getContext('2d');c.drawImage(work,x0*sx,y0*sy,cw,ch,0,0,cw,ch)
 const id=c.getImageData(0,0,cw,ch)
 for(let y=0;y<ch;y++)for(let x=0;x<cw;x++){const mx=Math.min(w-1,Math.floor((x0*sx+x)/sx)),my=Math.min(h-1,Math.floor((y0*sy+y)/sy)),a=Math.min(1,Math.max(0,(conf[my*w+mx]-.3)/.4))
  id.data[(y*cw+x)*4+3]=Math.round(a*255);const gx=Math.round(x0*sx+x),gy=Math.round(y0*sy+y);if(gx<work.width&&gy<work.height)photoMask[gy*work.width+gx]=Math.max(photoMask[gy*work.width+gx],a)}
 c.putImageData(id,0,0)
 const b=fitBox;els.push(el(sp,b.ox+(x0*sx+cw/2)*b.f,b.oy+(y0*sy+ch/2)*b.f,cw*b.f,ch*b.f,cw*ch,els.length))
 rebuildBackground();renderChips();status(els.length+(els.length===1?' element':' elements')+' · click to add more, then press Play');drawStill()
}
// fill the holes left by the cut-outs: push-pull fill from the surrounding photo
function rebuildBackground(){
 const w=work.width,h=work.height,bg=document.createElement('canvas');bg.width=w;bg.height=h;const b=bg.getContext('2d')
 b.drawImage(work,0,0);if(els.length){const id=b.getImageData(0,0,w,h);for(let i=0;i<w*h;i++)if(photoMask[i]>.15)id.data[i*4+3]=0;b.putImageData(id,0,0)
  const holes=document.createElement('canvas');holes.width=w;holes.height=h;const hx=holes.getContext('2d');hx.drawImage(bg,0,0)
  for(const r of [3,6,12,24,48,96]){b.save();b.filter='blur('+r+'px)';b.globalCompositeOperation='destination-over';b.drawImage(holes,0,0);b.restore()}
  b.save();b.globalCompositeOperation='destination-over';b.fillStyle='#808080';b.fillRect(0,0,w,h);b.restore()
  b.drawImage(holes,0,0)}
 bgLayer=bg}
function renderChips(){const box=$s('.chips');box.innerHTML='';box.hidden=mode!=='photo';els.forEach((e,i)=>{const b=document.createElement('button');b.type='button';b.textContent='Element '+(i+1)+' ×';b.title='Remove';b.onclick=()=>{els.splice(i,1);
  photoMask.fill(0);// rebuild the mask from the remaining elements
  for(const k of els){const kx=k.sp.getContext('2d').getImageData(0,0,k.sp.width,k.sp.height).data,b2=fitBox,gx0=Math.round((k.x-k.w/2-b2.ox)/b2.f),gy0=Math.round((k.y-k.h/2-b2.oy)/b2.f)
   for(let y=0;y<k.sp.height;y++)for(let x=0;x<k.sp.width;x++){const gx=gx0+x,gy=gy0+y;if(gx>=0&&gy>=0&&gx<work.width&&gy<work.height)photoMask[gy*work.width+gx]=Math.max(photoMask[gy*work.width+gx],kx[(y*k.sp.width+x)*4+3]/255)}}
  els.forEach((k,j)=>k.i=j);rebuildBackground();renderChips();drawStill()};box.append(b)})}

// ---- motion ----
function order(){const o=opt();if(!els.length)return
 const max=Math.max(...els.map(e=>e.area)),hero=els.reduce((a,b)=>b.area>a.area?b:a),fx=hero.x,fy=hero.y
 els.forEach(e=>{e.hero=e===hero;e.size=Math.sqrt(e.area/max)})
 // stagger radiates from the hero (the focal point); the rise style reads bottom-up
 const by={rise:e=>-e.y,pixel:e=>-e.area,cinema:e=>-e.area}[o.style]||(e=>e.hero?-1:Math.hypot(e.x-fx,e.y-fy))
 els.map(e=>[e,by(e)]).sort((a,b)=>a[1]-b[1]).forEach(([e],n)=>e.n=n)
 // cap the whole reveal near 0.7 s so the group never drags; quantise to the beat when a tempo is set
 const step=Math.min(o.stagger/1000,els.length>1?.7/(els.length-1):1),beat=o.bpm?60/o.bpm/2:0
 els.forEach(e=>{let d=e.n*step;if(beat)d=Math.round(d/beat)*beat;e.delay=d
  // durations scale with size: the hero is slowest and boldest, small support elements snap
  e.dur=o.dur*(e.hero?1.25:.75+.35*e.size)})}
function enterEnd(){const o=opt();return els.length?Math.max(...els.map(e=>(e.delay||0)+(o.style==='drop'?Math.max(e.dur||o.dur,1.4):(e.dur||o.dur)))):o.dur}
const HOLD=1.1,EXIT=.45
function total(){return enterEnd()}
function clipEnd(){const o=opt();return enterEnd()+(o.ending==='exit'?HOLD+EXIT+.3:o.style==='float'?3:.8)}
// physics: fall from above, bounce on the element's own resting line, settle; rotation follows the fall
function physics(e,t){const g=2600,e0=.42,h0=H*.75+e.r*H*.3;let y=-h0,v=0,rot=(e.r2-.5)*.9,vr=(e.r3-.5)*3,tt=0,dt=1/240,land=0,hit=-1,hv=0
 while(tt<t){v+=g*dt;y+=v*dt;rot+=vr*dt;if(y>=0){y=0;if(Math.abs(v)<80){v=0;land=1}else{hit=tt;hv=Math.abs(v);v=-v*e0;vr*=-.5;land=1}}vr*=.995;rot*=y===0&&!v?.9:1;tt+=dt}
 // squash on impact, recovering over 120 ms (weight and follow-through)
 const since=hit<0?1:t-hit,squash=Math.min(.22,hv/9000)*Math.max(0,1-since/.12)
 return {dy:y,rot,height:-y,landed:land,squash}}
function pose(e,t,o){const p=enter(e,t,o);if(!p||o.ending!=='exit')return p
 // exit: ease-in, reverse stagger, shorter than the entrance (exits clear space, they don't perform)
 const ex=enterEnd()+HOLD+(els.length-1-e.n)*.03,q=Math.min(1,Math.max(0,(t-ex)/EXIT));if(q<=0)return p
 const k=exitIn(q);return {...p,y:p.y+k*28,s:p.s*(1-.08*k),a:p.a*(1-k),h:(p.h||0)}}
function enter(e,t,o){
 const f=curves[o.curve],delay=e.delay||0,dur=e.dur||o.dur,lt=t-delay,local=Math.min(1,Math.max(0,lt/dur)),k=f(local),fade=Math.min(1,local*2.4)
 const dist=Math.max(W,H)*.45,ang=e.r*Math.PI*2
 switch(o.style){
  case 'drop':{if(lt<=0)return {x:e.x,y:e.y-H,rot:0,s:1,a:0,h:H};const p=physics(e,lt);return {x:e.x,y:e.y+p.dy,rot:p.rot,s:1,a:1,h:p.height,sq:p.squash}}
  case 'cinema':return {x:e.x+(1-k)*(e.r-.5)*60,y:e.y+(1-k)*30,rot:0,s:1.08-.08*k,a:fade,z:1+(1-k)*.25,h:(1-k)*40}
  case 'assemble':{// travel on an arc, not a straight line
   const sx=e.x+Math.cos(ang)*dist,sy=e.y+Math.sin(ang)*dist,cx=(sx+e.x)/2-Math.sin(ang)*dist*.35,cy=(sy+e.y)/2+Math.cos(ang)*dist*.35,u=1-k
   return {x:u*u*sx+2*u*k*cx+k*k*e.x,y:u*u*sy+2*u*k*cy+k*k*e.y,rot:(e.r2-.5)*1.6*(1-k),s:.6+.4*k,a:fade,h:(1-k)*80}}
  case 'pop':return {x:e.x,y:e.y,rot:0,s:Math.max(0,k),a:Math.min(1,local*4),h:Math.max(0,(k-1))*120+(1-Math.min(1,local*1.5))*30}
  case 'rise':return {x:e.x,y:e.y+(1-k)*H*.35,rot:(e.r2-.5)*.4*(1-k),s:1,a:fade,h:0}
  case 'pixel':return {x:e.x,y:e.y,rot:0,s:1,a:fade,pix:k,h:0}
  case 'float':{const bob=Math.sin(t*1.6+e.r*6)*8*k,sway=Math.sin(t*1.1+e.r2*6)*.05*k;return {x:e.x+(1-k)*(e.r-.5)*80,y:e.y+bob+(1-k)*40,rot:sway,s:.85+.15*k,a:fade,h:14+bob*1.2}}
 }}
function camera(t,o){if(!o.camera)return {z:1,x:0,y:0};const T=Math.max(enterEnd(),1.2),p=Math.min(1,t/(T+.6)),k=curves.ease(p);return {z:1.14-.14*k,x:(1-k)*-26,y:(1-k)*14}}

function paintBackground(o,cam){ctx.clearRect(0,0,W,H)
 if(mode==='photo'&&bgLayer){const b=fitBox,pz=1+(cam.z-1)*.45;ctx.save();ctx.translate(W/2+cam.x*.45,H/2+cam.y*.45);ctx.scale(pz,pz);ctx.drawImage(bgLayer,b.ox-W/2,b.oy-H/2,b.w,b.h);ctx.restore();return}
 if(o.bg==='transparent')return
 const cs=getComputedStyle(root);ctx.fillStyle=o.bg==='brand'?cs.getPropertyValue('--primary').trim():o.bg==='dark'?'#0b0b0d':cs.getPropertyValue('--surface').trim();ctx.fillRect(0,0,W,H)}
function paintElement(e,p,alpha){
 ctx.save();ctx.globalAlpha=p.a*alpha;ctx.translate(p.x,p.y);ctx.rotate(p.rot);const z=p.z||1;ctx.scale(p.s*z,p.s*z);if(p.sq){ctx.translate(0,e.h/2);ctx.scale(1+p.sq*.6,1-p.sq);ctx.translate(0,-e.h/2)}
 if(p.pix!==undefined&&p.pix<1){ctx.imageSmoothingEnabled=false;const step=Math.max(1,Math.round((1-p.pix)*14)),tw=Math.max(1,Math.ceil(e.sp.width/step)),th=Math.max(1,Math.ceil(e.sp.height/step))
  const tmp=paintElement.tmp||(paintElement.tmp=document.createElement('canvas'));tmp.width=tw;tmp.height=th;const tx=tmp.getContext('2d');tx.clearRect(0,0,tw,th);tx.drawImage(e.sp,0,0,tw,th);ctx.drawImage(tmp,-e.w/2,-e.h/2,e.w,e.h);ctx.imageSmoothingEnabled=true}
 else ctx.drawImage(e.sp,-e.w/2,-e.h/2,e.w,e.h)
 ctx.restore()}
function paintShadow(e,p){const ground=e.y+e.h/2,h=Math.max(0,p.h||0),spread=1+h/260,alpha=Math.max(0,.32-h/1400)*p.a
 if(alpha<=.01)return;ctx.save();ctx.translate(p.x,ground+4);ctx.scale(spread,spread);const rw=e.w*.46,g=ctx.createRadialGradient(0,0,0,0,0,rw);g.addColorStop(0,'rgba(0,0,0,'+alpha+')');g.addColorStop(1,'rgba(0,0,0,0)')
 ctx.fillStyle=g;ctx.scale(1,.16);ctx.beginPath();ctx.arc(0,0,rw,0,Math.PI*2);ctx.fill();ctx.restore()}
function draw(t){const o=opt(),cam=camera(t,o);paintBackground(o,cam)
 ctx.save();ctx.translate(W/2+cam.x,H/2+cam.y);ctx.scale(cam.z,cam.z);ctx.translate(-W/2,-H/2)
 const list=els.map(e=>[e,pose(e,t,o)]).filter(([,p])=>p&&p.a>0&&p.s>0)
 if(o.shadow)for(const [e] of list){const lag=pose(e,t-.06,o);if(lag&&lag.a>0)paintShadow(e,lag)}
 for(const [e,p] of list){
  if(o.blur&&!reduce){const prev=pose(e,t-1/30,o),sp=Math.hypot(p.x-prev.x,p.y-prev.y);if(sp>3){const n=5;for(let i=n;i>=1;i--){const q=pose(e,t-i/150,o);if(q&&q.a>0)paintElement(e,q,.12)}}}
  paintElement(e,p,1)}
 ctx.restore()
 if(o.light){const T=Math.max(total(),1),x=((t/(T+.8))*1.6-.3)*W;if(x>-W*.3&&x<W*1.3){const g=ctx.createLinearGradient(x-160,0,x+160,0);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.5,'rgba(255,255,255,.16)');g.addColorStop(1,'rgba(255,255,255,0)');ctx.save();ctx.globalCompositeOperation='screen';ctx.fillStyle=g;ctx.fillRect(0,0,W,H);ctx.restore()}}
 if(o.vignette){const g=ctx.createRadialGradient(W/2,H/2,H*.35,W/2,H/2,H*.95);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.45)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H)}
 $s('[name=scrub]').value=Math.min(1,t/clipEnd())}
function drawStill(){order();if(mode==='photo'){const o=opt();paintBackground(o,{z:1,x:0,y:0});if(!els.length&&work){ctx.drawImage(work,fitBox.ox,fitBox.oy,fitBox.w,fitBox.h)}
  for(const e of els){ctx.save();ctx.translate(e.x,e.y);ctx.drawImage(e.sp,-e.w/2,-e.h/2,e.w,e.h);ctx.restore();ctx.save();ctx.strokeStyle=getComputedStyle(root).getPropertyValue('--focus-ring');ctx.setLineDash([6,5]);ctx.lineWidth=2;ctx.strokeRect(e.x-e.w/2,e.y-e.h/2,e.w,e.h);ctx.restore()}}
 else draw(enterEnd()+.3)}
function loop(now){if(!playing)return;const t=(now-start)/1000,end=clipEnd()
 draw(t);if(t<end)requestAnimationFrame(loop);else{playing=false;if(opt().ending==='exit')draw(enterEnd()+HOLD/2)}}
function play(){if(!els.length)return;root.classList.remove('picking');seed=7;els.forEach(e=>{e.r=rand();e.r2=rand();e.r3=rand()});order();if(reduce){draw(total()+1);return}start=performance.now();if(!playing){playing=true;requestAnimationFrame(loop)}}
function loadFlat(source,name){mode='flat';img=source;bgLayer=null;root.classList.remove('picking');els=analyseFlat(source);renderChips();status(els.length+(els.length===1?' element':' elements')+(name?' · '+name:''));play()}
function load(source,name){$s('[name=kind]').value==='photo'?startPhoto(source,name):loadFlat(source,name)}

// ---- inputs ----
const file=$s('input[type=file]'),drop=$s('.drop')
const readFile=f=>{if(!f||!/^image\//.test(f.type))return;const url=URL.createObjectURL(f),im=new Image();im.onload=()=>{load(im,f.name);URL.revokeObjectURL(url)};im.src=url}
file.addEventListener('change',()=>readFile(file.files[0]))
;['dragenter','dragover'].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.add('over')}))
;['dragleave','drop'].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.remove('over')}))
drop.addEventListener('drop',e=>readFile(e.dataTransfer.files[0]))
addEventListener('paste',e=>{const it=[...((e.clipboardData||{}).items||[])].find(i=>i.type.startsWith('image/'));if(it&&root.matches(':hover,:focus-within'))readFile(it.getAsFile())})
stage.addEventListener('click',e=>{if(mode!=='photo'||!work||playing)return;const r=stage.getBoundingClientRect(),sx=(e.clientX-r.left)/r.width*W,sy=(e.clientY-r.top)/r.height*H
 const nx=(sx-fitBox.ox)/fitBox.w,ny=(sy-fitBox.oy)/fitBox.h;if(nx<0||ny<0||nx>1||ny>1)return;pick(nx,ny)})
$s('[name=persona]').addEventListener('input',e=>{const pr=PERSONA[e.target.value];if(!pr)return
 $s('[name=curve]').value=pr.curve;$s('[name=dur]').value=pr.dur;$s('[name=stagger]').value=pr.stagger
 $s('output[for=dur]').textContent=pr.dur.toFixed(1)+' s';$s('output[for=stagger]').textContent=pr.stagger+' ms';play()})
root.querySelectorAll('select:not([name=persona]),input[type=range]:not([name=scrub]),input[type=checkbox]').forEach(c=>c.addEventListener('input',()=>{
 if(['curve','dur','stagger'].includes(c.name))$s('[name=persona]').value='custom'
 const out=$s('output[for='+c.name+']');if(out)out.textContent=c.name==='stagger'?c.value+' ms':c.name==='dur'?(+c.value).toFixed(1)+' s':c.value
 if(c.name==='kind'){root.classList.toggle('is-photo',c.value==='photo');c.value==='photo'?samplePhoto():sample();return}
 if(c.name==='colors'&&img&&mode==='flat')return loadFlat(img);if(els.length)play()}))
$s('[name=scrub]').addEventListener('input',e=>{playing=false;order();draw(+e.target.value*clipEnd())})
$s('.play').addEventListener('click',play)
$s('.sample').addEventListener('click',()=>$s('[name=kind]').value==='photo'?samplePhoto():sample())

// ---- export: record the canvas while the animation plays ----
$s('.export').addEventListener('click',async()=>{
 if(!els.length||!stage.captureStream||!window.MediaRecorder){alert('Video export needs a browser that supports MediaRecorder (Chrome, Edge or Firefox).');return}
 const btn=$s('.export'),label=btn.textContent;btn.disabled=true;btn.textContent='Recording…';playing=false;root.classList.remove('picking');order()
 const mime=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(m=>MediaRecorder.isTypeSupported(m))
 const rec=new MediaRecorder(stage.captureStream(60),{mimeType:mime,videoBitsPerSecond:8e6}),chunks=[]
 rec.ondataavailable=e=>e.data.size&&chunks.push(e.data)
 const done=new Promise(r=>rec.onstop=r);rec.start()
 const end=clipEnd()+.2,t0=performance.now()
 await new Promise(res=>{const f=now=>{const t=(now-t0)/1000;draw(t);if(t<end)requestAnimationFrame(f);else res()};requestAnimationFrame(f)})
 rec.stop();await done
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(chunks,{type:'video/webm'}));a.download='as-motion-studio.webm';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
 btn.disabled=false;btn.textContent=label})

// ---- samples ----
function sample(){const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 18 18" width="480" height="480"><path fill="#1016da" d="M0 4h4v4h2v2.5h4V13h3v3H0Z"/><path fill="#090f30" d="M16 12h-4V8h-2V5.5H6V3H3V0h13Z"/><path fill="#005aff" d="M7 7h2v2H7Z"/></svg>'
 const im=new Image();im.onload=()=>loadFlat(im,'AS mark');im.src='data:image/svg+xml,'+encodeURIComponent(svg)}
// a rendered still life to try the AI cut-out on (no download needed)
function samplePhoto(){const c=document.createElement('canvas');c.width=1100;c.height=700;const x=c.getContext('2d')
 let g=x.createLinearGradient(0,0,0,700);g.addColorStop(0,'#e9e4dc');g.addColorStop(.62,'#d8d0c4');g.addColorStop(.63,'#b9a990');g.addColorStop(1,'#8f7c62');x.fillStyle=g;x.fillRect(0,0,1100,700)
 const shadow=(cx,cy,rx)=>{const s=x.createRadialGradient(cx,cy,0,cx,cy,rx);s.addColorStop(0,'rgba(40,25,10,.45)');s.addColorStop(1,'rgba(40,25,10,0)');x.save();x.translate(cx,cy);x.scale(1,.22);x.translate(-cx,-cy);x.fillStyle=s;x.beginPath();x.arc(cx,cy,rx,0,7);x.fill();x.restore()}
 shadow(300,560,170);shadow(620,560,150);shadow(860,565,120)
 g=x.createRadialGradient(250,360,20,300,420,170);g.addColorStop(0,'#ffb4a0');g.addColorStop(.45,'#e2492f');g.addColorStop(1,'#7a1a0e');x.fillStyle=g;x.beginPath();x.arc(300,420,150,0,7);x.fill()
 x.fillStyle='#5a3b1c';x.fillRect(294,250,12,40)
 g=x.createLinearGradient(520,0,720,0);g.addColorStop(0,'#1f5f6b');g.addColorStop(.35,'#3fa3b3');g.addColorStop(1,'#123e46');x.fillStyle=g;x.beginPath();x.moveTo(530,330);x.lineTo(710,330);x.lineTo(690,555);x.quadraticCurveTo(620,575,550,555);x.closePath();x.fill()
 x.fillStyle='rgba(255,255,255,.35)';x.fillRect(560,345,14,180);x.strokeStyle='#2c7f8d';x.lineWidth=22;x.beginPath();x.arc(720,430,50,-1.2,1.2);x.stroke()
 g=x.createLinearGradient(800,0,930,0);g.addColorStop(0,'#c9a227');g.addColorStop(.4,'#f6d76b');g.addColorStop(1,'#8c6a10');x.fillStyle=g;x.beginPath();x.moveTo(820,250);x.lineTo(900,250);x.lineTo(920,560);x.lineTo(800,560);x.closePath();x.fill();x.fillStyle='#f3efe6';x.fillRect(836,210,48,44)
 const im=new Image();im.onload=()=>startPhoto(im,'sample still life');im.src=c.toDataURL('image/png')}
{const pr=PERSONA[$s('[name=persona]').value];if(pr){$s('[name=curve]').value=pr.curve;$s('[name=dur]').value=pr.dur;$s('[name=stagger]').value=pr.stagger;$s('output[for=dur]').textContent=pr.dur.toFixed(1)+' s';$s('output[for=stagger]').textContent=pr.stagger+' ms'}}
new IntersectionObserver((es,ob)=>{if(es[0].isIntersecting){sample();ob.disconnect()}},{threshold:.2}).observe(root)
window.ASStudio={load,play,pick}
})()
