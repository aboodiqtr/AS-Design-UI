// The questions a client answers, in plain English and Arabic, and what each answer means for the build.
// Shared by the brief page (it renders the questions) and the server (it writes the documents).

export const KINDS={
 website:{en:'A website',ar:'موقع إلكتروني',hint:{en:'Pages that present your business',ar:'صفحات تعرّف بنشاطك'}},
 store:{en:'An online store',ar:'متجر إلكتروني',hint:{en:'Sell products or services online',ar:'بيع منتجات أو خدمات عبر الإنترنت'}},
 app:{en:'A mobile app',ar:'تطبيق جوال',hint:{en:'For iPhone and/or Android',ar:'للآيفون و/أو أندرويد'}},
 system:{en:'A system for my work',ar:'نظام لإدارة عملي',hint:{en:'Manage staff, orders, stock, clients…',ar:'إدارة الموظفين أو الطلبات أو المخزون أو العملاء…'}},
 unsure:{en:'I’m not sure yet',ar:'لست متأكداً بعد',hint:{en:'Describe the idea and we’ll decide together',ar:'صف فكرتك ونقرر معاً'}}}

export const PLATFORMS={web:{en:'In a web browser',ar:'في المتصفح'},ios:{en:'iPhone',ar:'آيفون'},android:{en:'Android',ar:'أندرويد'}}

export const AUDIENCES={
 public:{en:'The public / my customers',ar:'الجمهور أو عملائي'},
 business:{en:'Other businesses',ar:'شركات أخرى'},
 staff:{en:'My staff',ar:'موظفيّ'},
 students:{en:'Students or learners',ar:'طلاب أو متعلمون'},
 members:{en:'Members of a group or community',ar:'أعضاء مجموعة أو مجتمع'}}

export const ROLES={
 single:{en:'Only visitors; nobody manages it inside',ar:'زوار فقط، ولا أحد يديره من الداخل'},
 admin:{en:'Customers, plus me as the owner who manages it',ar:'العملاء، وأنا كمالك أديره'},
 staff:{en:'Customers, my staff and me, with different permissions',ar:'العملاء وموظفيّ وأنا، بصلاحيات مختلفة'},
 vendors:{en:'Several sellers or providers, their customers, and me',ar:'عدة بائعين أو مقدّمي خدمة وعملاؤهم، وأنا'}}

// Each feature: the plain question, and what it means technically.
export const FEATURES={
 accounts:{en:'People can sign up and log in',ar:'يسجّل الناس حساباً ويدخلون إليه',
  stories:['sign up with email or phone','log in and log out','reset a forgotten password','edit my profile'],
  screens:['Sign up','Log in','Forgot password','Profile'],entities:['users'],weeks:1},
 catalog:{en:'Show products or services with prices',ar:'عرض منتجات أو خدمات بأسعارها',
  stories:['browse products or services by category','see a product’s photos, price and details'],
  screens:['Catalogue','Category','Product details'],entities:['categories','products','product_images'],weeks:1},
 cart:{en:'A cart and orders',ar:'سلة مشتريات وطلبات',
  stories:['add items to a cart','check out and place an order','see my past orders and their status'],
  screens:['Cart','Checkout','Order confirmation','My orders'],entities:['carts','cart_items','orders','order_items'],weeks:1.5},
 payments:{en:'Take payments online',ar:'استلام المدفوعات عبر الإنترنت',
  stories:['pay online by card or wallet','receive a receipt'],
  screens:['Payment','Payment result'],entities:['payments'],weeks:1,integration:'Payment gateway'},
 booking:{en:'Book appointments or reservations',ar:'حجز مواعيد أو حجوزات',
  stories:['see available times','book a slot','reschedule or cancel a booking'],
  screens:['Services','Pick a time','Booking confirmation','My bookings'],entities:['services','availability','bookings'],weeks:1.5},
 delivery:{en:'Delivery and order tracking',ar:'توصيل وتتبع الطلب',
  stories:['save delivery addresses','follow my order’s status until it arrives'],
  screens:['Addresses','Order tracking'],entities:['addresses','deliveries'],weeks:1},
 chat:{en:'Chat between users',ar:'محادثة بين المستخدمين',
  stories:['send and receive messages','see unread messages'],
  screens:['Conversations','Chat'],entities:['conversations','messages'],weeks:1.5,integration:'Real-time messaging (WebSockets / SignalR)'},
 notifications:{en:'Notifications (push, SMS or email)',ar:'إشعارات (تنبيهات أو رسائل نصية أو بريد)',
  stories:['get notified when something important happens'],
  screens:['Notifications'],entities:['notifications','devices'],weeks:.5,integration:'Push (Firebase Cloud Messaging), email and SMS providers'},
 dashboard:{en:'A dashboard where I manage everything',ar:'لوحة تحكم أدير منها كل شيء',
  stories:['manage content, users and records from one place','see what changed and who changed it'],
  screens:['Admin dashboard','Manage records','Settings'],entities:['audit_logs'],weeks:1.5,admin:true},
 reports:{en:'Reports and statistics',ar:'تقارير وإحصائيات',
  stories:['see sales, usage or activity over time','export a report'],
  screens:['Reports'],entities:[],weeks:1,admin:true},
 content:{en:'Pages, news or a blog I edit myself',ar:'صفحات أو أخبار أو مدونة أعدّلها بنفسي',
  stories:['read pages, news or articles'],
  screens:['Home','About','News / blog','Article'],entities:['pages','posts'],weeks:1},
 forms:{en:'Contact or request forms',ar:'نماذج تواصل أو طلبات',
  stories:['send a question or request'],
  screens:['Contact'],entities:['inquiries'],weeks:.5},
 search:{en:'Search and filters',ar:'بحث وتصفية',
  stories:['search and filter to find what I need quickly'],
  screens:['Search results'],entities:[],weeks:.5},
 reviews:{en:'Reviews and ratings',ar:'تقييمات ومراجعات',
  stories:['rate and review what I bought or used','read other people’s reviews'],
  screens:['Reviews'],entities:['reviews'],weeks:.5},
 maps:{en:'Maps and locations',ar:'خرائط ومواقع',
  stories:['see places on a map','share or choose my location'],
  screens:['Map'],entities:['locations'],weeks:1,integration:'Maps (Google Maps or Mapbox)'},
 uploads:{en:'Upload photos or files',ar:'رفع صور أو ملفات',
  stories:['upload photos or documents'],
  screens:['Upload'],entities:['files'],weeks:.5,integration:'File storage (S3-compatible, e.g. Cloudflare R2)'},
 subscriptions:{en:'Memberships or subscriptions',ar:'عضويات أو اشتراكات',
  stories:['choose a plan and subscribe','manage or cancel my subscription'],
  screens:['Plans','My subscription'],entities:['plans','subscriptions'],weeks:1,integration:'Recurring billing'},
 multilang:{en:'Arabic and English',ar:'العربية والإنجليزية',
  stories:['use it in Arabic or English'],screens:[],entities:[],weeks:.5},
 integrations:{en:'Connect to WhatsApp, Instagram or other tools',ar:'ربط بواتساب أو إنستغرام أو أدوات أخرى',
  stories:['reach the business on WhatsApp and social media from inside it'],screens:[],entities:[],weeks:.5,integration:'WhatsApp Business / social APIs'},
 ai:{en:'Smart features with AI',ar:'ميزات ذكية بالذكاء الاصطناعي',
  stories:['get smart help, answers or suggestions'],screens:['Assistant'],entities:['ai_requests'],weeks:1.5,integration:'An AI model API (for example Claude)'}}

export const STYLES={
 minimal:{en:'Simple and clean',ar:'بسيط ونظيف'},luxury:{en:'Luxurious and elegant',ar:'فاخر وأنيق'},
 playful:{en:'Fun and colourful',ar:'مرح وملوّن'},corporate:{en:'Professional and serious',ar:'رسمي واحترافي'},
 bold:{en:'Bold and modern',ar:'جريء وعصري'},warm:{en:'Warm and friendly',ar:'دافئ وودود'}}

export const USERS={start:{en:'Just starting: under 100 people',ar:'بداية: أقل من 100 شخص'},hundreds:{en:'Hundreds of people',ar:'مئات الأشخاص'},thousands:{en:'Thousands of people',ar:'آلاف الأشخاص'},large:{en:'Tens of thousands or more',ar:'عشرات الآلاف أو أكثر'}}
export const LAUNCH={asap:{en:'As soon as possible (about a month)',ar:'بأسرع وقت (حوالي شهر)'},q:{en:'In 2–3 months',ar:'خلال 2–3 أشهر'},half:{en:'In about 6 months',ar:'خلال 6 أشهر تقريباً'},flex:{en:'I’m flexible',ar:'الوقت مرن'}}
export const HAVE={domain:{en:'A domain name (like mybusiness.com)',ar:'اسم نطاق (مثل mybusiness.com)'},logo:{en:'A logo',ar:'شعار'},content:{en:'Texts and photos ready',ar:'نصوص وصور جاهزة'},existing:{en:'An existing site or system to replace',ar:'موقع أو نظام حالي سيُستبدل'},hosting:{en:'Hosting or a server',ar:'استضافة أو خادم'}}
