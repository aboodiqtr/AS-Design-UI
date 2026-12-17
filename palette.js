const steps=[50,100,200,300,400,500,600,700,800,900,950]
function rgb(hex){
 return hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
}
function lum(hex){let [r,g,b]=rgb(hex);return .2126*r+.7152*g+.0722*b}
function contrast(a,b){let x=lum(a)+.05,y=lum(b)+.05;return Math.max(x/y,y/x)}
const ink=x=>lum(x)>.17913?'#000000':'#ffffff'
function tone(L,C,h){
 let lo=0,hi=C,out
 for(let i=0;i<17;i++){
 let c=i?(lo+hi)/2:C,a=c*Math.cos(h),b=c*Math.sin(h)
 let l=(L+.3963377774*a+.2158037573*b)**3,m=(L-.1055613458*a-.0638541728*b)**3,s=(L-.0894841775*a-1.291485548*b)**3
 let v=[4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s]
 if(v.every(x=>x>=0&&x<=1)){out=v;lo=c;if(!i)break}else hi=c
 }
 return '#'+out.map(x=>Math.round(255*(x<=.0031308?12.92*x:1.055*x**(1/2.4)-.055)).toString(16).padStart(2,'0')).join('')
}
function generatePalette(hex){
 if(!/^#[a-f\d]{6}$/i.test(hex))throw Error('Expected #RRGGBB')
 let [r,g,b]=rgb(hex)
 let l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b)
 let a=1.9779984951*l-2.428592205*m+.4505937099*s,d=.0259040371*l+.7827717662*m-.808675766*s
 let C=Math.hypot(a,d),H=C<.00001?4.65:Math.atan2(d,a),power=Math.min(.215,C*(.95+.1*m))
 const scale=(h,c)=>Object.fromEntries(steps.map((k,i)=>[k,tone(.98-.083*i,c*[.12,.31,.53,.75,.94,1,.94,.8,.62,.43,.26][i],h)]))
 let brand=scale(H,power),accent=scale(H+.65,Math.max(.084,power)),gray=scale(H,.014)
 let base={brand:hex,'on-brand':ink(hex)}
 for(let [name,set] of Object.entries({brand,accent,gray}))for(let k of steps){base[name+'-'+k]=set[k];base['on-'+name+'-'+k]=ink(set[k])}
 function mode(dark){
 let t={background:gray[dark?950:50],surface:dark?gray[900]:tone(.998,.0005,H),text:gray[dark?50:950],muted:gray[dark?300:700],border:gray[dark?700:200],primary:brand[dark?400:600],'primary-hover':brand[dark?300:700],'primary-pressed':brand[dark?200:800],'primary-subtle':brand[dark?800:100],'focus-ring':brand[dark?300:700],selection:accent[dark?700:200],accent:accent[dark?400:600]}
 for(let [key,deg] of Object.entries({success:148,warning:78,error:26,info:249})){
 let h=deg*Math.PI/180;t[key]=tone(dark?.81:.46,.15,h+.085*Math.sin(H-h))
 }
 for(let [key,val] of Object.entries(t))t['on-'+key]=ink(val)
 let stop=dark?300:700
 return t
 }
 let gradients={primary:'linear-gradient(120deg,var(--brand-400) 0%,var(--brand-600) 100%)',vivid:'linear-gradient(105deg,var(--brand-500) 0%,var(--accent-500) 100%)',soft:'linear-gradient(145deg,var(--brand-50) 0%,var(--surface) 100%)',glass:'linear-gradient(135deg,color-mix(in srgb,var(--brand-400) 35%,transparent) 0%,color-mix(in srgb,var(--brand-200) 8%,transparent) 100%)',text:'linear-gradient(90deg,var(--focus-ring) 0%,var(--headline-end) 100%)'}
 for(let [k,v] of Object.entries(gradients))base['gradient-'+k]=v
 let light=mode(false),dark=mode(true)
 light['headline-end']=accent[700];dark['headline-end']=accent[300]
 return {brand,accent,gray,base,gradients,light,dark}
}
if(typeof module!='undefined')module.exports={generatePalette,contrast}
