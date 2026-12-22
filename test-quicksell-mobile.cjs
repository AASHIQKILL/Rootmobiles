const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const web='https://www.rootmobiles.in',api='https://rootmobiles.co.in',root=__dirname+'/catalogue/';
const img=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO5eS7QAAAAASUVORK5CYII=','base64');
const id1='RM-CAT-000000000001',id2='RM-CAT-000000000002',items=new Map();
for(let [id,b,m,price] of [[id1,'Demo','Alpha',10000],[id2,'Example','Beta',20000]])items.set(id,{publicListingId:id,brand:b,model:m,category:'Phones',price,sellingPrice:price,currency:'INR',photo:'/api/public/catalogue/photos/cover'+id.slice(-1),photos:[{url:'/api/public/catalogue/photos/side'+id.slice(-1)}],storage:'128GB',condition:'Preowned',batteryHealth:90,freshArrival:true});
const envelope={version:'1.0',previewOnly:false,combinedCatalogue:true,whatsappEnabled:true,currency:'INR',targetSite:web,source:'crm_inventory'};
(async()=>{const browser=await chromium.launch({headless:true});try{
 const page=await browser.newPage({viewport:{width:390,height:844}});const events=[];let external=0;
 await page.route('**/*',async route=>{const u=new URL(route.request().url());if(u.hostname==='wa.me'){external++;return route.abort()}
  if(u.origin===web&&u.pathname.startsWith('/catalogue/')){const name=u.pathname.split('/').pop()||'index.html';const types={'index.html':'text/html','catalogue.css':'text/css','catalogue.js':'text/javascript','catalogue-extras.js':'text/javascript','catalogue-analytics.js':'text/javascript'};if(types[name])return route.fulfill({status:200,contentType:types[name],body:fs.readFileSync(root+name)})}
  if(u.origin===api){const headers={'Access-Control-Allow-Origin':web,'Access-Control-Allow-Headers':'content-type','Access-Control-Allow-Methods':'GET,POST,OPTIONS','Cache-Control':'no-store'};
    if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
    if(u.pathname.startsWith('/api/public/catalogue/photos/'))return route.fulfill({status:200,headers,contentType:'image/png',body:img});
    if(u.pathname.startsWith('/api/public/catalogue/items/')){const item=items.get(u.pathname.split('/').pop());return route.fulfill({status:item?200:404,headers,json:item?{...envelope,item}:{}})}
    if(u.pathname==='/api/public/catalogue'){let rows=[...items.values()];return route.fulfill({status:200,headers,json:{...envelope,generatedAt:new Date().toISOString(),items:rows,count:rows.length,totalCount:rows.length,totalEligibleCount:rows.length,page:Number(u.searchParams.get('page')),limit:Number(u.searchParams.get('limit')),totalPages:1,hasMore:false,facets:{brands:rows.map(x=>({name:x.brand})),categories:[]}}})}
    if(u.pathname.startsWith('/api/catalogue-prototype/analytics/')){events.push({kind:u.pathname.split('/').pop(),body:route.request().postDataJSON()});return route.fulfill({status:200,headers,json:{ok:true}})}
  }return route.abort()
 });
 await page.goto(web+'/catalogue/');await page.locator('#items article').first().waitFor();
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));assert.equal(events.length,0);
 await page.locator('#items article').first().getByRole('button',{name:'View details'}).click();await page.locator('#shop-title').filter({hasText:'Demo Alpha'}).waitFor();
 await page.locator('#shop-dialog').getByRole('button',{name:'Next ›',exact:true}).click();assert.equal(await page.locator('.gallery-index').textContent(),'2 / 2');
 await page.locator('#shop-dialog').getByRole('button',{name:'♡ Wishlist',exact:true}).click();await page.locator('#shop-dialog').getByRole('button',{name:'Add to enquiry cart',exact:true}).click();assert.equal(events.length,0);
 await page.getByRole('button',{name:'Close',exact:true}).click();await page.getByRole('button',{name:'Decline',exact:true}).click();assert.equal(events.length,0);
 await page.locator('#items article').last().getByRole('button',{name:'View details'}).click();await page.locator('#shop-title').filter({hasText:'Example Beta'}).waitFor();await page.locator('#shop-dialog').getByRole('button',{name:'Add to enquiry cart',exact:true}).click();await page.getByRole('button',{name:'Close',exact:true}).click();
 await page.getByRole('button',{name:/Enquiry cart 2/}).click();await page.getByText('Indicative total: ₹30,000').waitFor();await page.locator('#shop-dialog').getByRole('button',{name:'Prepare WhatsApp enquiry',exact:true}).click();const link=page.locator('#shop-dialog').getByRole('link',{name:'Open WhatsApp enquiry',exact:true});await link.waitFor();const href=await link.getAttribute('href');assert(href.startsWith('https://wa.me/916262090959?text=')&&decodeURIComponent(href).includes(id1)&&decodeURIComponent(href).includes(id2));assert.equal(external,0);
 await page.getByRole('button',{name:'Close',exact:true}).click();await page.getByRole('button',{name:/Analytics preferences/}).click();await page.getByRole('button',{name:'Allow anonymous analytics'}).click();
 await page.locator('#items article').first().getByRole('button',{name:'View details'}).click();await page.locator('#shop-title').filter({hasText:'Demo Alpha'}).waitFor();
 await page.waitForResponse(r=>r.url().endsWith('/analytics/event')&&r.request().postDataJSON().eventType==='dwell_heartbeat',{timeout:17000});assert(events.every(x=>x.body.sessionId.startsWith('cat_sess_')&&x.body.consentGranted===true));
 await page.getByRole('button',{name:'Close',exact:true}).click();await page.getByRole('button',{name:/Analytics preferences/}).click();await page.getByRole('button',{name:'Withdraw analytics consent'}).click();await page.waitForFunction(()=>!localStorage.getItem('root-analytics-session-v1'));await page.waitForResponse(r=>r.url().endsWith('/analytics/withdraw'),{timeout:12000}).catch(()=>{});assert(events.some(e=>e.kind==='withdraw'));
 await page.goto(web+'/catalogue/?product='+id2);await page.locator('#shop-title').filter({hasText:'Example Beta'}).waitFor();assert.equal(await page.locator('#shop-dialog').isVisible(),true);
 assert.equal(external,0);
 console.log('PASS: mobile details, gallery, wishlist/cart, share deep link, opt-in/decline, active viewing heartbeat, withdrawal, WhatsApp no-send.');
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
