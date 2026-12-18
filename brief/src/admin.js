// The owner's page: sign in with the admin password, see every brief, read the six documents,
// download them as a zip or copy them for an AI assistant. Built for a phone first.
export const ADMIN_HTML=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Project briefs · AS Design UI</title>
<style>
:root{--bg:#0c0d11;--s1:#14151b;--s2:#1c1e26;--line:#2a2d38;--text:#ecedf2;--muted:#9295a3;--accent:#a9bcff;--ink:#0a0b10;color-scheme:dark}
*{box-sizing:border-box}body{margin:0;font:15px/1.55 system-ui,-apple-system,Segoe UI,sans-serif;background:var(--bg);color:var(--text)}
header{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:10px;padding:12px 16px;background:rgba(12,13,17,.9);backdrop-filter:blur(10px);border-bottom:1px solid var(--line)}
header b{flex:1;font-size:16px}header svg{width:20px;height:20px}
button,input,a.btn{font:inherit;border-radius:12px;border:1px solid var(--line);background:var(--s2);color:var(--text);padding:10px 14px;min-height:44px;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;gap:6px}
button.primary,a.primary{background:var(--accent);color:var(--ink);border-color:transparent;font-weight:650}
input{width:100%;background:var(--s1)}
main{max-width:980px;margin:0 auto;padding:16px}
.login{max-width:380px;margin:12vh auto;display:grid;gap:12px}.login h1{font-size:24px;margin:0 0 4px}
.card{display:grid;grid-template-columns:1fr auto;gap:4px 12px;padding:14px 16px;border:1px solid var(--line);border-radius:16px;background:var(--s1);margin-bottom:10px;cursor:pointer;text-align:start;width:100%}
.card:hover{border-color:#41455499}.card small,.muted{color:var(--muted)}.card .id{font:12px ui-monospace,Menlo,monospace;color:var(--accent)}
.pill{display:inline-block;padding:2px 9px;border-radius:99px;background:var(--s2);font-size:12px;color:var(--muted);margin-inline-end:4px}
.tabs{display:flex;gap:6px;overflow:auto;padding:4px 0 10px;scrollbar-width:none}.tabs button{white-space:nowrap}.tabs button[aria-pressed=true]{background:var(--accent);color:var(--ink);border-color:transparent}
.actions{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 16px}
.doc{background:var(--s1);border:1px solid var(--line);border-radius:18px;padding:18px 20px;overflow:auto}
.doc h1{font-size:22px;margin:0 0 14px}.doc h2{font-size:17px;margin:22px 0 8px;color:var(--accent)}.doc h3{font-size:15px;margin:16px 0 6px}
.doc table{border-collapse:collapse;width:100%;font-size:13.5px;margin:8px 0}.doc td,.doc th{border:1px solid var(--line);padding:6px 8px;text-align:start;vertical-align:top}
.doc pre{background:#08090c;border:1px solid var(--line);border-radius:12px;padding:12px;overflow:auto;font:12.5px/1.5 ui-monospace,Menlo,monospace}
.doc code{font:13px ui-monospace,Menlo,monospace;background:var(--s2);padding:1px 5px;border-radius:6px}.doc pre code{background:none;padding:0}
.doc blockquote{margin:8px 0;padding:6px 12px;border-inline-start:3px solid var(--accent);color:#cfd1da;background:var(--s2);border-radius:0 10px 10px 0}
.doc ul,.doc ol{padding-inline-start:22px}.doc li{margin:3px 0}
.contact{display:grid;gap:4px;padding:14px 16px;border:1px solid var(--line);border-radius:16px;background:var(--s1)}
#toast{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);background:var(--accent);color:var(--ink);padding:10px 16px;border-radius:12px;font-weight:600}
.empty{padding:40px 16px;text-align:center;color:var(--muted)}
</style>
<header><svg viewBox="-1 -1 18 18" aria-hidden="true"><path fill="#1016da" d="M0 4h4v4h2v2.5h4V13h3v3H0Z"/><path fill="#c9d2ff" d="M16 12h-4V8h-2V5.5H6V3H3V0h13Z"/><path fill="#5b8cff" d="M7 7h2v2H7Z"/></svg><b>Project briefs</b><button id="pw" hidden>Password</button><button id="out" hidden>Sign out</button></header>
<main id="app"></main><div id="toast" hidden role="status"></div>
<script>
const app=document.getElementById('app'),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
let token=sessionStorage.getItem('as.admin')||''
const toast=t=>{const e=document.getElementById('toast');e.textContent=t;e.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>e.hidden=true,2200)}
async function api(path,opt={}){const r=await fetch(path,{...opt,headers:{authorization:'Bearer '+token,...(opt.headers||{})}});if(r.status===429){login('Too many wrong passwords. Try again in an hour.');throw 0}if(r.status===401){token='';sessionStorage.removeItem('as.admin');login('Wrong password');throw 0}return r}
function md(src){const lines=src.split('\\n'),out=[];let i=0
 const inline=s=>esc(s).replace(/\`([^\`]+)\`/g,'<code>$1</code>').replace(/\\*\\*([^*]+)\\*\\*/g,'<b>$1</b>').replace(/_([^_]+)_/g,'<i>$1</i>')
 while(i<lines.length){const l=lines[i]
  if(l.startsWith('\`\`\`')){const buf=[];i++;while(i<lines.length&&!lines[i].startsWith('\`\`\`'))buf.push(lines[i++]);i++;out.push('<pre><code>'+esc(buf.join('\\n'))+'</code></pre>');continue}
  if(/^#{1,3} /.test(l)){const n=l.match(/^#+/)[0].length;out.push('<h'+n+'>'+inline(l.slice(n+1))+'</h'+n+'>');i++;continue}
  if(l.startsWith('|')){const rows=[];while(i<lines.length&&lines[i].startsWith('|'))rows.push(lines[i++]);const cells=r=>r.split('|').slice(1,-1).map(c=>c.trim())
   out.push('<table><tr>'+cells(rows[0]).map(c=>'<th>'+inline(c)+'</th>').join('')+'</tr>'+rows.slice(2).map(r=>'<tr>'+cells(r).map(c=>'<td>'+inline(c)+'</td>').join('')+'</tr>').join('')+'</table>');continue}
  if(l.startsWith('> ')){const buf=[];while(i<lines.length&&lines[i].startsWith('> '))buf.push(inline(lines[i++].slice(2)));out.push('<blockquote>'+buf.join('<br>')+'</blockquote>');continue}
  if(/^- /.test(l)){const buf=[];while(i<lines.length&&/^- /.test(lines[i]))buf.push('<li>'+inline(lines[i++].slice(2))+'</li>');out.push('<ul>'+buf.join('')+'</ul>');continue}
  if(/^\\d+\\. /.test(l)){const buf=[];while(i<lines.length&&/^\\d+\\. /.test(lines[i]))buf.push('<li>'+inline(lines[i++].replace(/^\\d+\\. /,''))+'</li>');out.push('<ol>'+buf.join('')+'</ol>');continue}
  if(l.trim())out.push('<p>'+inline(l)+'</p>');i++}
 return out.join('')}
function login(msg){document.getElementById('out').hidden=true;document.getElementById('pw').hidden=true
 app.innerHTML='<form class="login"><h1>Project briefs</h1><p class="muted">Requests your clients send from the AS Design UI site.</p>'+(msg?'<p style="color:#ffa69b">'+esc(msg)+'</p>':'')+'<input type="password" autocomplete="current-password" placeholder="Admin password" aria-label="Admin password" required><button class="primary">Sign in</button></form>'
 app.querySelector('form').onsubmit=e=>{e.preventDefault();token=app.querySelector('input').value.trim();sessionStorage.setItem('as.admin',token);list()}}
const KIND={website:'Website',store:'Online store',app:'Mobile app',system:'System',unsure:'Not sure'}
async function list(){document.getElementById('out').hidden=false;document.getElementById('pw').hidden=false;app.innerHTML='<p class="muted">Loading…</p>'
 const items=await (await api('/api/admin/briefs')).json()
 app.innerHTML='<p class="muted">'+items.length+(items.length===1?' brief':' briefs')+'</p>'+(items.length?'':'<div class="empty">No briefs yet. Share the "Start a project" page with your clients.</div>')
 for(const b of items){const c=document.createElement('button');c.className='card';c.innerHTML='<b>'+esc(b.business||b.name)+'</b><span class="id">'+esc(b.id)+'</span><small>'+esc(b.name&&b.business?b.name+' · ':'')+'<span class="pill">'+esc(KIND[b.kind]||b.kind)+'</span>'+b.features+' features</small><small>'+new Date(b.created).toLocaleDateString()+'</small>';c.onclick=()=>open(b.id);app.append(c)}}
async function open(id){app.innerHTML='<p class="muted">Loading…</p>'
 const r=await (await api('/api/admin/briefs/'+id)).json(),c=r.answers.contact
 const wa=c.whatsapp?'https://wa.me/'+c.whatsapp.replace(/[^0-9]/g,''):''
 app.innerHTML='<button id="back">← All briefs</button><h1 style="font-size:24px;margin:16px 0 4px">'+esc(r.name)+'</h1><p class="muted" style="margin:0 0 12px">'+esc(r.id)+' · '+new Date(r.created).toLocaleString()+(r.country?' · '+esc(r.country):'')+'</p>'
  +'<div class="contact"><b>'+esc(c.name||'—')+'</b>'+(c.whatsapp?'<span>WhatsApp: '+esc(c.whatsapp)+'</span>':'')+(c.email?'<span>Email: '+esc(c.email)+'</span>':'')+(c.location?'<span class="muted">'+esc(c.location)+'</span>':'')+'</div>'
  +'<div class="actions">'+(wa?'<a class="btn primary" target="_blank" rel="noopener" href="'+wa+'?text='+encodeURIComponent('Hello '+(c.name||'')+', thank you for your project brief ('+r.id+').')+'">Reply on WhatsApp</a>':'')+'<a class="btn" href="#" id="zip">Download .zip</a><button id="copyAll">Copy all for AI</button><button id="copyOne">Copy this document</button><button id="del">Delete</button></div>'
  +'<div class="tabs" role="tablist"></div><article class="doc"></article>'
 const tabs=app.querySelector('.tabs'),doc=app.querySelector('.doc');let cur=0
 const show=i=>{cur=i;doc.innerHTML=md(r.files[i].body);tabs.querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',j===i))}
 r.files.forEach((f,i)=>{const b=document.createElement('button');b.textContent=(i+1)+'. '+f.title;b.onclick=()=>show(i);tabs.append(b)});show(0)
 const copy=async t=>{try{await navigator.clipboard.writeText(t);toast('Copied')}catch{toast('Copy failed')}}
 app.querySelector('#back').onclick=list
 app.querySelector('#copyOne').onclick=()=>copy(r.files[cur].body)
 app.querySelector('#copyAll').onclick=()=>copy('These are the six planning documents for a client project. Build it following them.\\n\\n'+r.files.map(f=>f.body).join('\\n\\n---\\n\\n'))
 app.querySelector('#zip').onclick=async e=>{e.preventDefault();const blob=await (await api('/api/admin/briefs/'+id+'/zip')).blob(),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=id+'.zip';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}
 app.querySelector('#del').onclick=async()=>{if(!confirm('Delete brief '+id+'? This cannot be undone.'))return;await api('/api/admin/briefs/'+id,{method:'DELETE'});toast('Deleted');list()}
 scrollTo(0,0)}
function changePw(){app.innerHTML='<button id="back">← All briefs</button><form class="login" style="margin-top:6vh"><h1>Change password</h1><p class="muted">At least 10 characters. A few random words are easy to remember and hard to guess.</p><input type="password" name="c" autocomplete="current-password" placeholder="Current password" aria-label="Current password" required><input type="password" name="a" autocomplete="new-password" placeholder="New password" aria-label="New password" required minlength="10"><input type="password" name="b" autocomplete="new-password" placeholder="Repeat the new password" aria-label="Repeat the new password" required><p class="err" style="color:#ffa69b;margin:0" hidden></p><button class="primary">Save the new password</button></form>'
 app.querySelector('#back').onclick=list;const f=app.querySelector('form'),err=f.querySelector('.err')
 f.onsubmit=async e=>{e.preventDefault();const c=f.c.value,a=f.a.value,b=f.b.value;err.hidden=true
  if(a.length<10){err.textContent='Use at least 10 characters.';err.hidden=false;return}if(a!==b){err.textContent='The two passwords are different.';err.hidden=false;return}
  const r=await api('/api/admin/password',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({current:c,password:a})});const j=await r.json()
  if(!r.ok){err.textContent=j.error||'Could not save.';err.hidden=false;if(j.field==='current'){f.c.value='';f.c.focus()}return}
  token=a;sessionStorage.setItem('as.admin',token);toast('Password changed');list()}}
document.getElementById('pw').onclick=changePw
document.getElementById('out').onclick=()=>{sessionStorage.removeItem('as.admin');token='';login()}
token?list().catch(()=>{}):login()
</script></html>`
