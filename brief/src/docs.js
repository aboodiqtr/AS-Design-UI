// Turns a client's answers into the six documents a developer needs to start building:
// product requirements, technical requirements, app flow, design brief, backend schema and implementation plan.
// Rule-based: every line follows from an answer, and anything the client did not know is listed as an open question.
import {KINDS,PLATFORMS,AUDIENCES,ROLES,FEATURES,STYLES,USERS,LAUNCH,HAVE} from './catalog.js'
import {generatePalette,contrast} from './palette.js'

const en=(map,k)=>map[k]?map[k].en:k
const list=a=>a.filter(Boolean).map(x=>'- '+x).join('\n')
const cap=s=>s?s[0].toUpperCase()+s.slice(1):s
const clean=s=>String(s||'').replace(/\r/g,'').trim()
const quote=s=>clean(s)?clean(s).split('\n').map(l=>'> '+l).join('\n'):'> _Not given._'
const slug=s=>clean(s).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'project'

// ---------- normalise answers ----------
export function normalise(a={}){
 const pick=(v,map,d)=>map[v]?v:d,arr=(v,map)=>Array.isArray(v)?[...new Set(v.filter(x=>map[x]))]:[]
 const n={
  lang:a.lang==='ar'?'ar':'en',
  contact:{name:clean(a.contact?.name).slice(0,120),business:clean(a.contact?.business).slice(0,120),whatsapp:clean(a.contact?.whatsapp).slice(0,40),email:clean(a.contact?.email).slice(0,160),location:clean(a.contact?.location).slice(0,120)},
  kind:pick(a.kind,KINDS,'unsure'),platforms:arr(a.platforms,PLATFORMS),
  idea:{summary:clean(a.idea?.summary).slice(0,3000),problem:clean(a.idea?.problem).slice(0,3000),audience:arr(a.idea?.audience,AUDIENCES),audienceOther:clean(a.idea?.audienceOther).slice(0,300)},
  roles:pick(a.roles,ROLES,'admin'),features:arr(a.features,FEATURES),extra:clean(a.extra).slice(0,3000),
  look:{style:arr(a.look?.style,STYLES),color:/^#[0-9a-f]{6}$/i.test(a.look?.color||'')?a.look.color.toLowerCase():'',likes:clean(a.look?.likes).slice(0,1500),dark:['yes','no','either'].includes(a.look?.dark)?a.look.dark:'either'},
  scale:{users:pick(a.scale?.users,USERS,'start'),launch:pick(a.scale?.launch,LAUNCH,'flex'),budget:clean(a.scale?.budget).slice(0,120),have:arr(a.scale?.have,HAVE)}}
 // sensible implications the client should not have to know about
 if(n.kind==='store'){for(const f of ['catalog','cart','payments'])if(!n.features.includes(f))n.features.push(f)}
 if(n.features.includes('cart')&&!n.features.includes('catalog'))n.features.push('catalog')
 if(['cart','booking','chat','subscriptions','reviews'].some(f=>n.features.includes(f))&&!n.features.includes('accounts'))n.features.push('accounts')
 if(n.roles!=='single'&&!n.features.includes('dashboard'))n.features.push('dashboard')
 if(n.kind==='app'&&!n.platforms.length)n.platforms=['ios','android']
 if(n.kind!=='app'&&!n.platforms.length)n.platforms=['web']
 const ord=Object.keys(FEATURES);n.features.sort((a,b)=>ord.indexOf(a)-ord.indexOf(b))
 return n}

// ---------- shared facts ----------
function facts(n){
 const name=n.contact.business||n.contact.name||'The project',has=f=>n.features.includes(f)
 const mobile=n.platforms.some(p=>p!=='web'),web=n.platforms.includes('web')||!mobile
 const arabic=has('multilang')||/ar/.test(n.lang)
 const roleList={single:['Visitor'],admin:['Customer','Owner (admin)'],staff:['Customer','Staff','Owner (admin)'],vendors:['Customer','Vendor','Owner (admin)']}[n.roles]
 if(!has('accounts')&&n.roles!=='single')roleList.unshift('Visitor')
 const weeks=n.features.reduce((s,f)=>s+(FEATURES[f].weeks||0),0)
 const size=weeks<=3?'small':weeks<=8?'medium':'large'
 return {name,has,mobile,web,arabic,roleList,weeks,size}}
const unknowns=(n)=>{const q=[]
 if(n.kind==='unsure')q.push('What form should it take: website, web app, mobile app or a mix? Decide in the first call.')
 if(!n.idea.summary)q.push('The client has not described the idea in their own words yet.')
 if(!n.idea.problem)q.push('Which problem does it solve, and how do people handle it today?')
 if(n.features.includes('payments'))q.push('Which payment gateway is available in the client’s country (for example Tap Payments or SkipCash in Qatar, Stripe where supported), and who owns the merchant account?')
 if(n.features.includes('delivery'))q.push('Who delivers: the business’s own drivers or a delivery company? Fixed or distance-based fees?')
 if(n.features.includes('booking'))q.push('Opening hours, slot length, buffer between bookings, cancellation rules?')
 if(n.features.includes('notifications'))q.push('Which events notify whom, and by which channel (push, SMS, email, WhatsApp)?')
 if(n.features.includes('ai'))q.push('What exactly should the AI do, and which content may it use? Agree a monthly usage budget.')
 if(n.features.includes('subscriptions'))q.push('Plans, prices, billing period and trial?')
 if(!n.look.color)q.push('Brand colour: the client has none yet. Propose one in the design phase.')
 if(!n.scale.have.includes('logo'))q.push('Logo: the client has none. Include logo design or ask them to provide one.')
 if(!n.scale.have.includes('content'))q.push('Content (texts, photos, product data) is not ready. Agree who writes it and by when.')
 if(!n.scale.have.includes('domain'))q.push('Domain name: none yet. Register one in the client’s name.')
 if(n.scale.have.includes('existing'))q.push('Existing site or system: what data must be migrated, and what must keep working during the switch?')
 if(!n.scale.budget)q.push('Budget range was not given.')
 return q}

// ---------- 1. Product requirements ----------
function prd(n,F){
 const has=F.has,roles=F.roleList
 const stories=n.features.flatMap(f=>FEATURES[f].stories.map(s=>({f,s})))
 const who=f=>FEATURES[f].admin?'owner':roles.includes('Customer')?'customer':'visitor'
 let i=0
 return `# Product Requirements: ${F.name}

## 1. Overview
**What it is:** ${en(KINDS,n.kind)} (${n.platforms.map(p=>({web:'web',ios:'iOS',android:'Android'})[p]).join(', ')}).
**Client:** ${n.contact.name||'—'}${n.contact.business?' · '+n.contact.business:''}${n.contact.location?' · '+n.contact.location:''}

In the client’s words:
${quote(n.idea.summary)}

## 2. Problem
${quote(n.idea.problem)}

## 3. Goals
${list([
 n.kind==='store'&&'Let customers browse, buy and pay online without contacting the business.',
 has('booking')&&'Replace manual booking with self-service booking and fewer no-shows.',
 has('dashboard')&&'Give the owner one place to manage everything without a developer.',
 has('content')&&'Let the owner update pages and news without a developer.',
 n.kind==='website'&&'Present the business clearly and turn visitors into enquiries.',
 n.kind==='system'&&'Replace spreadsheets and paperwork with one shared system.',
 has('reports')&&'Show the numbers that matter at a glance.',
 'Work well on phones first, in '+(F.arabic?'Arabic (right to left) and English':'the client’s language')+'.'])}

## 4. Audience
${list(n.idea.audience.map(k=>en(AUDIENCES,k)).concat(n.idea.audienceOther?[n.idea.audienceOther]:[]))||'- Not specified yet.'}
Expected size: **${en(USERS,n.scale.users)}**.

## 5. Roles
${list(roles.map(r=>'**'+r+'**'+({Visitor:': browses without an account.',Customer:': has an account and uses the main features.',Staff:': handles day-to-day work with limited permissions.',Vendor:': manages their own listings, orders or bookings.','Owner (admin)':': manages everything, including users and settings.'}[r]||'')))}

## 6. Features and user stories
${n.features.map(f=>`### ${cap(FEATURES[f].en)}\n`+FEATURES[f].stories.map(s=>`- **US-${++i}** As ${/^[aeiou]/i.test(who(f))?'an':'a'} ${who(f)}, I can ${s}.`).join('\n')).join('\n\n')||'_No features chosen yet._'}
${n.extra?'\n### Also requested by the client\n'+quote(n.extra)+'\n':''}
## 7. Functional requirements
${n.features.map((f,k)=>`- **FR-${k+1}** ${cap(FEATURES[f].en)}: ${FEATURES[f].stories.join('; ')}.`).join('\n')}

## 8. Non-functional requirements
${list(['Mobile first; works on current iPhone, Android, Chrome, Safari and Edge.',
 F.arabic&&'Full Arabic support: right-to-left layout, Arabic fonts and numbers, every text translatable.',
 'Pages load in under 2.5 seconds on a 4G connection.',
 'Accessible: readable contrast (WCAG AA), keyboard access, touch targets of at least 44 px.',
 has('accounts')&&'Passwords hashed; personal data protected and deletable on request.',
 has('payments')&&'Card data never touches our servers: the payment gateway handles it (PCI DSS).',
 'Daily backups of the database.'])}

## 9. Out of scope (first release)
${list([n.kind!=='app'&&!F.mobile&&'Native mobile apps.',!has('ai')&&'AI features.',!has('chat')&&'In-app chat.','Anything not listed above, unless agreed in writing.'])}

## 10. Success measures
${list([n.kind==='store'&&'Online orders per week and checkout completion rate.',has('booking')&&'Share of bookings made online.',n.kind==='website'&&'Enquiries per month from the site.','Client can manage day-to-day changes without help.','No critical bugs in the first month after launch.'])}

## 11. Open questions
${list(unknowns(n))||'- None.'}
`}

// ---------- 2. Technical requirements ----------
function trd(n,F){
 const has=F.has,needsBackend=n.roles!=='single'||n.features.some(f=>!['content','forms','search','multilang','integrations'].includes(f))
 const front=n.kind==='website'&&!needsBackend?'Astro (static, very fast) with a headless CMS for editable content':'React with Next.js and TypeScript'
 const integrations=n.features.map(f=>FEATURES[f].integration).filter(Boolean)
 const scale={start:'one small server',hundreds:'one server with a managed database',thousands:'a managed database, caching and a CDN',large:'horizontal scaling, a CDN, caching, a queue for background jobs and load testing'}[n.scale.users]
 return `# Technical Requirements: ${F.name}

## 1. Architecture
${list([
 F.web&&`**Web front end:** ${front}. Server-side rendering for SEO where pages are public.`,
 F.mobile&&`**Mobile app:** Flutter, one codebase for ${n.platforms.filter(p=>p!=='web').map(p=>en(PLATFORMS,p)).join(' and ')}.`,
 needsBackend?'**Back end:** ASP.NET Core Web API (C#) with Entity Framework Core.':'**Back end:** none needed: forms go to a serverless function (Cloudflare Workers).',
 needsBackend&&'**Database:** PostgreSQL (managed).',
 has('uploads')&&'**Files:** S3-compatible object storage (Cloudflare R2), served through a CDN.',
 has('content')&&'**Content:** editable through the admin dashboard or a headless CMS.',
 '**Design system:** AS Design UI tokens (see the design brief).'])}

\`\`\`mermaid
flowchart LR
  ${F.web?'W[Web app] --> A':''}${F.mobile?'\n  M[Flutter app] --> A':''}
  A[${needsBackend?'ASP.NET Core API':'Cloudflare Worker'}] --> D[(${needsBackend?'PostgreSQL':'Email / storage'})]
${integrations.map((x,i)=>`  A --> I${i}[${x.replace(/[()]/g,'')}]`).join('\n')}
\`\`\`

## 2. Hosting and environments
${list(['**Environments:** development, staging (for the client to test) and production.',
 F.web&&'**Web:** Vercel or Cloudflare Pages, with HTTPS and a CDN.',
 needsBackend&&'**API and database:** a container host (Azure App Service, Railway or a VPS with Docker) plus managed PostgreSQL.',
 F.mobile&&'**Stores:** Apple App Store and Google Play under the client’s developer accounts.',
 `**Expected load:** ${en(USERS,n.scale.users)}: plan for ${scale}.`])}

## 3. Authentication and permissions
${has('accounts')||n.roles!=='single'?list(['Email or phone with password; optional sign in with Google and Apple.','JWT access tokens with refresh tokens; sessions can be revoked.','Role-based access: '+F.roleList.join(', ')+'.','Rate limiting on login and password reset.']):'- No accounts in the first release.'}

## 4. Integrations
${list(integrations)||'- None required.'}
${has('payments')?'- Payments: use the gateway’s hosted checkout or SDK; confirm payment status with signed webhooks, never from the browser.':''}

## 5. Security and privacy
${list(['HTTPS everywhere; HSTS.','Input validation on the server; parameterised queries (EF Core).','Secrets in environment variables, never in code.','Personal data minimised; a way to export or delete a user’s data.','Audit log of admin actions.',has('uploads')&&'Uploaded files checked for type and size; private files served with signed URLs.'])}

## 6. Quality
${list(['Automated tests for business rules and the API; end-to-end tests for the main flows.','Error tracking (Sentry) and uptime monitoring.','Accessibility: WCAG 2.1 AA.',F.arabic&&'Right-to-left layout tested on every screen.','Performance budget: Largest Contentful Paint under 2.5 s on mobile.'])}

## 7. Analytics
- Privacy-friendly analytics (Plausible or Google Analytics with consent) for visits and key actions.
`}

// ---------- 3. App flow ----------
function flow(n,F){
 const has=F.has,screens=[...new Set(['Home',...n.features.flatMap(f=>FEATURES[f].screens)])]
 const pub=screens.filter(s=>!/Admin|Manage|Settings|Reports/.test(s)),admin=screens.filter(s=>/Admin|Manage|Settings|Reports/.test(s))
 const flows=[]
 if(has('accounts'))flows.push(['Sign up and log in',['Open the app or site','Tap **Sign up**','Enter name, email or phone and a password','Confirm the code sent by email or SMS','Land on Home, signed in']])
 if(has('catalog'))flows.push(['Find a product or service',['Home','Pick a category'+(has('search')?' or search':''),'Open the details','See price, photos'+(has('reviews')?' and reviews':'')]])
 if(has('cart'))flows.push(['Buy',['Add to cart','Open the cart, change quantities','Checkout'+(has('delivery')?': choose a delivery address':''),has('payments')?'Pay on the payment page':'Confirm the order','See the confirmation; receive a receipt','Follow the order in **My orders**'].filter(Boolean)])
 if(has('booking'))flows.push(['Book',['Choose a service','Pick a day and a free time','Confirm'+(has('payments')?' and pay':''),'Get a confirmation'+(has('notifications')?' and a reminder before the time':''),'Reschedule or cancel from **My bookings**']])
 if(has('chat'))flows.push(['Message',['Open **Conversations**','Pick or start a conversation','Send a message; the other side sees it live']])
 if(has('subscriptions'))flows.push(['Subscribe',['Open **Plans**','Choose a plan','Pay','Manage or cancel in **My subscription**']])
 if(has('forms'))flows.push(['Get in touch',['Open **Contact**','Fill in the form','See a thank-you message; the owner gets notified']])
 if(has('dashboard'))flows.push(['Owner manages the business',['Log in as owner','Dashboard shows today’s activity','Open a section (records, users, content)','Add, edit or remove; changes are logged',has('reports')?'Open **Reports** to see trends':null].filter(Boolean)])
 const id=s=>s.replace(/[^A-Za-z]/g,'')
 return `# App Flow: ${F.name}

## 1. Screens
**${F.roleList.filter(r=>r!=='Owner (admin)').join(' / ')||'Visitor'}:**
${list(pub)}
${admin.length?'\n**Owner (admin):**\n'+list(admin):''}

## 2. Navigation map
\`\`\`mermaid
flowchart TD
${pub.filter(s=>s!=='Home').map(s=>`  Home --> ${id(s)}["${s}"]`).join('\n')}
${admin.length?'  Home -. owner .-> '+id(admin[0])+'["'+admin[0]+'"]\n'+admin.slice(1).map(s=>`  ${id(admin[0])} --> ${id(s)}["${s}"]`).join('\n'):''}
\`\`\`

## 3. Main flows
${flows.map(([t,steps],k)=>`### ${k+1}. ${t}\n`+steps.map((s,j)=>`${j+1}. ${s}`).join('\n')).join('\n\n')||'_Only browsing pages in the first release._'}

## 4. States every screen needs
- Loading, empty (with a helpful next step), error (with retry) and success.
${F.mobile?'- Offline message in the app.':''}${F.arabic?'\n- Arabic (right to left) and English versions.':''}
`}

// ---------- 4. Design brief ----------
function design(n,F){
 const color=n.look.color||'#332d52',p=generatePalette(color),l=p.light,d=p.dark
 const row=(k)=>`| ${k} | \`${l[k]}\` | \`${d[k]}\` |`
 const styles=n.look.style.map(s=>en(STYLES,s))
 return `# Design Brief: ${F.name}

## 1. Feeling
${styles.length?'The client wants it to feel: **'+styles.join(', ')+'**.':'The client did not pick a style: propose two directions.'}
${n.look.likes?'\nSites or apps the client likes:\n'+quote(n.look.likes):''}

## 2. Colour
${n.look.color?'Brand colour from the client: **'+color+'**.':'No brand colour yet; this brief uses AS Design UI’s default **#332d52** as a placeholder.'}
Generated with AS Design UI (one colour → full light and dark theme):

| Role | Light | Dark |
|---|---|---|
${['background','surface','text','muted','border','primary','accent','success','warning','error'].map(row).join('\n')}

Button text on primary: contrast **${contrast(l.primary,l['on-primary']).toFixed(2)} : 1** (light), **${contrast(d.primary,d['on-primary']).toFixed(2)} : 1** (dark).
Dark mode: ${{yes:'**wanted**: ship both modes.',no:'not wanted: light only.',either:'optional: build the tokens for both, launch with light.'}[n.look.dark]}
Get the full CSS: AS Design UI Theme Studio, or the MCP tool \`get_theme\` with ${color}.

## 3. Type
${list(['Latin: **Geist** (headings 600, body 400).',F.arabic&&'Arabic: **IBM Plex Sans Arabic**; right-to-left layout, no letter spacing, mirrored arrows.','Body 16–17 px, line height 1.5; headings tight (−0.03 em).'])}

## 4. Components
${list(['Pill buttons (primary, secondary, ghost) with hover, pressed and focus states.','Inputs with labels above, helpful errors below.','Cards on the surface colour with a 1 px border.','Navigation: a top bar on desktop, '+(F.mobile?'a bottom tab bar in the app':'a menu button on phones')+'.',F.has('catalog')&&'Product card: photo, name, price, '+(F.has('cart')?'add-to-cart button':'details link')+'.',F.has('booking')&&'Date and time picker with clear free / taken states.',F.has('dashboard')&&'Admin tables with search, filters and bulk actions.','Toasts for confirmations; dialogs only for destructive actions.'])}

## 5. Motion
- One entrance on the first screen, then motion only in answer to an action (AS Design UI motion library).
- Respect reduced-motion settings.

## 6. Brand assets
${list([n.scale.have.includes('logo')?'Logo: provided by the client (ask for SVG).':'Logo: needed.',n.scale.have.includes('content')?'Photos and texts: provided by the client.':'Photos and texts: not ready; plan placeholder content and a content deadline.'])}
`}

// ---------- 5. Backend schema ----------
const ENT={
 users:{cols:['id uuid PRIMARY KEY DEFAULT gen_random_uuid()','name text NOT NULL','email text UNIQUE','phone text UNIQUE','password_hash text NOT NULL',"role text NOT NULL DEFAULT 'customer'",'created_at timestamptz NOT NULL DEFAULT now()']},
 vendors:{cols:['id uuid PRIMARY KEY DEFAULT gen_random_uuid()','owner_id uuid NOT NULL REFERENCES users(id)','name text NOT NULL',"status text NOT NULL DEFAULT 'pending'",'created_at timestamptz NOT NULL DEFAULT now()']},
 categories:{cols:['id uuid PRIMARY KEY DEFAULT gen_random_uuid()','name text NOT NULL','parent_id uuid REFERENCES categories(id)','sort int NOT NULL DEFAULT 0']},
 products:{cols:['id uuid PRIMARY KEY DEFAULT gen_random_uuid()','category_id uuid REFERENCES categories(id)','@vendor','name text NOT NULL','description text','price numeric(12,2) NOT NULL','stock int','is_active boolean NOT NULL DEFAULT true','created_at timestamptz NOT NULL DEFAULT now()']},
 product_images:{cols:['id uuid PRIMARY KEY DEFAULT gen_random_uuid()','product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE','url text NOT NULL','sort int NOT NULL DEFAULT 0']},
 carts:{cols:['id uuid PRIMARY KEY DEFAULT gen_random_uuid()','user_id uuid NOT NULL REFERENCES users(id)','updated_at timestamptz NOT NULL DEFAULT now()']},
 cart_items:{cols:['cart_id uuid NOT NULL REFERENCES carts(id) ON DELETE CASCADE','product_id uuid NOT NULL REFERENCES products(id)','quantity int NOT NULL CHECK (quantity > 0)','PRIMARY KEY (cart_id, product_id)']},
 orders:{cols:['id uuid PRIMARY KEY DEFAULT gen_random_uuid()','user_id uuid NOT NULL REFERENCES users(id)','@vendor',"status text NOT NULL DEFAULT 'placed'",'total numeric(12,2) NOT NULL','@address','created_at timestamptz NOT NULL DEFAULT now()']},
 order_items:{cols:['order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE','product_id uuid NOT NULL REFERENCES products(id)','quantity int NOT NULL','unit_price numeric(12,2) NOT NULL','PRIMARY KEY (order_id, product_id)']},
 payments:{cols:['id uuid PRIMARY KEY DEFAULT gen_random_uuid()','@payfor','provider text NOT NULL','provider_ref text UNIQUE','amount numeric(12,2) NOT NULL',"currency char(3) NOT NULL DEFAULT 'QAR'","status text NOT NULL DEFAULT 'pending'",'created_at timestamptz NOT NULL DEFAULT now()']},
 services:{cols:['id uuid PRIMARY KEY DEFAULT gen_random_uuid()','@vendor','name text NOT NULL','duration_minutes int NOT NULL','price numeric(12,2)','is_active boolean NOT NULL DEFAULT true']},
 availability:{cols:['id uuid PRIMARY KEY DEFAULT gen_random_uuid()','service_id uuid REFERENCES services(id)','@staff','weekday smallint NOT NULL CHECK (weekday BETWEEN 0 AND 6)','starts time NOT NULL','ends time NOT NULL']},
 bookings:{cols:['id uuid PRIMARY KEY DEFAULT gen_random_uuid()','user_id uuid NOT NULL REFERENCES users(id)','service_id uuid NOT NULL REFERENCES services(id)','@staff','starts_at timestamptz NOT NULL','ends_at timestamptz NOT NULL',"status text NOT NULL DEFAULT 'confirmed'",'created_at timestamptz NOT NULL DEFAULT now()']},
 addresses:{cols:['id uuid PRIMARY KEY DEFAULT gen_random_uuid()','user_id uuid NOT NULL REFERENCES users(id)','label text','line1 text NOT NULL','city text NOT NULL','latitude numeric(9,6)','longitude numeric(9,6)']},
 deliveries:{cols:['id uuid PRIMARY KEY DEFAULT gen_random_uuid()','order_id uuid NOT NULL REFERENCES orders(id)','driver_id uuid REFERENCES users(id)',"status text NOT NULL DEFAULT 'waiting'",'eta timestamptz','updated_at timestamptz NOT NULL DEFAULT now()']},
 conversations:{cols:['id uuid PRIMARY KEY DEFAULT gen_random_uuid()','created_at timestamptz NOT NULL DEFAULT now()']},
 messages:{cols:['id uuid PRIMARY KEY DEFAULT gen_random_uuid()','conversation_id uuid NOT NULL REFERENCES conversations(id) ON DELETE CASCADE','sender_id uuid NOT NULL REFERENCES users(id)','body text NOT NULL','read_at timestamptz','created_at timestamptz NOT NULL DEFAULT now()']},
 notifications:{cols:['id uuid PRIMARY KEY DEFAULT gen_random_uuid()','user_id uuid NOT NULL REFERENCES users(id)','type text NOT NULL','title text NOT NULL','body text','read_at timestamptz','created_at timestamptz NOT NULL DEFAULT now()']},
 devices:{cols:['id uuid PRIMARY KEY DEFAULT gen_random_uuid()','user_id uuid NOT NULL REFERENCES users(id)','platform text NOT NULL','push_token text NOT NULL UNIQUE']},
 audit_logs:{cols:['id bigserial PRIMARY KEY','actor_id uuid REFERENCES users(id)','action text NOT NULL','entity text NOT NULL','entity_id text','changes jsonb','created_at timestamptz NOT NULL DEFAULT now()']},
 pages:{cols:['id uuid PRIMARY KEY DEFAULT gen_random_uuid()','slug text UNIQUE NOT NULL','title text NOT NULL','body text','@i18n','updated_at timestamptz NOT NULL DEFAULT now()']},
 posts:{cols:['id uuid PRIMARY KEY DEFAULT gen_random_uuid()','slug text UNIQUE NOT NULL','title text NOT NULL','body text','cover_url text','@i18n','published_at timestamptz']},
 inquiries:{cols:['id uuid PRIMARY KEY DEFAULT gen_random_uuid()','name text NOT NULL','contact text NOT NULL','message text NOT NULL',"status text NOT NULL DEFAULT 'new'",'created_at timestamptz NOT NULL DEFAULT now()']},
 reviews:{cols:['id uuid PRIMARY KEY DEFAULT gen_random_uuid()','user_id uuid NOT NULL REFERENCES users(id)','@reviewof','rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5)','body text','created_at timestamptz NOT NULL DEFAULT now()']},
 locations:{cols:['id uuid PRIMARY KEY DEFAULT gen_random_uuid()','name text NOT NULL','latitude numeric(9,6) NOT NULL','longitude numeric(9,6) NOT NULL','address text']},
 files:{cols:['id uuid PRIMARY KEY DEFAULT gen_random_uuid()','owner_id uuid REFERENCES users(id)','storage_key text NOT NULL UNIQUE','mime_type text NOT NULL','size_bytes bigint NOT NULL','created_at timestamptz NOT NULL DEFAULT now()']},
 plans:{cols:['id uuid PRIMARY KEY DEFAULT gen_random_uuid()','name text NOT NULL','price numeric(12,2) NOT NULL',"period text NOT NULL DEFAULT 'month'",'is_active boolean NOT NULL DEFAULT true']},
 subscriptions:{cols:['id uuid PRIMARY KEY DEFAULT gen_random_uuid()','user_id uuid NOT NULL REFERENCES users(id)','plan_id uuid NOT NULL REFERENCES plans(id)',"status text NOT NULL DEFAULT 'active'",'current_period_end timestamptz NOT NULL','provider_ref text']},
 ai_requests:{cols:['id uuid PRIMARY KEY DEFAULT gen_random_uuid()','user_id uuid REFERENCES users(id)','prompt text NOT NULL','response text','tokens int','created_at timestamptz NOT NULL DEFAULT now()']}}
function schema(n,F){
 const has=F.has,set=new Set(n.features.flatMap(f=>FEATURES[f].entities))
 if(has('accounts')||n.roles!=='single'){set.add('users')}
 if(n.roles==='vendors')set.add('vendors')
 const order=Object.keys(ENT).filter(k=>set.has(k))
 const cols=k=>ENT[k].cols.flatMap(c=>{
  if(c==='@vendor')return set.has('vendors')?['vendor_id uuid REFERENCES vendors(id)']:[]
  if(c==='@staff')return n.roles==='staff'||n.roles==='vendors'?['staff_id uuid REFERENCES users(id)']:[]
  if(c==='@address')return set.has('addresses')?['address_id uuid REFERENCES addresses(id)']:[]
  if(c==='@i18n')return F.arabic?["locale text NOT NULL DEFAULT 'en'"]:[]
  if(c==='@payfor')return [set.has('orders')&&'order_id uuid REFERENCES orders(id)',set.has('bookings')&&'booking_id uuid REFERENCES bookings(id)',set.has('subscriptions')&&'subscription_id uuid REFERENCES subscriptions(id)'].filter(Boolean)
  if(c==='@reviewof')return [set.has('products')&&'product_id uuid REFERENCES products(id)',set.has('services')&&'service_id uuid REFERENCES services(id)'].filter(Boolean)
  return [c]})
 if(set.has('payments')&&set.has('subscriptions')){order.splice(order.indexOf('payments'),1);order.push('payments')}
 if(set.has('conversations')&&!set.has('conversation_members')){}
 const ddl=order.map(k=>`CREATE TABLE ${k} (\n  ${cols(k).join(',\n  ')}\n);`).join('\n\n')+(set.has('conversations')?'\n\nCREATE TABLE conversation_members (\n  conversation_id uuid NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,\n  user_id uuid NOT NULL REFERENCES users(id),\n  PRIMARY KEY (conversation_id, user_id)\n);':'')
 const rels=[];for(const k of order)for(const c of cols(k)){const m=c.match(/^(\w+) uuid.*REFERENCES (\w+)\(/);if(m&&m[2]!==k)rels.push(`  ${m[2].toUpperCase()} ||--o{ ${k.toUpperCase()} : "${m[1]}"`)}
 const api=[]
 if(set.has('users'))api.push(['POST','/auth/register','Create an account'],['POST','/auth/login','Get tokens'],['POST','/auth/refresh','Refresh the access token'],['POST','/auth/forgot','Send a reset code'],['GET','/me','Current user'],['PATCH','/me','Update profile'])
 const crud=(r,t)=>api.push(['GET','/'+r,'List '+t],['GET','/'+r+'/{id}','One '+t.replace(/s$/,'')],['POST','/'+r,'Create (owner)'],['PATCH','/'+r+'/{id}','Update (owner)'],['DELETE','/'+r+'/{id}','Remove (owner)'])
 if(set.has('categories'))crud('categories','categories');if(set.has('products'))crud('products','products')
 if(set.has('carts'))api.push(['GET','/cart','My cart'],['PUT','/cart/items/{productId}','Set quantity'],['DELETE','/cart/items/{productId}','Remove item'])
 if(set.has('orders'))api.push(['POST','/orders','Place an order from the cart'],['GET','/orders','My orders (all for owner)'],['PATCH','/orders/{id}/status','Change status (owner/staff)'])
 if(set.has('payments'))api.push(['POST','/payments/checkout','Start a payment'],['POST','/payments/webhook','Gateway confirms payment (signed)'])
 if(set.has('services'))crud('services','services')
 if(set.has('bookings'))api.push(['GET','/services/{id}/slots?date=','Free slots on a day'],['POST','/bookings','Book a slot'],['GET','/bookings','My bookings'],['PATCH','/bookings/{id}','Reschedule or cancel'])
 if(set.has('deliveries'))api.push(['GET','/orders/{id}/delivery','Delivery status'],['PATCH','/deliveries/{id}','Update status (driver/staff)'])
 if(set.has('messages'))api.push(['GET','/conversations','My conversations'],['GET','/conversations/{id}/messages','Messages'],['POST','/conversations/{id}/messages','Send'],['WS','/hubs/chat','Live messages (SignalR)'])
 if(set.has('notifications'))api.push(['GET','/notifications','My notifications'],['POST','/devices','Register a push token'])
 if(set.has('posts'))crud('posts','posts');if(set.has('pages'))crud('pages','pages')
 if(set.has('inquiries'))api.push(['POST','/inquiries','Send the contact form'],['GET','/inquiries','Read enquiries (owner)'])
 if(set.has('reviews'))api.push(['GET','/reviews?productId=','Reviews'],['POST','/reviews','Add a review'])
 if(set.has('files'))api.push(['POST','/files','Upload (returns a signed URL)'])
 if(set.has('plans'))api.push(['GET','/plans','Plans'],['POST','/subscriptions','Subscribe'],['DELETE','/subscriptions/{id}','Cancel'])
 if(set.has('ai_requests'))api.push(['POST','/ai/ask','Ask the assistant'])
 if(has('reports'))api.push(['GET','/reports/summary?from=&to=','Totals for a period (owner)'],['GET','/reports/export.csv','Export (owner)'])
 return `# Backend Schema: ${F.name}

Database: PostgreSQL. IDs are UUIDs; times are stored in UTC.${!order.length?'\n\n_No database is needed for the first release: forms are delivered by a serverless function._':''}

## 1. Entities
${order.map(k=>`- **${k}**`).join('\n')}${set.has('conversations')?'\n- **conversation_members**':''}

${rels.length?'## 2. Relationships\n```mermaid\nerDiagram\n'+[...new Set(rels)].join('\n')+'\n```\n':''}
## 3. Tables (SQL)
\`\`\`sql
${ddl||'-- none'}
\`\`\`

## 4. API (REST, JSON)
| Method | Path | Purpose |
|---|---|---|
${api.map(r=>'| '+r.join(' | ')+' |').join('\n')||'| — | — | — |'}

## 5. Rules
${list(['Every write checks the caller’s role ('+F.roleList.join(', ')+').','Soft-delete records the business may need later; hard-delete personal data on request.',set.has('orders')&&'Order totals are computed on the server from current prices, never trusted from the client.',set.has('bookings')&&'A unique constraint or transaction prevents two bookings in the same slot.',set.has('payments')&&'An order is paid only after the gateway’s signed webhook confirms it.','Indexes on every foreign key and on columns used for search and sorting.'])}
`}

// ---------- 6. Implementation plan ----------
function plan(n,F){
 const has=F.has,weeksFor=f=>FEATURES[f].weeks
 const groups=[
  ['Foundation',['Repositories, CI/CD, environments','Design tokens from the design brief','Layout, navigation'+(F.arabic?', Arabic RTL and English':''),has('accounts')||n.roles!=='single'?'Authentication and roles':null].filter(Boolean),1.5],
  ...n.features.filter(f=>!['multilang','accounts'].includes(f)).map(f=>[cap(FEATURES[f].en),FEATURES[f].stories.map(cap),weeksFor(f)])]
 const build=groups.reduce((s,g)=>s+g[2],0),qa=Math.max(1,Math.round(build*.2*2)/2),discover=F.size==='large'?2:1
 const total=discover+build+qa+.5
 const launchWeeks={asap:4,q:12,half:26,flex:null}[n.scale.launch]
 let w=0;const row=(name,len)=>{const s=Math.floor(w)+1,e=Math.max(s,Math.ceil(w+len));w+=len;return `| ${name} | ${s===e?'Week '+s:'Weeks '+s+'–'+e} |`}
 const rows=[row('Discovery and design',discover),...groups.map(g=>row(g[0],g[2])),row('Testing and fixes',qa),row('Launch',.5)]
 return `# Implementation Plan: ${F.name}

**Size:** ${F.size} · **Estimated effort:** about **${Math.ceil(total)} weeks** for one developer.
**Client’s timeline:** ${en(LAUNCH,n.scale.launch)}.${launchWeeks&&total>launchWeeks?`\n\n> **Timeline risk:** the estimate (${Math.ceil(total)} weeks) is longer than the client’s wish (~${launchWeeks} weeks). Offer a smaller first release (the must-haves below) and a second phase.`:''}

## 1. Phases
| Phase | When |
|---|---|
${rows.join('\n')}

## 2. Tasks
### Discovery and design
- Kick-off call: go through the open questions in the PRD.
- Wireframes of the main screens (see the app flow), then high-fidelity designs with AS Design UI.
- Client approves the designs before building starts.

${groups.map(([t,tasks])=>`### ${t}\n`+list(tasks)).join('\n\n')}

### Testing and fixes
- Automated tests for business rules and the main flows.
- Client tests on staging; fix the feedback.
${F.mobile?'- TestFlight and Google Play internal testing.\n':''}
### Launch
- Production setup, domain, HTTPS, backups and monitoring.
${F.mobile?'- Submit to the App Store and Google Play (allow 1–7 days for review).\n':''}- Hand-over: admin guide and a short training call.

## 3. Must-haves for the first release
${list(n.features.filter(f=>['accounts','catalog','cart','payments','booking','dashboard','content','forms'].includes(f)).map(f=>cap(FEATURES[f].en)))||'- The pages and the contact path.'}

## 4. Can wait for phase 2
${list(n.features.filter(f=>['reports','reviews','chat','ai','subscriptions','integrations','maps'].includes(f)).map(f=>cap(FEATURES[f].en)))||'- Nothing listed.'}

## 5. What the client provides
${list(['Answers to the open questions (PRD §11).',!n.scale.have.includes('logo')?'A logo, or approval for logo design.':'The logo as SVG.',!n.scale.have.includes('content')?'Texts and photos (or approval to use placeholder content until launch).':'Texts and photos.',has('payments')&&'A merchant account with the payment gateway.',F.mobile&&'Apple and Google developer accounts.',!n.scale.have.includes('domain')&&'Approval to register the domain in their name.'])}

## 6. Risks
${list([has('payments')&&'Payment gateway approval can take 1–3 weeks: start it in week 1.',F.mobile&&'App store review can reject the first submission: follow the store guidelines from the start.',!n.scale.have.includes('content')&&'Missing content is the most common cause of delay.',n.scale.have.includes('existing')&&'Data migration from the existing system: plan a trial migration before launch.',n.kind==='unsure'&&'Scope is still open: confirm it in discovery before estimating firmly.'])||'- No special risks.'}
`}

// ---------- all six ----------
export const DOCS=[
 ['product-requirements.md','Product requirements',prd],['technical-requirements.md','Technical requirements',trd],['app-flow.md','App flow',flow],
 ['design-brief.md','Design brief',design],['backend-schema.md','Backend schema',schema],['implementation-plan.md','Implementation plan',plan]]
export function generateDocs(answers){
 const n=normalise(answers),F=facts(n)
 return {name:F.name,slug:slug(F.name),normalised:n,files:DOCS.map(([file,title,fn],i)=>({file:String(i+1).padStart(2,'0')+'-'+file,title,body:fn(n,F)}))}}
