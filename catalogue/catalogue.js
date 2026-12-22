'use strict';
(() => {
  const origin = 'https://rootmobiles.co.in';
  const listPath = '/api/public/catalogue';
  const phone = '916262090959';
  const categories = ['Phones', 'Laptops', 'Tablets', 'Consoles', 'Accessories'];
  const categoryArt = {Phones:'cat-phone',Laptops:'cat-laptop',Tablets:'cat-tablet',Consoles:'cat-game',Accessories:'cat-accessory'};
  const ranges=[['','All prices',0,Infinity],['under10','Under ₹10K',0,10000],['10to20','₹10K–20K',10000,20000],['20to40','₹20K–40K',20000,40000],['40to60','₹40K–60K',40000,60000],['60plus','₹60K+',60000,Infinity]];
  const $ = id => document.getElementById(id);
  const status = $('status'), items = $('items'), fresh = $('fresh'), freshSection = $('fresh-section'), help = $('help');
  const query = $('search'), brand = $('brand');
  const pages = $('pages'), previous = $('previous'), next = $('next'), pageLabel = $('page-label');
  const pageSize = 48, lookupLimit = 200;
  const sort=$('sort'), sortControl=$('sort-control');
  let page = 1;
  const rupee = new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0});
  let category = '', range='', controller, request = 0, debounce, expires, refresh;
  const line = (x, n = 100) => typeof x === 'string' ? x.trim().slice(0,n) : '';
  function photoURL(input) {
    if (!line(input,4096) || input.length > 4096) return '';
    try {
      const u = new URL(input, origin);
      return u.origin === origin && !u.username && !u.password && !u.search && !u.hash &&
        /^\/api\/public\/catalogue\/photos\/[A-Za-z0-9_.~-]+$/.test(u.pathname) ? u.href : '';
    } catch { return ''; }
  }
  function listing(x) {
    if (!x || !/^RM-CAT-[A-F0-9]{12}$/.test(x.publicListingId) || !categories.includes(x.category)
      || x.currency !== 'INR' || !Number.isSafeInteger(x.sellingPrice) || x.sellingPrice < 1) return null;
    const b = line(x.brand,60), m = line(x.model), photo = photoURL(x.photo);
    if (!b || !m || !photo) return null;
    return {id:x.publicListingId,brand:b,model:m,photo,price:x.sellingPrice,storage:line(x.storage,40),
      colour:line(x.colour,60),condition:line(x.condition,40),warranty:line(x.warranty,85),
      health:Number.isInteger(x.batteryHealth)&&x.batteryHealth>=50&&x.batteryHealth<=100 ? x.batteryHealth : 0,
      fresh:x.freshArrival === true};
  }
  function node(tag, text, className) {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    if (className) el.className = className;
    return el;
  }
  function icon(id,cls='icon'){const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),use=document.createElementNS('http://www.w3.org/2000/svg','use');svg.setAttribute('class',cls);svg.setAttribute('aria-hidden','true');use.setAttribute('href','#'+id);svg.append(use);return svg;}
  function wishIds(){try{const x=JSON.parse(localStorage.getItem('root-wishlist-v1')||'[]');return Array.isArray(x)?x:[]}catch{return []}}
  let wishlistSnapshot;
  function setWish(b){const saved=(wishlistSnapshot||wishIds()).includes(b.dataset.wishlistId);b.setAttribute('aria-pressed',String(saved));b.setAttribute('aria-label',(saved?'Remove ':'Save ')+b.dataset.title+(saved?' from wishlist':' to wishlist'));}
  window.addEventListener('root:wishlist-change',e=>{if(Array.isArray(e.detail?.ids))wishlistSnapshot=e.detail.ids;document.querySelectorAll('[data-wishlist-id]').forEach(setWish)});
  function card(i) {
    const root = node('article','','card'), media = node('div','','media'), img = node('img');
    const box = node('div','','details'), title = i.model.toLowerCase().startsWith(i.brand.toLowerCase()+' ') ? i.model : i.brand+' '+i.model;
    img.alt = title; img.loading = 'lazy'; img.decoding = 'async'; img.referrerPolicy = 'no-referrer';
    img.addEventListener('error', () => {root.remove(); if (!fresh.childElementCount) { freshSection.hidden=true;$('sort-all-slot').append(sortControl); }
      if (!items.childElementCount && !fresh.childElementCount) {status.textContent = 'Product photos are unavailable right now.'; help.hidden = false;}}, {once:true});
    img.src = i.photo;
    const open=()=>window.dispatchEvent(new CustomEvent('root:product',{detail:{id:i.id}}));
    const photoButton=node('button','','media-trigger');photoButton.type='button';photoButton.setAttribute('aria-label','View details for '+title);photoButton.addEventListener('click',open);photoButton.append(img);
    const wish=node('button','','card-wish');wish.type='button';wish.dataset.wishlistId=i.id;wish.dataset.title=title;wish.append(icon('i-heart'));setWish(wish);wish.addEventListener('click',()=>window.dispatchEvent(new CustomEvent('root:wishlist-toggle',{detail:{id:i.id}})));media.append(photoButton,wish);
    if(i.condition)box.append(node('p',i.condition,'condition-chip'));
    const h=node('h3','','card-title'),detail=node('button',title);detail.type='button';detail.setAttribute('aria-label','View details: '+title);detail.addEventListener('click',open);h.append(detail);box.append(h,node('p',rupee.format(i.price),'price'));
    const spec=[i.storage,i.colour,i.health?i.health+'% battery':''].filter(Boolean).join(' · ');if(spec)box.append(node('p',spec,'spec'));if(i.warranty){const w=node('p','','warranty');w.append(icon('i-shield'),node('span',i.warranty));box.append(w)}
    const contact=node('a','','cta');contact.setAttribute('aria-label','Enquire on WhatsApp about '+title);contact.append(icon('i-chat'),node('span','Enquire'));contact.href='https://wa.me/'+phone+'?text='+encodeURIComponent('Hi Root Mobiles, is '+[title,i.storage,i.colour].filter(Boolean).join(' ')+' at '+rupee.format(i.price)+' still available? Ref: '+i.id);
    box.append(node('div','','card-spacer'),contact);
    root.append(media,box);
    return root;
  }
  function categoryButtons() {
    $('all-categories').setAttribute('aria-pressed',String(!category));
    $('categories').replaceChildren(...categories.map(value => {
      const button=node('button');button.type='button';button.dataset.category=value;button.append(icon(categoryArt[value],'category-art'),node('span',value==='Consoles'?'Gaming':value));button.setAttribute('aria-pressed',String(value===category));button.addEventListener('click',()=>selectCategory(value));return button;
    }));
  }
  function selectCategory(value){category=value;page=1;$('all-categories').setAttribute('aria-pressed',String(!category));for(const el of $('categories').children)el.setAttribute('aria-pressed',String(el.dataset.category===category));load()}
  function priceButtons(){ $('price-filters').replaceChildren(...ranges.map(([value,label])=>{const b=node('button',label,'price-chip');b.type='button';b.dataset.range=value;b.setAttribute('aria-pressed',String(value===range));b.addEventListener('click',()=>{range=value;page=1;for(const el of $('price-filters').children)el.setAttribute('aria-pressed',String(el.dataset.range===range));load()});return b}));
  }
  function clearCards() {items.replaceChildren();fresh.replaceChildren();freshSection.hidden=true;$('sort-all-slot').append(sortControl);}
  function showUnavailable() {clearCards();pages.hidden = true;status.textContent = 'Live stock is unavailable right now.';help.hidden = false;}
  function addBrands(facets) {
    const options = new Set(facets.map(o=>line(o?.name,60)).filter(Boolean));
    const selected = brand.value;
    if (selected) options.add(selected);
    brand.replaceChildren(new Option('All brands',''),...[...options].sort((a,b)=>a.localeCompare(b)).map(x=>new Option(x,x)));
    brand.value = selected;
  }
  async function fetchPage(p,limit,signal,q,b) {
    const url=new URL(listPath,origin);url.searchParams.set('limit',String(limit));url.searchParams.set('page',String(p));
    for(const [key,val] of [['q',q],['brand',b],['category',category]])if(val)url.searchParams.set(key,val);
    const response=await fetch(url,{mode:'cors',credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.any([signal,AbortSignal.timeout(8000)]),headers:{Accept:'application/json'}});
    if(!response.ok)throw Error('Unavailable');const feed=await response.json(),age=Date.now()-Date.parse(feed.generatedAt);
    if(feed.version!=='1.0'||feed.previewOnly!==false||feed.combinedCatalogue!==true||feed.whatsappEnabled!==true||feed.currency!=='INR'||feed.targetSite!=='https://www.rootmobiles.in'||feed.source!=='crm_inventory'||!Number.isFinite(age)||age>60000||age< -300000||!Array.isArray(feed.items)||feed.items.length>limit||feed.count!==feed.items.length||feed.limit!==limit||feed.page!==p||!Number.isSafeInteger(feed.totalCount)||feed.totalCount<feed.count||!Number.isSafeInteger(feed.totalEligibleCount)||feed.totalEligibleCount<feed.totalCount||!Number.isSafeInteger(feed.totalPages)||feed.totalPages<0||!Array.isArray(feed.facets?.brands)||!Array.isArray(feed.facets?.categories))throw Error('Invalid feed');
    return feed;
  }
  async function load(background = false) {
    clearTimeout(debounce); clearTimeout(refresh);
    const id = ++request;
    controller?.abort();
    const signal = (controller = new AbortController()).signal;
    if (!background) {clearCards(); pages.hidden = true; status.textContent = 'Checking current stock…';help.hidden = true;}
    const q=query.value.trim(),b=brand.value,expanded=Boolean(range||sort.value!=='recent');
    try{
      let feed=await fetchPage(expanded?1:page,expanded?lookupLimit:pageSize,signal,q,b),found,totalCount,totalPages,hasMore;
      if(expanded){
        if(feed.totalPages>50)throw Error('Narrow filter');
        const raw=[...feed.items];
        // The public API stays paginated; aggregate only matching query/category/brand results.
        // Limit parallel requests and reject inconsistent snapshots instead of silently filtering one page.
        for(let p=2;p<=feed.totalPages;p+=3){const results=await Promise.all(Array.from({length:Math.min(3,feed.totalPages-p+1)},(_,j)=>fetchPage(p+j,lookupLimit,signal,q,b)));for(const f of results){if(f.totalCount!==feed.totalCount||f.totalPages!==feed.totalPages)throw Error('Stock changed while checking');raw.push(...f.items)}}
        if(new Set(raw.map(x=>x?.publicListingId)).size!==feed.totalCount||raw.length!==feed.totalCount)throw Error('Incomplete lookup');
        const [,,min,max]=ranges.find(x=>x[0]===range)||ranges[0];
        let filtered=raw.map(listing).filter(Boolean).filter(i=>i.price>=min&&i.price<max);
        if(sort.value==='price-asc')filtered.sort((a,b)=>a.price-b.price||a.id.localeCompare(b.id));
        if(sort.value==='price-desc')filtered.sort((a,b)=>b.price-a.price||a.id.localeCompare(b.id));
        totalCount=filtered.length;totalPages=Math.ceil(totalCount/pageSize);page=Math.min(page,Math.max(1,totalPages));hasMore=page<totalPages;found=filtered.slice((page-1)*pageSize,page*pageSize);
      }else{
        if(page>Math.max(1,feed.totalPages)){page=Math.max(1,feed.totalPages);load();return}
        found=[...new Map(feed.items.map(listing).filter(Boolean).map(x=>[x.id,x])).values()];totalCount=feed.totalCount;totalPages=feed.totalPages;hasMore=feed.hasMore;
      }
      if(id!==request||signal.aborted||document.hidden)return;
      addBrands(feed.facets.brands);
      const latest=!q&&!b&&!expanded&&page===1?found.filter(x=>x.fresh).slice(0,4):[];
      const latestIds=new Set(latest.map(x=>x.id));
      fresh.replaceChildren(...latest.map(card));freshSection.hidden=!latest.length;
      (latest.length?$('sort-fresh-slot'):$('sort-all-slot')).append(sortControl);
      items.replaceChildren(...found.filter(x=>!latestIds.has(x.id)).map(card));
      $('all-title').textContent=(q||b||category||expanded)?'Matching products':'All Stock';
      status.textContent=found.length?totalCount.toLocaleString('en-IN')+(totalCount===1?' item':' items'):'No items match right now.';
      pages.hidden=totalPages<2;previous.disabled=page<=1;next.disabled=!hasMore;pageLabel.textContent='Page '+page+' of '+totalPages;
      help.hidden=found.length>0;clearTimeout(expires);expires=setTimeout(showUnavailable,30000);refresh=setTimeout(()=>load(true),22000);
    }catch{if(id===request&&!signal.aborted){clearTimeout(expires);showUnavailable();refresh=setTimeout(()=>load(true),22000);}}
  }
  $('filters').addEventListener('submit',e=>{e.preventDefault();page=1;load();});
  query.addEventListener('input',()=>{clearTimeout(debounce);debounce=setTimeout(()=>{page=1;load();},250);});
  brand.addEventListener('change',()=>{page=1;load();});
  sort.addEventListener('change',()=>{page=1;load()});
  $('all-categories').addEventListener('click',()=>selectCategory(''));
  $('filter-toggle').addEventListener('click',()=>{const panel=$('filter-panel');panel.hidden=!panel.hidden;$('filter-toggle').setAttribute('aria-expanded',String(!panel.hidden))});
  previous.addEventListener('click',()=>{if(!previous.disabled){page--;load();$('all-stock').scrollIntoView?.({block:'start'});}});
  next.addEventListener('click',()=>{if(!next.disabled){page++;load();$('all-stock').scrollIntoView?.({block:'start'});}});
  $('reset').addEventListener('click',()=>{query.value='';brand.value='';category='';range='';sort.value='recent';page=1;categoryButtons();priceButtons();load();});
  document.addEventListener('visibilitychange',()=>{if (!document.hidden) load();else {++request;controller?.abort();clearTimeout(refresh);clearTimeout(expires);clearCards();}});
  window.addEventListener('pagehide',()=>{++request;controller?.abort();clearTimeout(refresh);clearTimeout(expires);clearCards();});
  window.addEventListener('pageshow',e=>{if(e.persisted)load();});
  categoryButtons();priceButtons();load();
})();

