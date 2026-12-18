// AS Design UI · Motion Studio
// Drop an image; the studio splits it into elements (colour groups → connected shapes),
// animates each element with the AS motion curves, and exports the result as a WebM video.
// Everything runs in the browser: the image never leaves the visitor's device.
(()=>{
const root=document.getElementById('studio');if(!root)return
const $s=sel=>root.querySelector(sel)
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
const stage=$s('canvas'),ctx=stage.getContext('2d')
const W=960,H=600;stage.width=W;stage.height=H

// ---- curves (same as the design system) ----
function bezier(x1,y1,x2,y2){const cx=3*x1,bx=3*(x2-x1)-cx,ax=1-cx-bx,cy=3*y1,by=3*(y2-y1)-cy,ay=1-cy-by
 const X=t=>((ax*t+bx)*t+cx)*t,Y=t=>((ay*t+by)*t+cy)*t,dX=t=>(3*ax*t+2*bx)*t+cx
 return x=>{if(x<=0)return 0;if(x>=1)return 1;let t=x;for(let i=0;i<8;i++){const e=X(t)-x,d=dX(t);if(Math.abs(e)<1e-5||!d)break;t-=e/d}return Y(Math.min(1,Math.max(0,t)))}}
const curves={ease:bezier(.22,1,.36,1),back:bezier(.34,1.36,.64,1),spring:bezier(.5,1.6,.4,.9)}

// ---- state ----
let els=[],img=null,start=0,playing=false,scrub=null,seed=1
const opt=()=>({style:$s('[name=style]').value,colors:+$s('[name=colors]').value,dur:+$s('[name=dur]').value,stagger:+$s('[name=stagger]').value,bg:$s('[name=bg]').value,curve:$s('[name=curve]').value})
const rand=()=>{seed=(seed*16807)%2147483647;return seed/2147483647}

// ---- split the image into elements ----
function analyse(source){
 const o=opt(),max=420,sc=Math.min(1,max/Math.max(source.width,source.height))
 const w=Math.max(1,Math.round(source.width*sc)),h=Math.max(1,Math.round(source.height*sc))
 const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(source,0,0,w,h)
 const data=x.getImageData(0,0,w,h).data,N=w*h
 // background: transparent pixels, or the most common border colour of an opaque image
 const key=i=>(data[i*4]>>4)<<8|(data[i*4+1]>>4)<<4|(data[i*4+2]>>4),count={}
 let transparent=false
 for(let i=0;i<N;i++){if(data[i*4+3]<128){transparent=true;break}}
 let bgKey=-1
 if(!transparent){for(let i=0;i<w;i++){[i,(h-1)*w+i].forEach(p=>count[key(p)]=(count[key(p)]||0)+1)}for(let j=0;j<h;j++){[j*w,j*w+w-1].forEach(p=>count[key(p)]=(count[key(p)]||0)+1)}bgKey=+Object.entries(count).sort((a,b)=>b[1]-a[1])[0][0]}
 const bgRGB=bgKey<0?null:[((bgKey>>8)&15)*16+8,((bgKey>>4)&15)*16+8,(bgKey&15)*16+8]
 const isBg=i=>data[i*4+3]<128||(bgRGB&&Math.hypot(data[i*4]-bgRGB[0],data[i*4+1]-bgRGB[1],data[i*4+2]-bgRGB[2])<42)
 // k-means on foreground colours
 const fg=[];for(let i=0;i<N;i++)if(!isBg(i))fg.push(i)
 if(!fg.length)return []
 const K=Math.min(o.colors,fg.length);let cent=[];for(let k=0;k<K;k++){const p=fg[Math.floor((k+.5)/K*fg.length)];cent.push([data[p*4],data[p*4+1],data[p*4+2]])}
 const lab=new Int16Array(N).fill(-1)
 for(let it=0;it<8;it++){const sum=cent.map(()=>[0,0,0,0])
  for(let s=0;s<fg.length;s+=Math.max(1,fg.length>40000?3:1)){const p=fg[s];let best=0,bd=1e9;for(let k=0;k<K;k++){const d=(data[p*4]-cent[k][0])**2+(data[p*4+1]-cent[k][1])**2+(data[p*4+2]-cent[k][2])**2;if(d<bd){bd=d;best=k}}const t=sum[best];t[0]+=data[p*4];t[1]+=data[p*4+1];t[2]+=data[p*4+2];t[3]++}
  cent=cent.map((c,k)=>sum[k][3]?[sum[k][0]/sum[k][3],sum[k][1]/sum[k][3],sum[k][2]/sum[k][3]]:c)}
 for(const p of fg){let best=0,bd=1e9;for(let k=0;k<K;k++){const d=(data[p*4]-cent[k][0])**2+(data[p*4+1]-cent[k][1])**2+(data[p*4+2]-cent[k][2])**2;if(d<bd){bd=d;best=k}}lab[p]=best}
 // connected shapes inside each colour group
 const comp=new Int32Array(N).fill(-1),parts=[],stack=[]
 for(const p of fg){if(comp[p]>=0)continue;const id=parts.length,pix=[];comp[p]=id;stack.push(p)
  while(stack.length){const q=stack.pop();pix.push(q);const qx=q%w,qy=(q/w)|0
   for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=qx+dx,ny=qy+dy;if(nx<0||ny<0||nx>=w||ny>=h)continue;const n=ny*w+nx;if(comp[n]<0&&lab[n]===lab[q]){comp[n]=id;stack.push(n)}}}
  parts.push({pix,k:lab[p]})}
 // keep the meaningful shapes; fold specks into their colour group's largest shape
 parts.sort((a,b)=>b.pix.length-a.pix.length)
 const minArea=Math.max(6,fg.length*.0015),keep=parts.filter(p=>p.pix.length>=minArea).slice(0,80)
 for(const p of parts)if(!keep.includes(p)){const host=keep.find(k=>k.k===p.k)||keep[0];if(host)host.pix.push(...p.pix)}
 // each element becomes its own sprite, in original colours, placed on the stage
 const fit=Math.min((W*.78)/w,(H*.78)/h),ox=(W-w*fit)/2,oy=(H-h*fit)/2
 return keep.map((p,i)=>{let x0=w,y0=h,x1=0,y1=0;for(const q of p.pix){const qx=q%w,qy=(q/w)|0;if(qx<x0)x0=qx;if(qy<y0)y0=qy;if(qx>x1)x1=qx;if(qy>y1)y1=qy}
  const sw=x1-x0+1,sh=y1-y0+1,sp=document.createElement('canvas');sp.width=sw;sp.height=sh;const sx=sp.getContext('2d'),id=sx.createImageData(sw,sh)
  for(const q of p.pix){const qx=q%w-x0,qy=((q/w)|0)-y0,t=(qy*sw+qx)*4;id.data[t]=data[q*4];id.data[t+1]=data[q*4+1];id.data[t+2]=data[q*4+2];id.data[t+3]=data[q*4+3]}
  sx.putImageData(id,0,0)
  return {sp,x:ox+(x0+sw/2)*fit,y:oy+(y0+sh/2)*fit,w:sw*fit,h:sh*fit,area:p.pix.length,i,r:rand(),r2:rand(),r3:rand()}})
}

// ---- motion styles ----
function order(){const o=opt(),cx=W/2,cy=H/2
 const by={assemble:e=>e.x,pop:e=>Math.hypot(e.x-cx,e.y-cy),rise:e=>-e.y,float:e=>e.x,pixel:e=>-e.area}[o.style]||(e=>e.i)
 els.map(e=>[e,by(e)]).sort((a,b)=>a[1]-b[1]).forEach(([e],n)=>e.n=n)}
function total(){const o=opt();return o.dur+o.stagger/1000*Math.max(0,els.length-1)}
function pose(e,t,o){ // t in seconds since start
 const f=curves[o.curve],local=Math.min(1,Math.max(0,(t-e.n*o.stagger/1000)/o.dur)),k=f(local),fade=Math.min(1,local*2.4)
 const dist=Math.max(W,H)*.45,ang=e.r*Math.PI*2
 switch(o.style){
  case 'assemble':return {x:e.x+Math.cos(ang)*dist*(1-k),y:e.y+Math.sin(ang)*dist*(1-k),rot:(e.r2-.5)*1.6*(1-k),s:.6+.4*k,a:fade}
  case 'pop':return {x:e.x,y:e.y,rot:0,s:Math.max(0,k),a:Math.min(1,local*4)}
  case 'rise':return {x:e.x,y:e.y+(1-k)*H*.35,rot:(e.r2-.5)*.4*(1-k),s:1,a:fade}
  case 'pixel':return {x:e.x,y:e.y,rot:0,s:1,a:fade,pix:k}
  case 'float':{const bob=Math.sin(t*1.6+e.r*6)*8*k,sway=Math.sin(t*1.1+e.r2*6)*.05*k;return {x:e.x+(1-k)*(e.r-.5)*80,y:e.y+bob+(1-k)*40,rot:sway,s:.85+.15*k,a:fade}}
 }}
function background(o){ctx.clearRect(0,0,W,H);if(o.bg==='transparent')return
 const cs=getComputedStyle(root);ctx.fillStyle=o.bg==='brand'?cs.getPropertyValue('--primary').trim():o.bg==='dark'?'#0b0b0d':cs.getPropertyValue('--surface').trim();ctx.fillRect(0,0,W,H)}
function draw(t){const o=opt();background(o)
 for(const e of els){const p=pose(e,t,o);if(p.a<=0||p.s<=0)continue
  ctx.save();ctx.globalAlpha=p.a;ctx.translate(p.x,p.y);ctx.rotate(p.rot);ctx.scale(p.s,p.s)
  if(p.pix!==undefined&&p.pix<1){ctx.imageSmoothingEnabled=false;const step=Math.max(1,Math.round((1-p.pix)*14)),tw=Math.max(1,Math.ceil(e.sp.width/step)),th=Math.max(1,Math.ceil(e.sp.height/step));
   const tmp=draw.tmp||(draw.tmp=document.createElement('canvas'));tmp.width=tw;tmp.height=th;const tx=tmp.getContext('2d');tx.clearRect(0,0,tw,th);tx.drawImage(e.sp,0,0,tw,th);ctx.drawImage(tmp,-e.w/2,-e.h/2,e.w,e.h);ctx.imageSmoothingEnabled=true}
  else ctx.drawImage(e.sp,-e.w/2,-e.h/2,e.w,e.h)
  ctx.restore()}
 $s('[name=scrub]').value=Math.min(1,t/total())}
function loop(now){if(!playing)return;const t=(now-start)/1000,o=opt(),end=total()+(o.style==='float'?4:.4)
 draw(t);if(t<end||o.style==='float'&&root.dataset.loop==='1')requestAnimationFrame(loop);else playing=false}
function play(){if(!els.length)return;seed=7;els.forEach(e=>{e.r=rand();e.r2=rand()});order();if(reduce){draw(total()+1);return}start=performance.now();if(!playing){playing=true;requestAnimationFrame(loop)}}
function load(source,name){img=source;els=analyse(source);$s('.count').textContent=els.length+(els.length===1?' element':' elements')+(name?' · '+name:'');play()}

// ---- inputs ----
const file=$s('input[type=file]'),drop=$s('.drop')
const readFile=f=>{if(!f||!/^image\//.test(f.type))return;const url=URL.createObjectURL(f),im=new Image();im.onload=()=>{load(im,f.name);URL.revokeObjectURL(url)};im.src=url}
file.addEventListener('change',()=>readFile(file.files[0]))
;['dragenter','dragover'].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.add('over')}))
;['dragleave','drop'].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.remove('over')}))
drop.addEventListener('drop',e=>readFile(e.dataTransfer.files[0]))
addEventListener('paste',e=>{const it=[...(e.clipboardData||{}).items||[]].find(i=>i.type.startsWith('image/'));if(it&&root.matches(':hover,:focus-within'))readFile(it.getAsFile())})
root.querySelectorAll('select,input[type=range]:not([name=scrub])').forEach(c=>c.addEventListener('input',()=>{const out=$s('output[for='+c.name+']');if(out)out.textContent=c.name==='stagger'?c.value+' ms':c.name==='dur'?(+c.value).toFixed(1)+' s':c.value;if(c.name==='colors'&&img)load(img);else play()}))
$s('[name=scrub]').addEventListener('input',e=>{playing=false;draw(+e.target.value*total())})
$s('.play').addEventListener('click',play)
$s('.sample').addEventListener('click',()=>sample())

// ---- export: record the canvas while the animation plays ----
$s('.export').addEventListener('click',async()=>{
 if(!els.length||!stage.captureStream||!window.MediaRecorder){alert('Video export needs a browser that supports MediaRecorder (Chrome, Edge or Firefox).');return}
 const btn=$s('.export'),label=btn.textContent;btn.disabled=true;btn.textContent='Recording…'
 const mime=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(m=>MediaRecorder.isTypeSupported(m))
 const rec=new MediaRecorder(stage.captureStream(60),{mimeType:mime,videoBitsPerSecond:6e6}),chunks=[]
 rec.ondataavailable=e=>e.data.size&&chunks.push(e.data)
 const done=new Promise(r=>rec.onstop=r);rec.start()
 const o=opt(),end=total()+(o.style==='float'?3:.8),t0=performance.now()
 await new Promise(res=>{const f=now=>{const t=(now-t0)/1000;draw(t);if(t<end)requestAnimationFrame(f);else res()};requestAnimationFrame(f)})
 rec.stop();await done
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(chunks,{type:'video/webm'}));a.download='as-motion-studio.webm';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
 btn.disabled=false;btn.textContent=label})

// ---- sample: the AS mark ----
function sample(){const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 18 18" width="480" height="480"><path fill="#1016da" d="M0 4h4v4h2v2.5h4V13h3v3H0Z"/><path fill="#090f30" d="M16 12h-4V8h-2V5.5H6V3H3V0h13Z"/><path fill="#005aff" d="M7 7h2v2H7Z"/></svg>'
 const im=new Image();im.onload=()=>load(im,'AS mark');im.src='data:image/svg+xml,'+encodeURIComponent(svg)}
new IntersectionObserver((es,ob)=>{if(es[0].isIntersecting){sample();ob.disconnect()}},{threshold:.2}).observe(root)
window.ASStudio={load,play}
})()
