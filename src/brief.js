// Start a project: a step-by-step brief for clients with no technical background.
// The answers go to the brief server, which writes the six planning documents for Abdulrahman.
;(()=>{
const root=document.getElementById('brief');if(!root)return
const BRIEF_API='https://as-design-ui-briefs.3boodi-y7ia.workers.dev/api/briefs',WA='97450955099'
const C=/*@@BRIEF-CATALOG*/{}
const box=root.querySelector('.bf'),step=root.querySelector('.bf-step'),form=root.querySelector('form'),err=root.querySelector('.bf-error')
const back=root.querySelector('.bf-back'),next=root.querySelector('.bf-next'),bar=root.querySelector('.bf-progress')
const T={
 en:{title:'Start a project',lead:'Answer a few simple questions about your idea. No technical knowledge needed: it takes about five minutes, and Abdulrahman gets everything he needs to plan and build it.',
  start:'Let’s start',next:'Next',back:'Back',send:'Send my project',sending:'Sending…',
  s0:['Tell us about your project','There are no wrong answers. Pick what feels closest, and skip what you don’t know: we will go through it together.'],
  s1:['What would you like to build?','Choose the closest one.'],plat:'Where should it work?',
  s2:['What is your idea?','Describe it as you would to a friend.'],sum:'In a few sentences, what should it do?',sumPh:'For example: I sell homemade cakes and want customers to order online and get them delivered.',prob:'What problem does it solve? How do people do this today?',probPh:'For example: orders come on WhatsApp and some get lost.',optional:'Optional',
  s3:['Who will use it?','Pick everyone who will use it.'],aud:'Who is it for?',audOther:'Anyone else?',roles:'Who uses it, and who manages it?',
  s4:['What should it be able to do?','Tick everything you would like. Not sure? Leave it: we can add it later.'],
  s5:['How should it look and feel?','This helps with the design.'],style:'Pick up to three words',color:'Do you have a brand colour?',colorYes:'Yes, this one:',colorNo:'Not yet',dark:'A dark mode as well?',darkYes:'Yes',darkNo:'No',darkEither:'I don’t mind',likes:'Websites or apps you like the look of',likesPh:'Names or links, and what you like about them',
  s6:['Size and timing','Rough answers are fine.'],users:'How many people will use it at first?',launch:'When would you like to launch?',have:'What do you already have?',budget:'Budget range',budgetPh:'For example: 5,000–10,000 QAR',
  s7:['How can we reach you?','Abdulrahman will contact you to go through your project.'],name:'Your name',biz:'Business or project name',wa:'WhatsApp number',email:'Email',loc:'City and country',extra:'Anything else we should know?',needContact:'Please add your name, and a WhatsApp number or an email.',
  s8:['Check and send','Make sure this looks right. You can go back to change anything.'],
  done:['Thank you!','Your project has been sent. Your reference number is:'],next1:'Abdulrahman reads your answers and prepares a plan.',next2:'He contacts you to go through the details.',next3:'You get a clear proposal with the timeline.',notify:'Let Abdulrahman know on WhatsApp',again:'Start another project',
  waMsg:'Hello Abdulrahman, I just sent my project brief on AS Design UI. My reference is ',failed:'Sending failed. Check your connection and try again.',kindQ:'What?',featQ:'Features',none:'—'},
 ar:{title:'ابدأ مشروعك',lead:'أجب عن أسئلة بسيطة عن فكرتك. لا تحتاج أي خبرة تقنية: تستغرق خمس دقائق تقريباً، ويحصل عبدالرحمن على كل ما يحتاجه لتخطيط مشروعك وبنائه.',
  start:'لنبدأ',next:'التالي',back:'رجوع',send:'أرسل مشروعي',sending:'جارٍ الإرسال…',
  s0:['حدّثنا عن مشروعك','لا توجد إجابات خاطئة. اختر الأقرب لك، وتجاوز ما لا تعرفه: سنراجعه معاً.'],
  s1:['ماذا تريد أن تبني؟','اختر الأقرب.'],plat:'أين يجب أن يعمل؟',
  s2:['ما فكرتك؟','صفها كما تصفها لصديق.'],sum:'في بضع جمل، ماذا يجب أن يفعل؟',sumPh:'مثال: أبيع كيكاً منزلياً وأريد أن يطلب العملاء عبر الإنترنت ويصلهم بالتوصيل.',prob:'ما المشكلة التي يحلّها؟ وكيف يتم الأمر اليوم؟',probPh:'مثال: الطلبات تصل على واتساب وبعضها يضيع.',optional:'اختياري',
  s3:['من سيستخدمه؟','اختر كل من سيستخدمه.'],aud:'لمن هو؟',audOther:'أحد آخر؟',roles:'من يستخدمه، ومن يديره؟',
  s4:['ماذا تريد أن يفعل؟','اختر كل ما تريده. لست متأكداً؟ اتركه، ويمكن إضافته لاحقاً.'],
  s5:['كيف تريد شكله وإحساسه؟','هذا يساعد في التصميم.'],style:'اختر حتى ثلاث كلمات',color:'هل لديك لون لعلامتك التجارية؟',colorYes:'نعم، هذا اللون:',colorNo:'ليس بعد',dark:'هل تريد وضعاً داكناً أيضاً؟',darkYes:'نعم',darkNo:'لا',darkEither:'لا يهم',likes:'مواقع أو تطبيقات يعجبك شكلها',likesPh:'أسماء أو روابط، وما يعجبك فيها',
  s6:['الحجم والتوقيت','الإجابات التقريبية تكفي.'],users:'كم شخصاً سيستخدمه في البداية؟',launch:'متى تريد الإطلاق؟',have:'ما الذي لديك مسبقاً؟',budget:'نطاق الميزانية',budgetPh:'مثال: 5,000–10,000 ريال',
  s7:['كيف نتواصل معك؟','سيتواصل معك عبدالرحمن لمراجعة مشروعك.'],name:'اسمك',biz:'اسم النشاط أو المشروع',wa:'رقم واتساب',email:'البريد الإلكتروني',loc:'المدينة والدولة',extra:'هل هناك شيء آخر يجب أن نعرفه؟',needContact:'أضف اسمك، ورقم واتساب أو بريداً إلكترونياً.',
  s8:['راجع وأرسل','تأكد أن كل شيء صحيح. يمكنك الرجوع لتعديل أي شيء.'],
  done:['شكراً لك!','تم إرسال مشروعك. رقمك المرجعي:'],next1:'يقرأ عبدالرحمن إجاباتك ويجهّز خطة.',next2:'يتواصل معك لمراجعة التفاصيل.',next3:'تحصل على عرض واضح مع الجدول الزمني.',notify:'أخبر عبدالرحمن على واتساب',again:'ابدأ مشروعاً آخر',
  waMsg:'مرحباً عبدالرحمن، أرسلت للتو تفاصيل مشروعي عبر AS Design UI. رقمي المرجعي ',failed:'تعذّر الإرسال. تحقق من الاتصال وحاول مرة أخرى.',kindQ:'ماذا؟',featQ:'الميزات',none:'—'}}
const blank=()=>({lang:document.documentElement.lang==='ar'?'ar':'en',contact:{},kind:'',platforms:[],idea:{audience:[]},roles:'',features:[],extra:'',look:{style:[],color:'',dark:'either',hasColor:false},scale:{have:[]}})
let A=blank(),at=0,sentId=''
try{const s=JSON.parse(localStorage.getItem('as.brief'));if(s&&s.answers){A={...A,...s.answers};at=Math.min(s.at||0,8)}}catch{}
const save=()=>{try{localStorage.setItem('as.brief',JSON.stringify({answers:A,at}))}catch{}}
const L=()=>T[A.lang],label=o=>o[A.lang]||o.en
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))
const get=(path)=>path.split('.').reduce((o,k)=>o?.[k],A)
const set=(path,v)=>{const ks=path.split('.'),last=ks.pop();let o=A;for(const k of ks)o=o[k]??=({});o[last]=v;save()}
function opts(path,map,{multi=false,chips=false,max=0,hints=false}={}){
 return '<div class="bf-opts'+(chips?' chips':'')+'" role="group">'+Object.entries(map).map(([k,o])=>{const v=get(path),on=multi?(v||[]).includes(k):v===k
  return '<button type="button" class="bf-opt" data-path="'+path+'" data-key="'+k+'"'+(multi?' data-multi data-max="'+max+'"':'')+' aria-pressed="'+on+'">'+esc(label(o))+(hints&&o.hint?'<small>'+esc(label(o.hint))+'</small>':'')+'</button>'}).join('')+'</div>'}
const field=(path,lab,{type='text',ph='',area=false,opt=false,auto=''}={})=>'<label class="bf-field">'+esc(lab)+(opt?' <small>('+esc(L().optional)+')</small>':'')+(area?'<textarea data-path="'+path+'" placeholder="'+esc(ph)+'">'+esc(get(path)||'')+'</textarea>':'<input type="'+type+'" data-path="'+path+'" value="'+esc(get(path)||'')+'" placeholder="'+esc(ph)+'"'+(auto?' autocomplete="'+auto+'"':'')+'>')+'</label>'
const head=k=>'<h3 tabindex="-1">'+esc(L()[k][0])+'</h3><p class="bf-help">'+esc(L()[k][1])+'</p>'
const q=t=>'<p class="bf-q">'+esc(t)+'</p>'
const yesNo=(path,pairs)=>'<div class="bf-opts chips" role="group">'+pairs.map(([v,t])=>'<button type="button" class="bf-opt" data-path="'+path+'" data-key="'+v+'" aria-pressed="'+(String(get(path))===v)+'">'+esc(t)+'</button>').join('')+'</div>'
const STEPS=[
 ()=>head('s0'),
 ()=>head('s1')+opts('kind',C.KINDS,{hints:true})+(A.kind==='app'||A.kind==='system'||A.kind==='unsure'?q(L().plat)+opts('platforms',C.PLATFORMS,{multi:true,chips:true}):''),
 ()=>head('s2')+field('idea.summary',L().sum,{area:true,ph:L().sumPh})+field('idea.problem',L().prob,{area:true,ph:L().probPh,opt:true}),
 ()=>head('s3')+q(L().aud)+opts('idea.audience',C.AUDIENCES,{multi:true,chips:true})+field('idea.audienceOther',L().audOther,{opt:true})+q(L().roles)+opts('roles',C.ROLES),
 ()=>head('s4')+opts('features',C.FEATURES,{multi:true}),
 ()=>head('s5')+q(L().style)+opts('look.style',C.STYLES,{multi:true,chips:true,max:3})+q(L().color)+'<div class="bf-color">'+yesNo('look.hasColor',[['true',L().colorYes],['false',L().colorNo]])+(A.look.hasColor?'<input type="color" data-path="look.color" value="'+esc(A.look.color||'#332d52')+'" aria-label="'+esc(L().color)+'">':'')+'</div>'
  +q(L().dark)+yesNo('look.dark',[['yes',L().darkYes],['no',L().darkNo],['either',L().darkEither]])+field('look.likes',L().likes,{area:true,ph:L().likesPh,opt:true}),
 ()=>head('s6')+q(L().users)+opts('scale.users',C.USERS)+q(L().launch)+opts('scale.launch',C.LAUNCH)+q(L().have)+opts('scale.have',C.HAVE,{multi:true,chips:true})+field('scale.budget',L().budget,{ph:L().budgetPh,opt:true}),
 ()=>head('s7')+field('contact.name',L().name,{auto:'name'})+field('contact.business',L().biz,{opt:true,auto:'organization'})+field('contact.whatsapp',L().wa,{type:'tel',ph:'+974 …',auto:'tel'})+field('contact.email',L().email,{type:'email',opt:true,auto:'email'})+field('contact.location',L().loc,{opt:true})+field('extra',L().extra,{area:true,opt:true}),
 ()=>{const sum=[[L().kindQ,A.kind?label(C.KINDS[A.kind]):L().none],[L().sum,A.idea.summary||L().none],[L().aud,(A.idea.audience||[]).map(k=>label(C.AUDIENCES[k])).join('، ')||L().none],[L().featQ,A.features.map(k=>label(C.FEATURES[k])).join('، ')||L().none],[L().launch,A.scale.launch?label(C.LAUNCH[A.scale.launch]):L().none],[L().name,[A.contact.name,A.contact.whatsapp||A.contact.email].filter(Boolean).join(' · ')||L().none]]
  return head('s8')+'<ul class="bf-sum">'+sum.map(([k,v])=>'<li><b>'+esc(k)+'</b>'+esc(v)+'</li>').join('')+'</ul>'},
 ()=>{const msg=L().waMsg+sentId
  return '<div class="bf-done"><h3>'+esc(L().done[0])+'</h3><p class="bf-help">'+esc(L().done[1])+'</p><div class="bf-ref">'+esc(sentId)+'</div><ol><li>'+esc(L().next1)+'</li><li>'+esc(L().next2)+'</li><li>'+esc(L().next3)+'</li></ol>'
   +'<p><a class="cta" target="_blank" rel="noopener" href="https://wa.me/'+WA+'?text='+encodeURIComponent(msg)+'">'+esc(L().notify)+'</a></p><p><button type="button" class="bf-again">'+esc(L().again)+'</button></p></div>'}]
const LAST=STEPS.length-2
function render(focus){
 box.dir=A.lang==='ar'?'rtl':'ltr';box.lang=A.lang
 root.querySelectorAll('[data-lang]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.lang===A.lang))
 root.querySelectorAll('[data-t]').forEach(e=>e.textContent=L()[e.dataset.t])
 step.innerHTML=STEPS[at]();err.hidden=true
 const pct=Math.round(at/LAST*100);bar.style.setProperty('--p',Math.min(100,pct)+'%');bar.setAttribute('aria-valuenow',Math.min(100,pct))
 back.textContent=L().back;back.hidden=at===0||at>LAST
 next.textContent=at===0?L().start:at===LAST?L().send:L().next;next.hidden=at>LAST
 step.querySelectorAll('.bf-opt').forEach(b=>b.onclick=()=>{const path=b.dataset.path,k=b.dataset.key
  if(b.hasAttribute('data-multi')){let v=[...(get(path)||[])];const max=+b.dataset.max;if(v.includes(k))v=v.filter(x=>x!==k);else{if(max&&v.length>=max)v.shift();v.push(k)};set(path,v)}
  else set(path,path==='look.hasColor'?k==='true':k)
  const y=scrollY;render();scrollTo(0,y)})
 step.querySelectorAll('[data-path]:is(input,textarea)').forEach(i=>i.oninput=()=>set(i.dataset.path,i.value))
 step.querySelector('.bf-again')?.addEventListener('click',()=>{A=blank();at=0;sentId='';save();render(true)})
 if(focus){root.querySelector('.bf-card').scrollIntoView({block:'start',behavior:'instant'});step.querySelector('h3')?.focus({preventScroll:true})}}
function valid(){if(at===7&&!(A.contact.name&&(A.contact.whatsapp||A.contact.email))){err.textContent=L().needContact;err.hidden=false;return false}return true}
back.onclick=()=>{if(at>0){at--;save();render(true)}}
form.onsubmit=async e=>{e.preventDefault();if(!valid())return
 if(at<LAST){at++;save();render(true);return}
 next.disabled=true;next.textContent=L().sending
 const body={...A,look:{...A.look,color:A.look.hasColor?A.look.color||'#332d52':''},website:form.website.value}
 try{const r=await fetch(BRIEF_API,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}),j=await r.json().catch(()=>({}))
  if(!r.ok||!j.id)throw new Error(j.error||L().failed)
  sentId=j.id;at=LAST+1;try{localStorage.removeItem('as.brief')}catch{};render(true)}
 catch(x){err.textContent=x.message&&x.message!=='Failed to fetch'?x.message:L().failed;err.hidden=false}
 finally{next.disabled=false;if(at===LAST)next.textContent=L().send}}
root.querySelectorAll('[data-lang]').forEach(b=>b.onclick=()=>{A.lang=b.dataset.lang;save();render()})
render()
})()
