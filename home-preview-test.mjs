import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import fs from 'node:fs/promises';
const api='https://rootmobiles.co.in', site='http://127.0.0.1:4173/';
const files=['iphone-17-blue.webp','iphone-17-pro-silver.webp','iphone-17-pro-max-cosmic-orange.webp'];
const pics=await Promise.all(files.map(x=>fs.readFile('used-iphones-coimbatore/images/'+x)));
const rows=[{brand:'Apple',model:'iPhone 17',sellingPrice:70499,storage:'256GB',condition:'Preowned',warranty:'7 months',batteryHealth:100},{brand:'Apple',model:'iPhone 17 Pro',sellingPrice:118499,storage:'256GB',condition:'Activated'},{brand:'Apple',model:'iPhone 17 Pro Max',sellingPrice:123500,storage:'256GB',condition:'Activated'}];
for(let n=3;n<205;n++)rows.push({brand:n===204?'Samsung':'Apple',model:n===204?'Galaxy A':'iPhone test '+n,condition:'Preowned',sellingPrice:n===204?9000:65000,storage:'128GB'});
rows.forEach((x,n)=>Object.assign(x,{publicListingId:'RM-CAT-'+(n+1).toString(16).toUpperCase().padStart(12,'0'),category:'Phones',currency:'INR',photo:'/api/public/catalogue/photos/test-'+n,photos:[{url:'/api/public/catalogue/photos/test-'+n}],freshArrival:n<3}));
const base={version:'1.0',previewOnly:false,combinedCatalogue:true,whatsappEnabled:true,targetSite:'https://www.rootmobiles.in',currency:'INR',source:'crm_inventory'};
const browser=await chromium.launch({headless:true});
const errors=[]; const testContext=await browser.newContext({viewport:{width:390,height:1080},deviceScaleFactor:1});
let posts=0;
await testContext.route(api+'/**',async route=>{
  const req=route.request(),url=new URL(req.url()), path=url.pathname;
  if(req.method()!=='GET'){posts++;return route.fulfill({status:403,body:''})}
  if(path.includes('/photos/')){const n=Number(path.split('test-').at(-1));return route.fulfill({status:200,contentType:'image/webp',body:pics[n%3]})}
  if(path.includes('/items/')){const id=path.split('/').at(-1),item=rows.find(x=>x.publicListingId===id);return route.fulfill({status:item?200:404,headers:{'Access-Control-Allow-Origin':'*'},json:{...base,item}})}
  if(path.endsWith('/catalogue')){const q=(url.searchParams.get('q')||'').toLowerCase(),brand=url.searchParams.get('brand')||'',category=url.searchParams.get('category')||'',page=+(url.searchParams.get('page')||1),limit=+(url.searchParams.get('limit')||48);
    const all=rows.filter(x=>(!q||(x.brand+' '+x.model).toLowerCase().includes(q))&&(!brand||x.brand===brand)&&(!category||x.category===category)),items=all.slice((page-1)*limit,page*limit);
    return route.fulfill({status:200,headers:{'Access-Control-Allow-Origin':'*'},json:{...base,generatedAt:new Date().toISOString(),page,limit,count:items.length,totalCount:all.length,totalEligibleCount:rows.length,totalPages:Math.ceil(all.length/limit),hasMore:page*limit<all.length,facets:{brands:[{name:'Apple'},{name:'Samsung'}],categories:[{name:'Phones'}]},items}});
  }
  await route.fulfill({status:404,body:''});
});
const p=await testContext.newPage();p.on('pageerror',e=>errors.push(e.message));
const wait=async (selector,n=1)=>{await p.waitForFunction(({selector,n})=>document.querySelectorAll(selector).length>=n,{selector,n})};
await p.goto(site);await wait('#fresh .card',3);await p.getByRole('button',{name:'Decline',exact:true}).click();
assert.equal(await p.locator('#fresh .card:visible').count(),3);assert.equal(await p.locator('#fresh').evaluate(e=>e.scrollWidth>e.clientWidth),true);
for(const width of [320,390,1280]){await p.setViewportSize({width,height:920});assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'no overflow '+width);}
await p.setViewportSize({width:390,height:1080});
await p.getByRole('button',{name:'Save Apple iPhone 17 to wishlist',exact:true}).click();assert.equal(await p.locator('#saved-count').textContent(),'1');
await p.getByRole('button',{name:'Remove Apple iPhone 17 from wishlist',exact:true}).click();
await p.getByRole('button',{name:'View details for Apple iPhone 17',exact:true}).click();
await p.getByRole('link',{name:'Request price-drop alert'}).waitFor();
assert.match(await p.getByRole('link',{name:'Request price-drop alert'}).getAttribute('href'),/wa\.me\/916262090959/);
await p.getByRole('button',{name:'Close',exact:true}).click();await wait('#recent-items .card');
assert.equal(await p.locator('#recent-items .card').count(),1);await p.locator('#clear-recent').click();assert.equal(await p.locator('#home-recent').isVisible(),false);
await p.locator('#search').fill('Galaxy A');await wait('#items .card');assert.equal(await p.locator('#home-search-status').textContent(),'1 matching item');
await p.locator('#search-all').click();await wait('#items .card');assert.equal(await p.locator('#search').inputValue(),'Galaxy A');assert.match(await p.locator('#items').innerText(),/Galaxy A/);
await p.goto(site);await wait('#fresh .card');await p.getByRole('link',{name:'Under ₹15K',exact:true}).click();await wait('#items .card');assert.equal(await p.locator('#status').textContent(),'1 item');assert.match(await p.locator('#items').innerText(),/₹9,000/);
await p.goto(site);await wait('#home-brands a',2);await p.locator('#home-brands').getByRole('link',{name:'Samsung',exact:true}).click();await wait('#items .card');assert.equal(await p.locator('#brand').inputValue(),'Samsung');assert.match(await p.locator('#items').innerText(),/Galaxy A/);
await p.goto(site);await wait('#fresh .card');assert.equal(await p.locator('#analytics-preferences').textContent(),'Analytics preferences · Off');assert.equal(posts,0);assert.deepEqual(errors,[]);
await p.evaluate(async()=>{window.scrollTo(0,0);await Promise.all([...document.querySelectorAll('#fresh img')].slice(0,2).map(img=>img.decode()));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});await p.waitForTimeout(500);await p.screenshot({path:'homepage-mobile-test-preview.png'});
await p.setViewportSize({width:1280,height:940});await p.evaluate(()=>window.scrollTo(0,0));await p.screenshot({path:'homepage-desktop-test-preview.png'});
console.log('PASS: 320/390/1280 layout, fresh stock, budget pagination, search, brand, wishlist, detail/alert, recent views, analytics off. No real events sent.');
await testContext.close();
// A second screenshot uses public GET-only current production stock, if accessible from CI.
try {
 const liveUrl=api+'/api/public/catalogue?limit=48&page=1';
 const resp=await fetch(liveUrl,{headers:{Origin:'https://www.rootmobiles.in',Accept:'application/json'},signal:AbortSignal.timeout(8000)});
 const live=await resp.json();
 assert.equal(live.previewOnly,false);assert.equal(live.source,'crm_inventory');assert.ok(live.items.some(x=>x.freshArrival));
 const ctx=await browser.newContext({viewport:{width:390,height:920},deviceScaleFactor:1});
 await ctx.route(api+'/**',async route=>{
  if(route.request().method()!=='GET')return route.fulfill({status:403,body:''});
  const u=new URL(route.request().url());if(u.pathname.endsWith('/catalogue'))return route.fulfill({status:200,headers:{'Access-Control-Allow-Origin':'*'},json:live});
  if(u.pathname.startsWith('/api/public/catalogue/photos/')){try{const rr=await fetch(u.href,{signal:AbortSignal.timeout(7000)});if(!rr.ok)throw Error('photo');return route.fulfill({status:200,contentType:rr.headers.get('content-type')||'image/jpeg',body:Buffer.from(await rr.arrayBuffer())})}catch{return route.fulfill({status:404,body:''})}}
  return route.fulfill({status:404,body:''});
 });
 const livePage=await ctx.newPage();await livePage.goto(site);await livePage.getByRole('button',{name:'Decline',exact:true}).click();await livePage.waitForFunction(()=>[...document.querySelectorAll('#fresh .card img')].slice(0,2).length===2&&[...document.querySelectorAll('#fresh .card img')].slice(0,2).every(i=>i.complete&&i.naturalWidth>0));
 await livePage.evaluate(async()=>{window.scrollTo(0,0);await Promise.all([...document.querySelectorAll('#fresh img')].slice(0,2).map(img=>img.decode()));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});await livePage.waitForTimeout(700);await livePage.screenshot({path:'homepage-mobile-current-stock.png'});
 console.log('Current public stock visual verified: '+live.totalCount+' items.');
 await ctx.close();
} catch(e){ console.log('Optional live screenshot unavailable: '+e.message);}
await browser.close();
