const SITE='https://www.rootmobiles.in', CRM='https://rootmobiles.co.in';
const BASE=CRM+'/api/public/catalogue';
const idOK=id=>typeof id==='string'&&/^RM-CAT-[A-F0-9]{12}$/.test(id);
const str=(v,n=100)=>typeof v==='string'?v.trim().slice(0,n):'';
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(n);
const productURL=id=>SITE+'/product/'+id;
export function sanitize(x) {
  if(!x||!idOK(x.publicListingId)||x.currency!=='INR'||!Number.isSafeInteger(x.sellingPrice)||x.sellingPrice<=0)return null;
  const brand=str(x.brand,60),model=str(x.model);let photo='';
  try{if(typeof x.photo!=='string'||x.photo.length>4096)return null;const u=new URL(x.photo,CRM);
  if(u.origin!==CRM||u.username||u.password||u.search||u.hash||!/^\/api\/public\/catalogue\/photos\/[A-Za-z0-9_.~-]+$/.test(u.pathname))return null;photo=u.href;}catch{return null}
  if(!brand||!model)return null;
  const title=model.toLowerCase().startsWith(brand.toLowerCase()+' ')?model:brand+' '+model;
  return {id:x.publicListingId,title,brand,model,photo,price:x.sellingPrice,condition:str(x.condition,40),storage:str(x.storage,40),colour:str(x.colour,60),warranty:str(x.warranty,85),health:Number.isInteger(x.batteryHealth)&&x.batteryHealth>=50&&x.batteryHealth<=100?x.batteryHealth:null};
}
function validEnvelope(j){return j&&j.version==='1.0'&&j.previewOnly===false&&j.combinedCatalogue===true&&j.whatsappEnabled===true&&j.targetSite===SITE}
async function getJSON(path,fetcher){const r=await fetcher(BASE+path,{redirect:'error',cache:'no-store',headers:{Accept:'application/json'},signal:AbortSignal.timeout(6500)});if(r.status===404&&path.startsWith('/items/'))return null;if(!r.ok)throw Error('upstream');const j=await r.json();if(!validEnvelope(j))throw Error('invalid feed');return j}
async function pilotList(fetcher){const j=await getJSON('?limit=48&page=1',fetcher);
  if(!Array.isArray(j.items)||j.items.length>48||j.count!==j.items.length||!Number.isFinite(Date.parse(j.generatedAt))||Math.abs(Date.now()-Date.parse(j.generatedAt))>120000)throw Error('stale feed');
  const seen=new Set(),rows=[];for(const raw of j.items){const x=sanitize(raw);if(!x||seen.has(x.brand.toLowerCase()))continue;seen.add(x.brand.toLowerCase());rows.push(x);if(rows.length===8)break}return rows;
}
function specs(x){return [x.storage,x.colour,x.condition,x.health===null?'':x.health+'% battery health',x.warranty].filter(Boolean).join(' · ')}
function schema(x){const offer={ '@type':'Offer',priceCurrency:'INR',price:x.price,url:productURL(x.id),seller:{'@type':'Organization',name:'Root Mobiles'} };
  if(/^preowned$/i.test(x.condition))offer.itemCondition='https://schema.org/UsedCondition';
  if(/^new$/i.test(x.condition))offer.itemCondition='https://schema.org/NewCondition';
  return {'@context':'https://schema.org','@type':'Product',name:x.title,image:[x.photo],description:[x.title,specs(x),'Listed price at Root Mobiles, Coimbatore. Confirm stock before visiting.'].filter(Boolean).join('. '),brand:{'@type':'Brand',name:x.brand},offers:offer};
}
function shell(title,canonical,body,{indexable=false,description='',data=null}={}){
  const ld=data?'<script type="application/ld+json">'+JSON.stringify(data).replace(/</g,'\\u003c')+'</script>':'';
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+'</title><meta name="description" content="'+esc(description)+'"><link rel="canonical" href="'+esc(canonical)+'"><meta name="robots" content="'+(indexable?'index,follow':'noindex,follow')+'">'+ld+'<style>*{box-sizing:border-box}body{margin:0;font:16px system-ui,sans-serif;color:#171717;background:white}header{padding:18px;border-bottom:1px solid #ddd;font-weight:800}header a{color:inherit;text-decoration:none}main{max-width:900px;margin:auto;padding:18px}h1{font-size:clamp(24px,5vw,38px)}a{color:#171717}.price{font-size:1.55rem;font-weight:800}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:14px}.card{border:1px solid #ddd;border-radius:16px;overflow:hidden;padding:12px}.card img,.hero{width:100%;aspect-ratio:1/1;object-fit:contain;background:#fff8df;border-radius:10px}.hero{max-width:480px;display:block}.cta{display:inline-block;padding:15px;background:#ffd000;border-radius:12px;text-decoration:none;font-weight:800;margin:6px 4px 6px 0}.note{color:#525252}footer{padding:18px;border-top:1px solid #ddd;text-align:center}</style></head><body><header><a href="/">ROOT MOBILES</a> · Coimbatore</header><main>'+body+'</main><footer><a href="/catalogue/">Browse all stock</a> · <a href="/#visit">Visit us</a></footer></body></html>';
}
function result(status,body,indexable=false,type='text/html; charset=utf-8'){return{status,headers:{'Content-Type':type,'Cache-Control':'no-store, max-age=0','X-Robots-Tag':indexable?'index, follow':'noindex, follow','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',...(status===503?{'Retry-After':'120'}:{})},body}}
function unavailable(status,canonical){const unavailable=status===404;const title=unavailable?'Device no longer listed':'Stock check temporarily unavailable';return result(status,shell(title+' | Root Mobiles',canonical,'<h1>'+title+'</h1><p>'+(unavailable?'This device is no longer listed. Browse current alternatives.':'We cannot confirm the current price or stock right now. Please try again shortly.')+'</p><a class="cta" href="/catalogue/">Check current catalogue</a>'))}
export async function render({mode,id,indexable=false,fetcher=fetch}){
  try{
    if(mode==='product'){
      if(!idOK(id))return unavailable(404,SITE+'/discover');
      const url=productURL(id),j=await getJSON('/items/'+id,fetcher);if(j===null)return unavailable(404,url);
      const x=sanitize(j.item);if(!x||x.id!==id)throw Error('invalid item');
      const legacy='/catalogue/?product='+encodeURIComponent(x.id), title=x.title+' '+x.storage+' in Coimbatore | Root Mobiles';
      const body='<a href="/discover">← Find devices</a><h1>'+esc(x.title)+'</h1><img class="hero" src="'+esc(x.photo)+'" alt="'+esc(x.title)+'"><p class="price">'+esc(money(x.price))+'</p><p>'+esc(specs(x))+'</p><p class="note">Current catalogue listing. Confirm availability, price and pickup timing with our team before visiting.</p><a class="cta" href="'+esc(legacy)+'">Check live stock &amp; enquire</a><p>Listing reference: '+esc(x.id)+'</p>';
      return result(200,shell(title,url,body,{indexable,description:x.title+' '+specs(x)+' at Root Mobiles in Coimbatore. Check current price and availability.',data:schema(x)}),indexable);
    }
    if(mode==='directory'||mode==='sitemap'){
      const rows=await pilotList(fetcher);
      if(mode==='sitemap'){const xml='<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>'+SITE+'/discover</loc></url>'+rows.map(x=>'<url><loc>'+esc(productURL(x.id))+'</loc></url>').join('')+'</urlset>';return result(200,xml,indexable,'application/xml; charset=utf-8')}
      const body='<h1>Find phones and devices in Coimbatore</h1><p>Explore a selection of current CRM catalogue listings across brands. Confirm price, availability and pickup with our team.</p><div class="grid">'+rows.map(x=>'<article class="card"><img src="'+esc(x.photo)+'" alt="'+esc(x.title)+'"><h2><a href="/product/'+esc(x.id)+'">'+esc(x.title)+'</a></h2><p>'+esc(specs(x))+'</p><p class="price">'+esc(money(x.price))+'</p></article>').join('')+'</div><p><a class="cta" href="/catalogue/">All available stock</a></p>';
      return result(200,shell('Find phones and devices in Coimbatore | Root Mobiles',SITE+'/discover',body,{indexable,description:'Discover selected current Root Mobiles catalogue listings in Coimbatore.'}),indexable);
    }
    return unavailable(404,SITE+'/discover');
  }catch{return unavailable(503,mode==='product'&&idOK(id)?productURL(id):SITE+'/discover')}
}
export default async function handler(req,res){
  if(!['GET','HEAD'].includes(req.method)){res.statusCode=405;res.setHeader('Allow','GET, HEAD');return res.end()}
  const url=new URL(req.url,'https://www.rootmobiles.in');
  const path=url.pathname.replace(/\/$/,'');
  const match=path.match(/^\/product\/(RM-CAT-[A-F0-9]{12})$/);
  const mode=match?'product':path==='/discover'?'directory':path==='/product-sitemap.xml'?'sitemap':url.searchParams.get('mode')||req.query?.mode;
  const id=match?match[1]:url.searchParams.get('id')||req.query?.id;
  const out=await render({mode,id,indexable:process.env.VERCEL_ENV==='production'});
  res.statusCode=out.status;for(const [k,v] of Object.entries(out.headers))res.setHeader(k,v);res.end(req.method==='HEAD'?'':out.body);
}
