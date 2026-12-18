// AS Design UI · Project brief server (Cloudflare Worker + KV).
//   POST /api/briefs            public: a client's answers → saved, returns a reference like AS-7K3Q9
//   GET  /admin                 the owner's page (asks for the ADMIN_TOKEN secret)
//   GET  /api/admin/briefs      list            (Authorization: Bearer ADMIN_TOKEN)
//   GET  /api/admin/briefs/:id  answers + the six documents
//   GET  /api/admin/briefs/:id/zip   the six documents as a .zip
//   DELETE /api/admin/briefs/:id
//   POST /api/admin/password   change the admin password (stored as a salted PBKDF2 hash)
// The documents are written from the stored answers each time they are opened, so template improvements
// apply to old briefs too.
import {generateDocs,normalise} from './docs.js'
import {ADMIN_HTML} from './admin.js'

const CORS={'access-control-allow-origin':'*','access-control-allow-methods':'GET,POST,DELETE,OPTIONS','access-control-allow-headers':'authorization,content-type'}
const json=(b,s=200)=>new Response(JSON.stringify(b),{status:s,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store',...CORS}})
const ALPHA='ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const newId=()=>'AS-'+[...crypto.getRandomValues(new Uint8Array(5))].map(b=>ALPHA[b%ALPHA.length]).join('')

// The owner's password: ADMIN_TOKEN at first; once changed on the admin page, a salted PBKDF2 hash in KV.
const same=(a,b)=>{if(a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0}
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')
async function derive(pw,salt,iter){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveBits'])
 return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode(salt),iterations:iter},k,256))}
async function authed(req,env){return checkPassword((req.headers.get('authorization')||'').replace(/^Bearer\s+/i,''),env)}
async function checkPassword(got,env){if(!got||got.length>200)return false
 const stored=await env.BRIEFS.get('admin:password','json')
 if(stored)return same(await derive(got,stored.salt,stored.iter),stored.hash)
 return !!env.ADMIN_TOKEN&&same(got,env.ADMIN_TOKEN)}
async function setPassword(req,env){let b;try{b=await req.json()}catch{return json({error:'Bad JSON'},400)}
 // the current password must be typed again: an open session alone cannot change it
 if(!await checkPassword(String(b.current||''),env))return json({error:'The current password is wrong.',field:'current'},403)
 if(String(b.current)===String(b.password))return json({error:'The new password must be different.'},400)
 const pw=String(b.password||'');if(pw.length<10)return json({error:'Use at least 10 characters.'},400);if(pw.length>200)return json({error:'Too long.'},400)
 const salt=hex(crypto.getRandomValues(new Uint8Array(16))),iter=100000
 await env.BRIEFS.put('admin:password',JSON.stringify({salt,iter,hash:await derive(pw,salt,iter),changed:new Date().toISOString()}));return json({ok:true})}

// ---------- a small store-only zip ----------
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})()
const crc32=b=>{let c=0xffffffff;for(const x of b)c=CRC[(c^x)&255]^(c>>>8);return (c^0xffffffff)>>>0}
export function zip(files){const enc=new TextEncoder(),parts=[],central=[];let off=0
 const le=(n,len)=>{const a=new Uint8Array(len);for(let i=0;i<len;i++)a[i]=(n>>>(8*i))&255;return a}
 for(const f of files){const name=enc.encode(f.name),data=enc.encode(f.body),crc=crc32(data)
  const head=[le(0x04034b50,4),le(20,2),le(0x0800,2),le(0,2),le(0,2),le(0x21,2),le(crc,4),le(data.length,4),le(data.length,4),le(name.length,2),le(0,2),name]
  central.push([le(0x02014b50,4),le(20,2),le(20,2),le(0x0800,2),le(0,2),le(0,2),le(0x21,2),le(crc,4),le(data.length,4),le(data.length,4),le(name.length,2),le(0,2),le(0,2),le(0,2),le(0,2),le(0,4),le(off,4),name])
  for(const h of head)parts.push(h);parts.push(data);off+=head.reduce((s,h)=>s+h.length,0)+data.length}
 const cd=central.flat(),cdLen=cd.reduce((s,h)=>s+h.length,0)
 const end=[le(0x06054b50,4),le(0,2),le(0,2),le(files.length,2),le(files.length,2),le(cdLen,4),le(off,4),le(0,2)]
 const all=[...parts,...cd,...end],out=new Uint8Array(all.reduce((s,a)=>s+a.length,0));let p=0;for(const a of all){out.set(a,p);p+=a.length}return out}

async function create(req,env){
 const len=+req.headers.get('content-length')||0;if(len>60000)return json({error:'Too large'},413)
 let a;try{a=await req.json()}catch{return json({error:'Bad JSON'},400)}
 if(!a||typeof a!=='object')return json({error:'Bad request'},400)
 if(a.website)return json({id:newId()}) // honeypot: bots fill the hidden field
 const n=normalise(a);if(!n.contact.name&&!n.contact.business)return json({error:'Please tell us your name.'},400)
 if(!n.contact.whatsapp&&!n.contact.email)return json({error:'Please add a WhatsApp number or an email.'},400)
 // at most 5 briefs an hour from one address
 const ip=req.headers.get('cf-connecting-ip')||'?',hour=Math.floor(Date.now()/3600000),rk='rl:'+ip+':'+hour,count=+(await env.BRIEFS.get(rk)||0)
 if(count>=5)return json({error:'Too many requests. Please try again later.'},429)
 await env.BRIEFS.put(rk,String(count+1),{expirationTtl:3700})
 const id=newId(),created=new Date().toISOString()
 await env.BRIEFS.put('brief:'+id,JSON.stringify({id,created,country:req.cf?.country||'',answers:n}),{metadata:{id,created,name:n.contact.name,business:n.contact.business,kind:n.kind,features:n.features.length}})
 return json({id})}

export default {async fetch(req,env){
 const url=new URL(req.url),path=url.pathname
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers:CORS})
 if(path==='/'||path==='/admin')return new Response(ADMIN_HTML,{headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store','x-frame-options':'DENY','referrer-policy':'no-referrer','content-security-policy':"default-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src 'self' data:"}})
 if(path==='/api/briefs'&&req.method==='POST')return create(req,env)
 if(path.startsWith('/api/admin/')){
  // at most 10 wrong passwords an hour from one address
  const ip=req.headers.get('cf-connecting-ip')||'?',fk='fail:'+ip+':'+Math.floor(Date.now()/3600000),fails=+(await env.BRIEFS.get(fk)||0)
  if(fails>=10)return json({error:'Too many wrong passwords. Try again in an hour.'},429)
  if(!await authed(req,env)){await env.BRIEFS.put(fk,String(fails+1),{expirationTtl:3700});return json({error:'Wrong password'},401)}
  if(path==='/api/admin/password'&&req.method==='POST')return setPassword(req,env)
  if(path==='/api/admin/briefs'&&req.method==='GET'){const out=[];let cursor
   do{const r=await env.BRIEFS.list({prefix:'brief:',cursor});out.push(...r.keys.map(k=>k.metadata).filter(Boolean));cursor=r.list_complete?null:r.cursor}while(cursor)
   return json(out.sort((a,b)=>b.created.localeCompare(a.created)))}
  const m=path.match(/^\/api\/admin\/briefs\/(AS-[A-Z0-9]{5})(\/zip)?$/);if(!m)return json({error:'Not found'},404)
  const key='brief:'+m[1]
  if(req.method==='DELETE'){await env.BRIEFS.delete(key);return json({ok:true})}
  const rec=await env.BRIEFS.get(key,'json');if(!rec)return json({error:'Not found'},404)
  const d=generateDocs(rec.answers)
  if(m[2]){const files=[...d.files.map(f=>({name:d.slug+'/'+f.file,body:f.body})),{name:d.slug+'/answers.json',body:JSON.stringify(rec,null,2)}]
   return new Response(zip(files),{headers:{'content-type':'application/zip','content-disposition':`attachment; filename="${m[1]}-${d.slug}.zip"`,'cache-control':'no-store',...CORS}})}
  return json({...rec,name:d.name,files:d.files})}
 return json({error:'Not found'},404)}}
