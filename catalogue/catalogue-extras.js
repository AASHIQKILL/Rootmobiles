'use strict';
(() => {
  const api='https://rootmobiles.co.in', base='/api/public/catalogue/items/', website='https://www.rootmobiles.in/catalogue/', phone='916262090959';
  const $=id=>document.getElementById(id), dialog=$('shop-dialog'), content=$('shop-content'), heading=$('shop-title');
  const idOK=id=>typeof id==='string'&&/^RM-CAT-[A-F0-9]{12}$/.test(id);
  const money=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(n);
  let seq=0, mode='', openedId='', detailTimer, cartExpiry;
  const interest=(type,id)=>window.dispatchEvent(new CustomEvent('root:interest',{detail:{type,id}}));
  const read=(key)=>{try{const r=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(r)?[...new Set(r.filter(idOK))].slice(0,12):[]}catch{return []}};
  const data={saved:read('root-wishlist-v1'),cart:read('root-cart-v1')};
  const store=()=>{for(const k of Object.keys(data))try{localStorage.setItem(k==='saved'?'root-wishlist-v1':'root-cart-v1',JSON.stringify(data[k]))}catch{};for(const [id,count] of [['saved-count',data.saved.length],['cart-count',data.cart.length],['header-cart-count',data.cart.length]]){const el=$(id);if(el){el.textContent=count;el.hidden=count===0}}window.dispatchEvent(new CustomEvent('root:wishlist-change',{detail:{ids:[...data.saved]}}));};
  const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
  const button=(text,fn,cls='sheet-button')=>{const b=el('button',text,cls);b.type='button';b.addEventListener('click',fn);return b};
  const line=(x,n=100)=>typeof x==='string'?x.trim().slice(0,n):'';
  function photoURL(input){try{if(typeof input!=='string'||input.length>4096)return '';const u=new URL(input,api);return u.origin===api&&!u.username&&!u.password&&!u.search&&!u.hash&&/^\/api\/public\/catalogue\/photos\/[A-Za-z0-9_.~-]+$/.test(u.pathname)?u.href:''}catch{return ''}}
  function validate(d,id){if(!d||d.version!=='1.0'||d.previewOnly!==false||d.combinedCatalogue!==true||d.whatsappEnabled!==true||d.targetSite!=='https://www.rootmobiles.in')return null;
    const x=d.item;if(!x||x.publicListingId!==id||!window.RootCatalogueCategories.some(c=>c.key===x.category&&c.browse)||x.currency!=='INR'||!Number.isSafeInteger(x.sellingPrice)||x.sellingPrice<=0)return null;
    const brand=line(x.brand,60),model=line(x.model),photo=photoURL(x.photo);if(!brand||!model||!photo)return null;
    const photos=[...new Set([photo,...(Array.isArray(x.photos)?x.photos.slice(0,20).map(a=>photoURL(a?.url)).filter(Boolean):[])])];
    const title=model.toLowerCase().startsWith(brand.toLowerCase()+' ')?model:brand+' '+model;
    const spec=[line(x.condition,40),line(x.storage,40),line(x.colour,60),Number.isInteger(x.batteryHealth)&&x.batteryHealth>=50&&x.batteryHealth<=100?x.batteryHealth+'% battery health':'',line(x.warranty,85)].filter(Boolean).join(' · ');
    return {id,title,price:x.sellingPrice,photos,spec,storage:line(x.storage,40),colour:line(x.colour,60)};
  }
  async function get(id){if(!idOK(id))return null;const r=await fetch(api+base+id,{mode:'cors',credentials:'omit',cache:'no-store',redirect:'error',headers:{Accept:'application/json'},signal:AbortSignal.timeout(8000)});
    if(r.status===404)return null;if(!r.ok)throw Error('Stock check failed');return validate(await r.json(),id);}
  function wa(rows){const msg=rows.length===1?'Hi Root Mobiles, is '+[rows[0].title,rows[0].storage,rows[0].colour].filter(Boolean).join(' ')+' at '+money(rows[0].price)+' still available? Ref: '+rows[0].id:'Hi Root Mobiles, I would like to enquire about:\n'+rows.map((x,i)=>`${i+1}. ${[x.title,x.storage,x.colour].filter(Boolean).join(' ')} — ${money(x.price)} (Ref: ${x.id})`).join('\n')+'\nPlease confirm availability and prices.';return 'https://wa.me/'+phone+'?text='+encodeURIComponent(msg)}
  function priceAlert(i){const name=[i.title,i.storage,i.colour].filter(Boolean).join(' ');const msg='Hi Root Mobiles, please notify me on WhatsApp if the price drops on '+name+'. Current listed price: '+money(i.price)+'. Ref: '+i.id+'. This is a price-alert request for this product.';return 'https://wa.me/'+phone+'?text='+encodeURIComponent(msg)}
  function begin(m,title){interest('detail_close',openedId);clearInterval(detailTimer);clearTimeout(cartExpiry);mode=m;heading.textContent=title;content.replaceChildren(el('p','Checking current stock…','sheet-note'));if(!dialog.open)dialog.showModal();return ++seq}
  function updateURL(id){const u=new URL(location.href);if(id)u.searchParams.set('product',id);else u.searchParams.delete('product');history.replaceState(null,'',u.href)}
  function share(i){const url=website+'?product='+encodeURIComponent(i.id);if(navigator.share){navigator.share({title:i.title,url}).catch(()=>{});return}
    if(navigator.clipboard?.writeText){navigator.clipboard.writeText(url).then(()=>notice('Product link copied.')).catch(()=>showLink(url));return}showLink(url);}
  function showLink(url){const input=el('input');input.value=url;input.readOnly=true;input.className='share-url';input.setAttribute('aria-label','Copy this product link');content.append(input);input.select()}
  function notice(t){let n=content.querySelector('.sheet-message');if(!n){n=el('p','','sheet-message sheet-note');content.append(n)}n.textContent=t}
  function toggle(k,id){const list=data[k];if(list.includes(id)){data[k]=list.filter(x=>x!==id);store();interest(k==='saved'?'wishlist_remove':'cart_remove',id);return false}if(list.length>=12){notice('You can save up to 12 products. Remove one to add another.');return list.includes(id)}list.push(id);store();interest(k==='saved'?'wishlist_add':'cart_add',id);return true}
  function actionLink(rows,text){const a=el('a',text,'cta');a.href=wa(rows);a.rel='noopener';return a}
  function showUnavailable(){interest('detail_close',openedId);content.replaceChildren(el('p','This device is sold, reserved, or no longer available.','sheet-note'),button('Back to catalogue',()=>dialog.close()))}
  function renderProduct(i){heading.textContent=i.title;let index=0;
    const image=el('img',null,'gallery-main');image.alt=i.title;image.referrerPolicy='no-referrer';
    const counter=el('span','', 'gallery-index');const show=()=>{image.src=i.photos[index];counter.textContent=(index+1)+' / '+i.photos.length};show();
    const pv=button('‹ Previous',()=>{index=(index+i.photos.length-1)%i.photos.length;show()});const nx=button('Next ›',()=>{index=(index+1)%i.photos.length;show()});
    const controls=el('div',null,'gallery-controls');controls.append(pv,counter,nx);controls.hidden=i.photos.length<2;
    let touchX;image.addEventListener('touchstart',e=>{touchX=e.changedTouches[0].clientX},{passive:true});image.addEventListener('touchend',e=>{const delta=e.changedTouches[0].clientX-touchX;if(Math.abs(delta)>45){index=(index+(delta<0?1:i.photos.length-1))%i.photos.length;show()}},{passive:true});
    const total=el('p',money(i.price),'price'), specs=el('p',i.spec,'spec');
    const actions=el('div',null,'sheet-actions');
    const save=button(data.saved.includes(i.id)?'♥ Saved':'♡ Wishlist',()=>{save.textContent=toggle('saved',i.id)?'♥ Saved':'♡ Wishlist'});
    const cart=button(data.cart.includes(i.id)?'✓ In enquiry cart':'Add to enquiry cart',()=>{cart.textContent=toggle('cart',i.id)?'✓ In enquiry cart':'Add to enquiry cart'});
    const alert=el('a','Request price-drop alert','cta');alert.href=priceAlert(i);alert.rel='noopener';
    actions.append(save,cart,button('Share product',()=>share(i)),alert);
    const contact=actionLink([i],'Ask on WhatsApp');const note=el('p','Stock and prices can change. Confirm before visiting. Send a price-alert request on WhatsApp to ask our team for updates on this product.','sheet-note');
    content.replaceChildren(image,controls,total,specs,actions,contact,note);interest('detail_open',i.id);
    try{const key='root-recent-v1',old=JSON.parse(sessionStorage.getItem(key)||'[]'),recent=[i.id,...(Array.isArray(old)?old.filter(x=>idOK(x)&&x!==i.id):[])].slice(0,4);sessionStorage.setItem(key,JSON.stringify(recent));window.dispatchEvent(new CustomEvent('root:recent-change'))}catch{}
    let last=i;
    detailTimer=setInterval(async()=>{if(document.hidden||!dialog.open||mode!=='product'||openedId!==i.id)return;let s=seq;
      try{const current=await get(i.id);if(s!==seq)return;if(!current){clearInterval(detailTimer);showUnavailable();return}
        if(current.price!==last.price||current.spec!==last.spec||current.title!==last.title){total.textContent=money(current.price);specs.textContent=current.spec;contact.href=wa([current]);alert.href=priceAlert(current);last=current;notice('Stock information refreshed.')}
      }catch{if(s===seq){clearInterval(detailTimer);contact.removeAttribute('href');alert.removeAttribute('href');interest('detail_close',openedId);notice('Cannot confirm current availability. Reopen this product to check.')}}},22000);
  }
  async function openProduct(id){if(!idOK(id))return;const s=begin('product','Product details');openedId=id;updateURL(id);
    try{const i=await get(id);if(s!==seq)return;if(i)renderProduct(i);else showUnavailable()}catch{if(s===seq)content.replaceChildren(el('p','Unable to check this device right now.','sheet-note'),button('Retry',()=>openProduct(id)))}
  }
  async function openList(k){updateURL('');openedId='';const s=begin(k,k==='saved'?'Wishlist':'Enquiry cart');const ids=[...data[k]];
    if(!ids.length){content.replaceChildren(el('p','Nothing added yet. Browse the catalogue to get started.','sheet-note'));return}
    let rows;
    try{rows=await Promise.all(ids.map(get))}catch{if(s===seq)content.replaceChildren(el('p','Current stock could not be checked.','sheet-note'),button('Retry',()=>openList(k)));return}
    if(s!==seq)return;content.replaceChildren();const valid=[];
    rows.forEach((x,idx)=>{const row=el('div',null,'cart-row'),info=el('div');const id=ids[idx];
      if(x){valid.push(x);const img=el('img');img.src=x.photos[0];img.alt=x.title;img.referrerPolicy='no-referrer';row.append(img);info.append(el('strong',x.title),el('p',money(x.price),'price'),button('View',()=>openProduct(id)))}else info.append(el('strong','No longer available'),el('p','Remove this item from your list.','sheet-note'));
      row.append(info,button('Remove',()=>{data[k]=data[k].filter(y=>y!==id);store();interest(k==='saved'?'wishlist_remove':'cart_remove',id);openList(k)}));content.append(row)});
    if(k==='cart'&&valid.length){content.append(el('p','Indicative total: '+money(valid.reduce((n,x)=>n+x.price,0)),'price'),el('p','This is an enquiry, not an order or reservation.','sheet-note'));
      let b=button('Prepare WhatsApp enquiry',async()=>{b.disabled=true;try{const checked=(await Promise.all(valid.map(x=>get(x.id)))).filter(Boolean);if(s!==seq)return;if(checked.length!==valid.length||checked.some((x,i)=>x.price!==valid[i].price)){openList(k);return}
        const url=actionLink(checked,'Open WhatsApp enquiry');b.replaceWith(url);cartExpiry=setTimeout(()=>{if(s===seq){url.removeAttribute('href');notice('Prices need refreshing. Reopen the cart.')}},30000)
      }catch{if(s===seq){b.disabled=false;notice('Could not recheck stock. Try again.')}}});content.append(b)}
  }
  window.addEventListener('root:product',e=>openProduct(e.detail?.id));
  let wishToastTimer;
  window.addEventListener('root:wishlist-toggle',e=>{const id=e.detail?.id;if(!idOK(id))return;const before=data.saved.includes(id);const toast=$('wishlist-toast');if(toast){clearTimeout(wishToastTimer);if(!before&&data.saved.length>=12){toast.textContent='You can save up to 12 products.';toast.hidden=false;wishToastTimer=setTimeout(()=>toast.hidden=true,2500);return}}const after=toggle('saved',id);if(toast){toast.textContent=after?'Saved to wishlist':'Removed from wishlist';toast.hidden=false;wishToastTimer=setTimeout(()=>toast.hidden=true,1800)}});
  $('header-cart')?.addEventListener('click',()=>openList('cart'));
  $('saved-open').addEventListener('click',()=>openList('saved'));$('cart-open').addEventListener('click',()=>openList('cart'));$('sheet-close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>{interest('detail_close',openedId);++seq;clearInterval(detailTimer);clearTimeout(cartExpiry);mode='';openedId='';updateURL('')});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&dialog.open){if(mode==='product'&&openedId)openProduct(openedId);else if(mode==='cart'||mode==='saved')openList(mode)}});
  store();const shared=new URL(location.href).searchParams.get('product');if(idOK(shared))openProduct(shared);
})();
