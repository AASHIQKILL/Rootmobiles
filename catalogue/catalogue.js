'use strict';
(() => {
  const origin = 'https://rootmobiles.co.in';
  const listPath = '/api/public/catalogue';
  const phone = '916262090959';
  const categoryRows=window.RootCatalogueCategories;
  const categoryMap=new Map(categoryRows.map(x=>[x.key,x]));
  const categories=categoryRows.map(x=>x.key);
  const canBrowse=key=>categoryMap.get(key)?.browse===true;
  const categoryLabel=key=>categoryMap.get(key)?.label||'stock';
  const categoryContact=key=>'https://wa.me/'+phone+'?text='+encodeURIComponent('Hi Root Mobiles, do you have any '+categoryLabel(key).toLowerCase()+' available? Please reply here.');
  const homeMode=document.body.dataset.home==='true';
  const ranges=[['','All prices',0,Infinity],['under10','Under ₹10K',0,10000],['10to20','₹10K–20K',10000,20000],['20to40','₹20K–40K',20000,40000],['40to60','₹40K–60K',40000,60000],['60plus','₹60K+',60000,Infinity]];
  const homeRanges=[['under15','Under ₹15K',0,15000],['15to30','₹15K–30K',15000,30000],['30to50','₹30K–50K',30000,50000],['50plus','₹50K+',50000,Infinity]];
  const allRanges=[...ranges,...homeRanges];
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
    if (!x || !/^RM-CAT-[A-F0-9]{12}$/.test(x.publicListingId) || !canBrowse(x.category)
      || x.currency !== 'INR' || !Number.isSafeInteger(x.sellingPrice) || x.sellingPrice < 1) return null;
    const b = line(x.brand,60), m = line(x.model), photo = photoURL(x.photo);
    if (!b || !m || !photo) return null;
    return {id:x.publicListingId,brand:b,model:m,photo,price:x.sellingPrice,storage:line(x.storage,40),
      colour:line(x.colour,60),condition:line(x.condition,40),warranty:line(x.warranty,85),
      health:Number.isInteger(x.batteryHealth)&&x.batteryHealth>=50&&x.batteryHealth<=100 ? x.batteryHealth : 0,
      category:x.category,fresh:x.freshArrival === true};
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
    img.alt = title; img.loading = homeMode ? 'eager' : 'lazy'; img.decoding = homeMode ? 'sync' : 'async'; img.referrerPolicy = 'no-referrer';
    img.addEventListener('error', () => {root.remove(); if (!fresh.childElementCount) { freshSection.hidden=true;if(!homeMode)$('sort-all-slot').append(sortControl); }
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
      const button=node('button');button.type='button';button.dataset.category=value;button.append(icon(categoryMap.get(value).icon,'category-art'),node('span',categoryLabel(value)));button.setAttribute('aria-pressed',String(value===category));button.addEventListener('click',()=>selectCategory(value));return button;
    }));
  }
  function selectCategory(value){category=value;page=1;const u=new URL(location.href);if(value)u.searchParams.set('category',value);else u.searchParams.delete('category');history.replaceState(null,'',u.href);$('all-categories').setAttribute('aria-pressed',String(!category));for(const el of $('categories').children)el.setAttribute('aria-pressed',String(el.dataset.category===category));load()}
  function priceButtons(){ const extra=homeRanges.find(x=>x[0]===range);$('price-filters').replaceChildren(...(extra?[ranges[0],extra,...ranges.slice(1)]:ranges).map(([value,label])=>{const b=node('button',label,'price-chip');b.type='button';b.dataset.range=value;b.setAttribute('aria-pressed',String(value===range));b.addEventListener('click',()=>{range=value;page=1;priceButtons();load()});return b}));
  }
  function clearCards() {items.replaceChildren();fresh.replaceChildren();freshSection.hidden=true;$('sort-all-slot').append(sortControl);}
  function updateHelp(key){if(homeMode)return;help.href=categoryContact(key);help.textContent='Ask about '+categoryLabel(key).toLowerCase()+' on WhatsApp';}
  function showUnavailable() {clearCards();pages.hidden = true;status.textContent = 'Live stock is unavailable right now.';updateHelp(category);help.hidden = false;}
  function showEnquiry(message){clearCards();pages.hidden=true;$('all-title').textContent=categoryLabel(category);status.textContent=message;updateHelp(category);help.hidden=false;}
  function setupExpansion(){
    document.querySelectorAll('.category-expand').forEach(btn=>{
      const row=$(btn.getAttribute('aria-controls'));
      if(!row)return;
      const controls=node('div','','category-scroll-controls');
      const prev=node('button','‹','category-scroll-arrow');prev.type='button';prev.setAttribute('aria-label','Scroll categories left');prev.setAttribute('aria-controls',row.id);
      const next=node('button','›','category-scroll-arrow');next.type='button';next.setAttribute('aria-label','Scroll categories right');next.setAttribute('aria-controls',row.id);
      const center=node('div','','category-scroll-center');
      const hint=node('span','Swipe to explore','category-scroll-hint');hint.setAttribute('aria-hidden','true');
      const track=node('div','','category-scroll-track');track.setAttribute('aria-hidden','true');
      const thumb=node('span','','category-scroll-thumb');track.append(thumb);center.append(hint,track);
      controls.append(prev,center,next);row.after(controls);
      function update(){
        const max=row.scrollWidth-row.clientWidth;
        const expanded=row.classList.contains('category-expanded');
        controls.hidden=expanded||max<=2;
        const x=Math.min(Math.max(row.scrollLeft,0),Math.max(max,0));
        prev.disabled=x<=2;next.disabled=max<=2||x>=max-2;
        const width=Math.min(row.clientWidth/Math.max(row.scrollWidth,1),1)*100;
        thumb.style.width=width+'%';thumb.style.left=(max>0?x/max*(100-width):0)+'%';
      }
      function move(direction){
        const tile=row.firstElementChild;
        const gap=parseFloat(getComputedStyle(row).columnGap)||0;
        const step=tile?Math.max(tile.offsetWidth+gap,1):row.clientWidth;
        const distance=step*Math.max(1,Math.floor(row.clientWidth/step)-1);
        row.scrollBy({left:direction*distance,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
      }
      prev.addEventListener('click',()=>move(-1));next.addEventListener('click',()=>move(1));
      row.addEventListener('scroll',update,{passive:true});
      window.addEventListener('resize',update,{passive:true});
      if('ResizeObserver' in window)new ResizeObserver(update).observe(row);
      new MutationObserver(()=>requestAnimationFrame(update)).observe(row,{childList:true});
      btn.addEventListener('click',()=>{
        const expanded=btn.getAttribute('aria-expanded')!=='true';
        btn.setAttribute('aria-expanded',String(expanded));btn.textContent=expanded?'Show less':'View all';
        row.classList.toggle('category-expanded',expanded);if(!expanded)row.scrollLeft=0;
        requestAnimationFrame(update);
      });
      requestAnimationFrame(update);
    });
  }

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
    updateHelp(category);
    if(category&&!canBrowse(category)){clearTimeout(expires);showEnquiry('Ask our team about '+categoryLabel(category).toLowerCase()+'. Online availability is not confirmed.');return}
    const q=query.value.trim(),b=brand.value,expanded=Boolean(range||sort.value!=='recent');
    try{
      let feed=await fetchPage(expanded?1:page,expanded?lookupLimit:pageSize,signal,q,b),found,totalCount,totalPages,hasMore;
      if(category&&!feed.facets.categories.some(x=>x?.name===category)){if(id===request&&!signal.aborted){clearTimeout(expires);showEnquiry('Online availability for '+categoryLabel(category).toLowerCase()+' is not confirmed yet.');refresh=setTimeout(()=>load(true),22000);}return}
      if(expanded){
        if(feed.totalPages>50)throw Error('Narrow filter');
        const raw=[...feed.items];
        // The public API stays paginated; aggregate only matching query/category/brand results.
        // Limit parallel requests and reject inconsistent snapshots instead of silently filtering one page.
        for(let p=2;p<=feed.totalPages;p+=3){const results=await Promise.all(Array.from({length:Math.min(3,feed.totalPages-p+1)},(_,j)=>fetchPage(p+j,lookupLimit,signal,q,b)));for(const f of results){if(f.totalCount!==feed.totalCount||f.totalPages!==feed.totalPages)throw Error('Stock changed while checking');raw.push(...f.items)}}
        if(new Set(raw.map(x=>x?.publicListingId)).size!==feed.totalCount||raw.length!==feed.totalCount)throw Error('Incomplete lookup');
        const [,,min,max]=allRanges.find(x=>x[0]===range)||ranges[0];
        let filtered=raw.map(listing).filter(Boolean).filter(i=>!category||i.category===category).filter(i=>i.price>=min&&i.price<max);
        if(sort.value==='price-asc')filtered.sort((a,b)=>a.price-b.price||a.id.localeCompare(b.id));
        if(sort.value==='price-desc')filtered.sort((a,b)=>b.price-a.price||a.id.localeCompare(b.id));
        totalCount=filtered.length;totalPages=Math.ceil(totalCount/pageSize);page=Math.min(page,Math.max(1,totalPages));hasMore=page<totalPages;found=filtered.slice((page-1)*pageSize,page*pageSize);
      }else{
        if(page>Math.max(1,feed.totalPages)){page=Math.max(1,feed.totalPages);load();return}
        found=[...new Map(feed.items.map(listing).filter(Boolean).filter(x=>!category||x.category===category).map(x=>[x.id,x])).values()];totalCount=feed.totalCount;totalPages=feed.totalPages;hasMore=feed.hasMore;
      }
      if(id!==request||signal.aborted||document.hidden)return;
      addBrands(feed.facets.brands);
      const latest=!q&&!b&&!expanded&&page===1?found.filter(x=>x.fresh).slice(0,4):[];
      const latestIds=new Set(latest.map(x=>x.id));
      fresh.replaceChildren(...latest.map(card));freshSection.hidden=!latest.length;
      (latest.length?$('sort-fresh-slot'):$('sort-all-slot')).append(sortControl);
      items.replaceChildren(...found.filter(x=>!latestIds.has(x.id)).map(card));
      $('all-title').textContent=category?categoryLabel(category):(q||b||expanded)?'Matching products':'All Stock';
      const includesHidden=!category&&!expanded&&feed.facets.categories.some(x=>!canBrowse(x?.name)&&Number(x?.count)>0);
      status.textContent=found.length?(includesHidden?'Showing current products':totalCount.toLocaleString('en-IN')+(totalCount===1?' item':' items')):(!category&&includesHidden?'No confirmed retail products on this page.':'No items match right now.');
      pages.hidden=totalPages<2;previous.disabled=page<=1;next.disabled=!hasMore;pageLabel.textContent='Page '+page+' of '+totalPages;
      help.hidden=found.length>0;clearTimeout(expires);expires=setTimeout(showUnavailable,30000);refresh=setTimeout(()=>load(true),22000);
    }catch{if(id===request&&!signal.aborted){clearTimeout(expires);showUnavailable();refresh=setTimeout(()=>load(true),22000);}}
  }
  function homePage(){
    const hstatus=$('home-search-status'), results=$('home-results'), brands=$('home-brands'), searchAll=$('search-all');
    const recentSection=$('home-recent'),recentGrid=$('recent-items'),clearRecent=$('clear-recent');
    let freshController,searchController,recentController,freshSeq=0,searchSeq=0,recentSeq=0,timer,expiry,searchExpiry,recentExpiry,refresh;
    const distinct=rows=>[...new Map(rows.map(listing).filter(Boolean).map(x=>[x.id,x])).values()];
    function renderBrands(facets){const names=[...new Set(facets.map(o=>line(o?.name,60)).filter(Boolean))].sort((a,b)=>a.localeCompare(b));if(!names.length)return;
      brands.replaceChildren(...names.map(name=>{const a=node('a',name);a.href='./catalogue/?brand='+encodeURIComponent(name);return a}));}
    function failFresh(){fresh.replaceChildren();status.textContent='Live stock is unavailable right now.';help.hidden=false;freshSection.hidden=true;}
    async function loadFresh(){const seq=++freshSeq;freshController?.abort();const signal=(freshController=new AbortController()).signal;clearTimeout(refresh);
      try{const feed=await fetchPage(1,48,signal,'','');if(seq!==freshSeq||signal.aborted||document.hidden)return;
        const unique=new Map();for(const item of distinct(feed.items).filter(x=>x.fresh)){const key=(item.brand+' '+item.model).toLowerCase();if(!unique.has(key))unique.set(key,item)}
        const newest=[...unique.values()],firstByBrand=[],seenBrands=new Set();for(const product of newest){const name=product.brand.toLowerCase();if(!seenBrands.has(name)){seenBrands.add(name);firstByBrand.push(product)}}const arr=[...firstByBrand,...newest.filter(x=>!firstByBrand.includes(x))].slice(0,4);fresh.replaceChildren(...arr.map(card));freshSection.hidden=!arr.length;
        status.textContent=arr.length?'':'No fresh arrivals right now. Explore all current stock.';help.hidden=arr.length>0;
        renderBrands(feed.facets.brands);clearTimeout(expiry);expiry=setTimeout(failFresh,30000);
      }catch{if(seq===freshSeq&&!signal.aborted)failFresh()}
      if(seq===freshSeq&&!document.hidden)refresh=setTimeout(()=>{loadFresh();loadRecent()},22000);
    }
    function clearSearch(){++searchSeq;searchController?.abort();clearTimeout(searchExpiry);items.replaceChildren();results.hidden=true;}
    async function runSearch(){const q=query.value.trim();if(!q){clearSearch();return}const seq=++searchSeq;searchController?.abort();const signal=(searchController=new AbortController()).signal;
      results.hidden=false;items.replaceChildren();hstatus.textContent='Checking current stock…';searchAll.href='./catalogue/?q='+encodeURIComponent(q);
      try{const f=await fetchPage(1,8,signal,q,'');if(seq!==searchSeq||signal.aborted||document.hidden)return;const rows=distinct(f.items).slice(0,4);
        items.replaceChildren(...rows.map(card));hstatus.textContent=rows.length?(f.facets.categories.some(x=>!canBrowse(x?.name)&&Number(x?.count)>0)?'Matching current products':f.totalCount.toLocaleString('en-IN')+' matching '+(f.totalCount===1?'item':'items')):'No available devices match that search.';clearTimeout(searchExpiry);searchExpiry=setTimeout(()=>{items.replaceChildren();hstatus.textContent='Search results expired. View all to check current stock.'},30000);
      }catch{if(seq===searchSeq&&!signal.aborted)hstatus.textContent='Unable to check stock. Try exploring the catalogue.'}}
    query.addEventListener('input',()=>{clearTimeout(timer);++searchSeq;searchController?.abort();clearTimeout(searchExpiry);if(!query.value.trim()){clearSearch();return}timer=setTimeout(runSearch,260)});
    const recentIds=()=>{try{const a=JSON.parse(sessionStorage.getItem('root-recent-v1')||'[]');return Array.isArray(a)?[...new Set(a.filter(id=>typeof id==='string'&&/^RM-CAT-[A-F0-9]{12}$/.test(id)))].slice(0,4):[]}catch{return []}};
    async function loadRecent(){const ids=recentIds(),seq=++recentSeq;recentController?.abort();clearTimeout(recentExpiry);recentGrid.replaceChildren();recentSection.hidden=true;if(!ids.length)return;
      const signal=(recentController=new AbortController()).signal;
      try{const rows=await Promise.all(ids.map(async id=>{const r=await fetch(origin+listPath+'/items/'+id,{mode:'cors',credentials:'omit',cache:'no-store',redirect:'error',headers:{Accept:'application/json'},signal:AbortSignal.any([signal,AbortSignal.timeout(8000)])});if(!r.ok)return null;const d=await r.json();if(d.version!=='1.0'||d.previewOnly!==false||d.combinedCatalogue!==true||d.whatsappEnabled!==true||d.targetSite!=='https://www.rootmobiles.in'||d.item?.publicListingId!==id)return null;return listing(d.item)}));
        if(seq!==recentSeq||signal.aborted||document.hidden)return;const valid=rows.filter(Boolean);recentGrid.replaceChildren(...valid.map(card));recentSection.hidden=!valid.length;recentExpiry=setTimeout(()=>{recentGrid.replaceChildren();recentSection.hidden=true},30000)
      }catch{}
    }
    clearRecent.addEventListener('click',()=>{try{sessionStorage.removeItem('root-recent-v1')}catch{}loadRecent()});
    window.addEventListener('root:recent-change',loadRecent);
    function pause(){++freshSeq;++recentSeq;freshController?.abort();recentController?.abort();clearTimeout(timer);clearTimeout(refresh);clearTimeout(expiry);clearTimeout(recentExpiry);clearSearch();fresh.replaceChildren();recentGrid.replaceChildren();recentSection.hidden=true;}
    document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else{loadFresh();loadRecent();if(query.value.trim())runSearch()}});
    window.addEventListener('pagehide',pause);window.addEventListener('pageshow',e=>{if(e.persisted){loadFresh();loadRecent();if(query.value.trim())runSearch()}});
    loadFresh();loadRecent();
  }
  setupExpansion();
  if(homeMode){homePage();return}
  const initial=new URL(location.href).searchParams;
  query.value=line(initial.get('q'),100);
  const initialBrand=line(initial.get('brand'),60);if(initialBrand){brand.append(new Option(initialBrand,initialBrand));brand.value=initialBrand}
  if(categories.includes(initial.get('category')))category=initial.get('category');
  if(allRanges.some(x=>x[0]===initial.get('range')))range=initial.get('range');
  if(brand.value)$('filter-panel').hidden=false;
  if(brand.value)$('filter-toggle').setAttribute('aria-expanded','true');
  $('filters').addEventListener('submit',e=>{e.preventDefault();page=1;load();});
  query.addEventListener('input',()=>{clearTimeout(debounce);debounce=setTimeout(()=>{page=1;load();},250);});
  brand.addEventListener('change',()=>{page=1;load();});
  sort.addEventListener('change',()=>{page=1;load()});
  $('all-categories').addEventListener('click',()=>selectCategory(''));
  $('filter-toggle').addEventListener('click',()=>{const panel=$('filter-panel');panel.hidden=!panel.hidden;$('filter-toggle').setAttribute('aria-expanded',String(!panel.hidden))});
  previous.addEventListener('click',()=>{if(!previous.disabled){page--;load();$('all-stock').scrollIntoView?.({block:'start'});}});
  next.addEventListener('click',()=>{if(!next.disabled){page++;load();$('all-stock').scrollIntoView?.({block:'start'});}});
  $('reset').addEventListener('click',()=>{query.value='';brand.value='';category='';range='';sort.value='recent';page=1;const u=new URL(location.href);for(const k of ['category','q','brand','range'])u.searchParams.delete(k);history.replaceState(null,'',u.href);categoryButtons();priceButtons();load();});
  document.addEventListener('visibilitychange',()=>{if (!document.hidden) load();else {++request;controller?.abort();clearTimeout(refresh);clearTimeout(expires);clearCards();}});
  window.addEventListener('pagehide',()=>{++request;controller?.abort();clearTimeout(refresh);clearTimeout(expires);clearCards();});
  window.addEventListener('pageshow',e=>{if(e.persisted)load();});
  categoryButtons();priceButtons();load();
})();

