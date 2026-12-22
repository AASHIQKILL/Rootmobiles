'use strict';
(() => {
  const origin = 'https://rootmobiles.co.in';
  const listPath = '/api/public/catalogue';
  const phone = '916262090959';
  const categories = ['Phones', 'Laptops', 'Tablets', 'Consoles', 'Accessories'];
  const $ = id => document.getElementById(id);
  const status = $('status'), items = $('items'), fresh = $('fresh'), freshSection = $('fresh-section'), help = $('help');
  const query = $('search'), brand = $('brand');
  const pages = $('pages'), previous = $('previous'), next = $('next'), pageLabel = $('page-label');
  const pageSize = 48;
  let page = 1;
  const rupee = new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0});
  let category = '', controller, request = 0, debounce, expires, refresh;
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
  function card(i) {
    const root = node('article','','card'), media = node('div','','media'), img = node('img');
    const box = node('div','','details'), title = i.model.toLowerCase().startsWith(i.brand.toLowerCase()+' ') ? i.model : i.brand+' '+i.model;
    img.alt = title; img.loading = 'lazy'; img.decoding = 'async'; img.referrerPolicy = 'no-referrer';
    img.addEventListener('error', () => {root.remove(); if (!fresh.childElementCount) freshSection.hidden = true;
      if (!items.childElementCount) {status.textContent = 'Product photos are unavailable right now.'; help.hidden = false;}}, {once:true});
    img.src = i.photo; media.append(img);
    box.append(node('h3',title),node('p',rupee.format(i.price),'price'));
    const spec = [i.condition,i.storage,i.colour,i.health ? i.health+'% battery health' : '',i.warranty].filter(Boolean).join(' · ');
    if (spec) box.append(node('p',spec,'spec'));
    const contact = node('a','Ask on WhatsApp','cta');
    contact.href = 'https://wa.me/'+phone+'?text='+encodeURIComponent('Hi Root Mobiles, is '+[title,i.storage,i.colour].filter(Boolean).join(' ')+' at '+rupee.format(i.price)+' still available? Ref: '+i.id);
    const detail = node('button','View details','detail-button'); detail.type='button'; detail.addEventListener('click',()=>window.dispatchEvent(new CustomEvent('root:product',{detail:{id:i.id}})));
    box.append(detail,contact);
    root.append(media,box);
    return root;
  }
  function categoryButtons() {
    $('categories').replaceChildren(...['',...categories].map(value => {
      const button = node('button',value || 'All categories'); button.type = 'button';
      button.setAttribute('aria-pressed',String(value === category));
      button.addEventListener('click', () => {
        category = value;
        for (const el of $('categories').children) el.setAttribute('aria-pressed',String(el === button));
        page = 1; load();
      });
      return button;
    }));
  }
  function clearCards() {items.replaceChildren();fresh.replaceChildren();freshSection.hidden = true;}
  function showUnavailable() {clearCards();pages.hidden = true;status.textContent = 'Live stock is unavailable right now.';help.hidden = false;}
  function addBrands(facets) {
    const options = new Set(facets.map(o=>line(o?.name,60)).filter(Boolean));
    const selected = brand.value;
    if (selected) options.add(selected);
    brand.replaceChildren(new Option('All brands',''),...[...options].sort((a,b)=>a.localeCompare(b)).map(x=>new Option(x,x)));
    brand.value = selected;
  }
  async function load(background = false) {
    clearTimeout(debounce); clearTimeout(refresh);
    const id = ++request;
    controller?.abort();
    const signal = (controller = new AbortController()).signal;
    if (!background) {clearCards(); pages.hidden = true; status.textContent = 'Checking current stock…';help.hidden = true;}
    const url = new URL(listPath, origin);
    const q = query.value.trim(); const b = brand.value;
    url.searchParams.set('limit',String(pageSize));
    url.searchParams.set('page',String(page));
    for (const [key,val] of [['q',q],['brand',b],['category',category]]) if (val) url.searchParams.set(key,val);
    try {
      const response = await fetch(url,{mode:'cors',credentials:'omit',cache:'no-store',redirect:'error',
        signal:AbortSignal.any([signal,AbortSignal.timeout(8000)]),headers:{Accept:'application/json'}});
      if (!response.ok) throw Error('Unavailable');
      const feed = await response.json();
      const age = Date.now() - Date.parse(feed.generatedAt);
      if (feed.version !== '1.0' || feed.previewOnly !== false || feed.combinedCatalogue !== true ||
          feed.whatsappEnabled !== true || feed.currency !== 'INR' || feed.targetSite !== 'https://www.rootmobiles.in' ||
          feed.source !== 'crm_inventory' || !Number.isFinite(age) || age > 60000 || age < -300000 ||
          !Array.isArray(feed.items) || feed.items.length > pageSize || feed.count !== feed.items.length ||
          feed.limit !== pageSize || feed.page !== page || !Number.isSafeInteger(feed.totalCount) || feed.totalCount < feed.count ||
          !Number.isSafeInteger(feed.totalEligibleCount) || feed.totalEligibleCount < feed.totalCount ||
          !Number.isSafeInteger(feed.totalPages) || feed.totalPages < 0 ||
          !Array.isArray(feed.facets?.brands) || !Array.isArray(feed.facets?.categories)) throw Error('Invalid feed');
      if (id !== request || signal.aborted || document.hidden) return;
      const found = [...new Map(feed.items.map(listing).filter(Boolean).map(x=>[x.id,x])).values()];
      if (page > Math.max(1,feed.totalPages)) { page = Math.max(1,feed.totalPages); load(); return; }
      addBrands(feed.facets.brands);
      const latest = !q && !b && !category && page === 1 ? found.filter(x=>x.fresh).slice(0,4) : [];
      items.replaceChildren(...found.map(card));fresh.replaceChildren(...latest.map(card));freshSection.hidden = !latest.length;
      status.textContent = found.length ? feed.totalCount.toLocaleString('en-IN')+(feed.totalCount===1?' item':' items') : 'No items match right now.';
      pages.hidden = feed.totalPages < 2;
      previous.disabled = page <= 1; next.disabled = !feed.hasMore;
      pageLabel.textContent = 'Page '+page+' of '+feed.totalPages;
      help.hidden = found.length > 0;
      clearTimeout(expires);expires = setTimeout(showUnavailable,30000);
      refresh = setTimeout(() => load(true),22000);
    } catch {if (id === request && !signal.aborted) {clearTimeout(expires);showUnavailable();refresh = setTimeout(()=>load(true),22000);}}
  }
  $('filters').addEventListener('submit',e=>{e.preventDefault();page=1;load();});
  query.addEventListener('input',()=>{clearTimeout(debounce);debounce=setTimeout(()=>{page=1;load();},250);});
  brand.addEventListener('change',()=>{page=1;load();});
  previous.addEventListener('click',()=>{if(!previous.disabled){page--;load();query.focus?.();}});
  next.addEventListener('click',()=>{if(!next.disabled){page++;load();query.focus?.();}});
  $('reset').addEventListener('click',()=>{query.value='';brand.value='';category='';page=1;categoryButtons();load();});
  document.addEventListener('visibilitychange',()=>{if (!document.hidden) load();else {++request;controller?.abort();clearTimeout(refresh);clearTimeout(expires);clearCards();}});
  window.addEventListener('pagehide',()=>{++request;controller?.abort();clearTimeout(refresh);clearTimeout(expires);clearCards();});
  window.addEventListener('pageshow',e=>{if(e.persisted)load();});
  categoryButtons();load();
})();

