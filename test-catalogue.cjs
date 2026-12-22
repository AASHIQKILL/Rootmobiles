const {chromium} = require('playwright');
const {readFileSync} = require('node:fs');
const assert = require('node:assert/strict');
const root = __dirname + '/catalogue/';
const web = 'https://www.rootmobiles.in';
const api = 'https://rootmobiles.co.in';
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO5eS7QAAAAASUVORK5CYII=', 'base64');
const data = [
  ['000000000001','Example Alpha','Demo Phone','Phones',12345,true],
  ['000000000002','Example Beta','Demo Tab','Tablets',23456,false],
  ['000000000003','Example Gamma','Demo Console','Consoles',34567,false],
].map(([id,brand,model,category,sellingPrice,freshArrival],idx)=>({
  publicListingId:'RM-CAT-'+id,brand,model,category,sellingPrice,freshArrival,storage:'128GB',currency:'INR',
  photo:(idx===0?api:'')+'/api/public/catalogue/photos/sample_'+id,
  condition:'Preowned',warranty:'6 months',batteryHealth:92,
  whatsappUrl:'https://untrusted.invalid/', branch:'MUST_NOT_RENDER'
}));
(async()=>{
 const browser = await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined});
 try {
   const page = await browser.newPage({viewport:{width:402,height:874}});
   let state='normal';let seen=[];let rows=[...data];let sent=0;
   await page.route('**/*',async route=>{
     const u=new URL(route.request().url());
     if (u.hostname==='wa.me') {sent++;return route.abort();}
     if (u.origin===web && u.pathname.startsWith('/catalogue/')) {
       const name=u.pathname.split('/').pop()||'index.html';
       const types={'index.html':'text/html','catalogue.css':'text/css','catalogue.js':'text/javascript'};
       if(types[name])return route.fulfill({status:200,contentType:types[name],body:readFileSync(root+name)});
     }
     if (u.origin===api && u.pathname.startsWith('/api/public/catalogue/photos/'))
       return route.fulfill({status:200,contentType:'image/png',body:png});
     if (u.origin===api && u.pathname==='/api/public/catalogue') {
       seen.push(u.search);
       if(state==='off')return route.fulfill({status:404,body:''});
       const q=u.searchParams.get('q')?.toLowerCase(), b=u.searchParams.get('brand'), c=u.searchParams.get('category');
       const matching=rows.filter(i=>(!q||i.model.toLowerCase().includes(q))&&(!b||i.brand===b)&&(!c||i.category===c));
       const page=Number(u.searchParams.get('page')),limit=Number(u.searchParams.get('limit'));
       const items=matching.slice((page-1)*limit,page*limit);
       const facets={brands:[...new Set(rows.map(r=>r.brand))].map(name=>({name})),categories:[]};
       return route.fulfill({status:200,headers:{'Access-Control-Allow-Origin':web,'Content-Type':'application/json'},json:{
         version:'1.0',previewOnly:state==='preview',combinedCatalogue:true,whatsappEnabled:true,currency:'INR',
         targetSite:web,source:'crm_inventory',generatedAt:new Date(state==='stale'?Date.now()-120000:Date.now()).toISOString(),
         count:items.length,items,page,limit,totalCount:matching.length,totalEligibleCount:rows.length,totalPages:Math.ceil(matching.length/limit),hasMore:page*limit<matching.length,facets
       }});
     }
     return route.abort();
   });
   const count = async expected=>page.waitForFunction(n=>document.querySelectorAll('#items article').length===n,expected);
   const status = async part=>page.waitForFunction(x=>document.querySelector('#status').textContent.includes(x),part);
   await page.goto(web+'/catalogue/');await count(3);
   await page.waitForFunction(()=>Array.from(document.querySelectorAll('#items img')).every(i=>i.complete&&i.naturalWidth));
   assert.equal(await page.locator('#fresh article').count(),1);
   assert(!await page.getByText('MUST_NOT_RENDER').count());
   const href=await page.locator('#items .cta').first().getAttribute('href');
   assert(href.startsWith('https://wa.me/916262090959?text='));
   assert(decodeURIComponent(href).includes('Demo Phone'));
   assert.equal(sent,0);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth <= window.innerWidth));
   await page.getByRole('button',{name:'Tablets',exact:true}).click();await status('1 item');await count(1);
   assert.equal(await page.locator('#items h3').textContent(),'Example Beta Demo Tab');
   assert(seen.at(-1).includes('category=Tablets'));
   await page.getByRole('button',{name:'Clear filters'}).click();await count(3);
   await page.getByLabel('Brand').selectOption('Example Gamma');await count(1);
   assert.equal(await page.locator('#items h3').textContent(),'Example Gamma Demo Console');
   await page.getByRole('button',{name:'Clear filters'}).click();await count(3);
   await page.getByRole('searchbox').fill('Demo Phone');await count(1);assert(seen.at(-1).includes('q=Demo+Phone'));
   await page.getByRole('searchbox').fill('not-in-stock');await status('No items match');
   assert(await page.locator('#help').isVisible());
   rows = [{...data[0],photo:'https://other.example/unsafe.png'},{...data[1],sellingPrice:25252}];
   await page.getByRole('button',{name:'Clear filters'}).click();await status('1 item');
   assert.equal(await page.locator('#items .price').textContent(),'₹25,252');
   assert.equal(await page.locator('#items img').count(),1);
   for(const rejected of ['preview','stale','off']) {
     state=rejected;await page.getByRole('button',{name:'Clear filters'}).click();await status('unavailable');await count(0);
   }
   console.log('PASS: mobile layout, real path shapes, images, fresh arrivals, search/category/brand, updated price/removal, safe image origin, disabled/invalid/stale/empty feed and WhatsApp (no send).');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
