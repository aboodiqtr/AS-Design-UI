// AS Design UI · MCP server (Cloudflare Worker, Streamable HTTP transport, stateless JSON responses).
// It is free and open. If the ACCESS_TOKEN secret is set (wrangler secret put ACCESS_TOKEN), requests must
// send it as `Authorization: Bearer <token>`; that keeps a private deployment private.
import {generatePalette,contrast} from './palette.js'
import {MOTION_CSS,MOTION_JS,PRESETS,GUIDE} from './data.js'

const SERVER={name:'as-design-ui',title:'AS Design UI',version:'1.0.0'}
const PROTOCOLS=['2025-06-18','2025-03-26','2024-11-05']

// ---------- optional access token ----------
function allowed(req,env){const want=env&&env.ACCESS_TOKEN;if(!want)return true
 const got=(req.headers.get('authorization')||'').replace(/^Bearer\s+/i,'').trim();if(got.length!==want.length)return false
 let d=0;for(let i=0;i<got.length;i++)d|=got.charCodeAt(i)^want.charCodeAt(i);return d===0}

// ---------- theme ----------
const block=(sel,obj)=>sel+' {\n'+Object.entries(obj).map(([k,v])=>'  --'+k+': '+v+';').join('\n')+'\n}'
function themeCSS(p){return block(':root',{...p.base,...p.light})+'\n'+block('[data-theme="dark"]',p.dark)+'\n'}

// ---------- motion planning (the Motion Studio's direction, as a pure function) ----------
const FEEL={soft:{f:.9,z:.95,curve:'cubic-bezier(.4,0,.2,1)'},smooth:{f:1.25,z:.82,curve:'cubic-bezier(.22,1,.36,1)'},bouncy:{f:1.55,z:.4,curve:'cubic-bezier(.34,1.36,.64,1)'},snappy:{f:2.6,z:.68,curve:'cubic-bezier(.16,1,.3,1)'}}
export function planMotion({elements=[],feel='smooth',speed=1,stagger=.55,order='hero'}){
 const fe=FEEL[feel]||FEEL.smooth,sp=Math.min(2,Math.max(.5,+speed||1)),list=elements.filter(e=>e&&e.id!==undefined).slice(0,200)
 if(!list.length)return {steps:[],total_ms:0}
 const area=e=>Math.max(1,(+e.width||1)*(+e.height||1)),max=Math.max(...list.map(area)),hero=list.reduce((a,b)=>area(b)>area(a)?b:a)
 const cx=e=>(+e.x||0)+(+e.width||0)/2,cy=e=>(+e.y||0)+(+e.height||0)/2
 const key={hero:e=>e===hero?-1:Math.hypot(cx(e)-cx(hero),cy(e)-cy(hero)),'left-to-right':e=>cx(e),'top-to-bottom':e=>cy(e),'bottom-to-top':e=>-cy(e),'largest-first':e=>-area(e)}[order]||(e=>e===hero?-1:Math.hypot(cx(e)-cx(hero),cy(e)-cy(hero)))
 const sorted=list.slice().sort((a,b)=>key(a)-key(b)),n=sorted.length
 const win=Math.min(1,Math.max(0,+stagger||0))*.9/sp,step=n>1?Math.min(.16/sp,win/(n-1)):0
 const steps=sorted.map((e,i)=>{const size=Math.sqrt(area(e)/max),f=fe.f*sp*(e===hero?.9:1+.35*(1-size)),settle=Math.min(2.4,4.6/(fe.z*2*Math.PI*f))
  return {id:e.id,role:e===hero?'hero':'support',delay_ms:Math.round(i*step*1000),duration_ms:Math.round(settle*1000),easing:fe.curve,spring:{frequency_hz:+f.toFixed(3),damping_ratio:fe.z}}})
 return {feel,hero:hero.id,steps,total_ms:Math.max(...steps.map(s=>s.delay_ms+s.duration_ms)),
  css_hint:'Give each element animation-delay: delay_ms and animation-duration: duration_ms with the easing shown. Exits: 60% of the duration with cubic-bezier(.7,0,.84,0), in reverse order.'}}

// ---------- tools ----------
const allPresets=()=>PRESETS.flatMap(c=>c.items.map(i=>({...i,category:c.category})))
const TOOLS=[
 {name:'get_theme',title:'Get a theme',description:'Generate the complete AS Design UI light and dark theme from one brand colour: brand, accent and gray scales (50–950) plus semantic roles (background, surface, text, muted, border, primary, focus-ring, accent, success, warning, error, info) with readable on-colours. Returns CSS custom properties for :root and [data-theme="dark"], or JSON.',
  inputSchema:{type:'object',properties:{brand:{type:'string',pattern:'^#[0-9a-fA-F]{6}$',description:'Brand colour as #RRGGBB, e.g. #1016da'},format:{type:'string',enum:['css','json'],default:'css'}},required:['brand'],additionalProperties:false},
  annotations:{readOnlyHint:true,idempotentHint:true,openWorldHint:false},
  run:({brand,format='css'})=>{const p=generatePalette(brand);if(format==='json')return {light:{...p.base,...p.light},dark:p.dark};return themeCSS(p)}},
 {name:'check_contrast',title:'Check contrast',description:'WCAG contrast ratio between two #RRGGBB colours, and whether it passes AA for body text (4.5:1) and large text (3:1).',
  inputSchema:{type:'object',properties:{foreground:{type:'string',pattern:'^#[0-9a-fA-F]{6}$'},background:{type:'string',pattern:'^#[0-9a-fA-F]{6}$'}},required:['foreground','background'],additionalProperties:false},
  annotations:{readOnlyHint:true,idempotentHint:true,openWorldHint:false},
  run:({foreground,background})=>{const r=contrast(foreground,background);return {ratio:+r.toFixed(2),aa_text:r>=4.5,aa_large:r>=3}}},
 {name:'list_motion_presets',title:'List motion presets',description:'List the AS Design UI motion presets by category (buttons, inputs, text, data, cards, code, pricing, brand) with a one-line description of each.',
  inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:{readOnlyHint:true,idempotentHint:true,openWorldHint:false},
  run:()=>PRESETS.map(c=>({category:c.category,title:c.title,presets:c.items.map(i=>({name:i.name,description:i.description}))}))},
 {name:'get_motion_preset',title:'Get a motion preset',description:'Get the HTML for one motion preset by name (see list_motion_presets). It needs the motion runtime from get_motion_runtime on the page once.',
  inputSchema:{type:'object',properties:{name:{type:'string',description:'Preset name, e.g. "Glow button"'}},required:['name'],additionalProperties:false},annotations:{readOnlyHint:true,idempotentHint:true,openWorldHint:false},
  run:({name})=>{const want=String(name).toLowerCase().trim(),p=allPresets().find(i=>i.name.toLowerCase()===want)||allPresets().find(i=>i.name.toLowerCase().includes(want))
   if(!p)throw new ToolError('No preset called "'+name+'". Call list_motion_presets for the names.');return {name:p.name,category:p.category,description:p.description,html:p.html,needs:'get_motion_runtime (CSS in <head>, JS before </body>) and the theme from get_theme'}}},
 {name:'get_motion_runtime',title:'Get the motion runtime',description:'The AS Design UI motion runtime: one CSS file and one JS file that power every motion preset. Include each once per page. It respects prefers-reduced-motion.',
  inputSchema:{type:'object',properties:{part:{type:'string',enum:['both','css','js'],default:'both'}},additionalProperties:false},annotations:{readOnlyHint:true,idempotentHint:true,openWorldHint:false},
  run:({part='both'})=>part==='css'?MOTION_CSS:part==='js'?MOTION_JS:{css:MOTION_CSS,js:MOTION_JS}},
 {name:'plan_motion',title:'Plan an entrance',description:'Plan a professional entrance for a group of elements with the Motion Studio\'s direction: the largest element is the hero and leads, the rest follow by distance from it (or another order), smaller elements move quicker, and the whole stagger stays under about 700 ms. Returns a delay, duration, easing and spring for each element.',
  inputSchema:{type:'object',properties:{elements:{type:'array',maxItems:200,items:{type:'object',properties:{id:{type:['string','number']},x:{type:'number'},y:{type:'number'},width:{type:'number'},height:{type:'number'}},required:['id','width','height']}},
   feel:{type:'string',enum:['soft','smooth','bouncy','snappy'],default:'smooth'},speed:{type:'number',minimum:.5,maximum:2,default:1},stagger:{type:'number',minimum:0,maximum:1,default:.55},
   order:{type:'string',enum:['hero','left-to-right','top-to-bottom','bottom-to-top','largest-first'],default:'hero'}},required:['elements'],additionalProperties:false},
  annotations:{readOnlyHint:true,idempotentHint:true,openWorldHint:false},run:a=>planMotion(a)},
 {name:'get_design_guide',title:'Get the design guide',description:'The rules for building with AS Design UI: which tokens to use, type, layout, motion and the quality floor. Read it before you build a page.',
  inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:{readOnlyHint:true,idempotentHint:true,openWorldHint:false},run:()=>GUIDE}]
class ToolError extends Error{}

// ---------- JSON-RPC ----------
const INSTRUCTIONS='AS Design UI: a one-colour design system with motion. Start with get_design_guide, then get_theme for the brand colour. Use list_motion_presets and get_motion_preset for motion, with get_motion_runtime once per page. plan_motion times an entrance for any group of elements.'
function rpc(msg){
 const {id,method,params={}}=msg||{}
 const ok=result=>({jsonrpc:'2.0',id,result}),err=(code,message)=>({jsonrpc:'2.0',id:id??null,error:{code,message}})
 if(!msg||msg.jsonrpc!=='2.0'||typeof method!=='string')return err(-32600,'Invalid request')
 if(id===undefined)return null // a notification: no reply
 switch(method){
  case 'initialize':{const v=PROTOCOLS.includes(params.protocolVersion)?params.protocolVersion:PROTOCOLS[0]
   return ok({protocolVersion:v,capabilities:{tools:{listChanged:false}},serverInfo:SERVER,instructions:INSTRUCTIONS})}
  case 'ping':return ok({})
  case 'tools/list':return ok({tools:TOOLS.map(({run,...t})=>t)})
  case 'tools/call':{const t=TOOLS.find(x=>x.name===params.name);if(!t)return err(-32602,'Unknown tool: '+params.name)
   try{const out=t.run(params.arguments||{}),text=typeof out==='string'?out:JSON.stringify(out,null,2)
    return ok({content:[{type:'text',text}],...(typeof out==='object'&&!Array.isArray(out)?{structuredContent:out}:{}),isError:false})}
   catch(e){return ok({content:[{type:'text',text:e instanceof ToolError||/Expected #RRGGBB/.test(e.message)?e.message:'The tool failed: '+e.message}],isError:true})}}
  default:return err(-32601,'Method not found: '+method)}}

const CORS={'access-control-allow-origin':'*','access-control-allow-headers':'authorization,content-type,mcp-protocol-version,mcp-session-id','access-control-allow-methods':'POST,GET,OPTIONS'}
const json=(body,status=200,extra={})=>new Response(body===null?null:JSON.stringify(body),{status,headers:{'content-type':'application/json',...CORS,...extra}})

export default {
 async fetch(req,env){
  const url=new URL(req.url)
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:CORS})
  if(url.pathname==='/'&&req.method==='GET')return new Response('AS Design UI MCP server. Connect an MCP client to /mcp.\n',{headers:{'content-type':'text/plain; charset=utf-8',...CORS}})
  if(url.pathname!=='/mcp')return json({error:'Not found'},404)
  if(req.method==='GET')return json({error:'This server does not open an event stream; send JSON-RPC with POST.'},405,{allow:'POST'})
  if(req.method!=='POST')return json({error:'Method not allowed'},405)
  if(!allowed(req,env))return json({jsonrpc:'2.0',id:null,error:{code:-32001,message:'This server needs its access token as a Bearer token.'}},401,{'www-authenticate':'Bearer realm="as-design-ui"'})
  let body;try{body=await req.json()}catch{return json({jsonrpc:'2.0',id:null,error:{code:-32700,message:'Parse error'}},400)}
  if(Array.isArray(body)){const out=body.map(rpc).filter(Boolean);return out.length?json(out):new Response(null,{status:202,headers:CORS})}
  const out=rpc(body);return out?json(out):new Response(null,{status:202,headers:CORS})}}
