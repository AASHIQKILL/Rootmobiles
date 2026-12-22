'use strict';
(() => {
  const endpoint='https://rootmobiles.co.in/api/catalogue-prototype/analytics';
  const $=id=>document.getElementById(id);
  const consentKey='root-analytics-consent-v1',sessionKey='root-analytics-session-v1',withdrawKey='root-analytics-withdraw-v1';
  const sessionPattern=/^cat_sess_[a-f0-9]{24,48}$/, listingPattern=/^RM-CAT-[A-F0-9]{12}$/;
  const safeGet=k=>{try{return localStorage.getItem(k)}catch{return null}}, safeSet=(k,v)=>{try{localStorage.setItem(k,v);return true}catch{return false}},safeRemove=k=>{try{localStorage.removeItem(k)}catch{}};
  let consent=safeGet(consentKey)==='allow',currentId='',activeAt=0,session=null,lastBucket=-1,backoff=0;
  const banner=$('analytics-consent'),allow=$('analytics-allow'),decline=$('analytics-decline'),prefs=$('analytics-preferences'),info=$('analytics-status');
  function syncUI(){banner.hidden=!!safeGet(consentKey);decline.textContent=consent?'Withdraw analytics consent':'Decline';allow.hidden=consent;prefs.textContent=consent?'Analytics preferences · On':'Analytics preferences · Off';}
  function getSession(){
    if(!consent||safeGet(consentKey)!=='allow')return null;
    try{const prior=JSON.parse(safeGet(sessionKey)||'null');if(prior&&sessionPattern.test(prior.id)&&Number.isFinite(prior.expires)&&prior.expires>Date.now()){session=prior;return session.id}}catch{}
    if(!crypto?.getRandomValues)return null;
    const id='cat_sess_'+Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
    const next={id,expires:Date.now()+86400000};if(!safeSet(sessionKey,JSON.stringify(next)))return null;session=next;return id;
  }
  function pending(){try{return JSON.parse(safeGet(withdrawKey)||'[]').filter(x=>sessionPattern.test(x)).slice(-10)}catch{return []}}
  let withdrawing=false;
  async function retryWithdrawals(){if(withdrawing)return;withdrawing=true;try{for(const key of pending()){
    try{const r=await fetch(endpoint+'/withdraw',{method:'POST',mode:'cors',credentials:'omit',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({sessionId:key}),signal:AbortSignal.timeout(8000),keepalive:true});
      if(r.ok){const remaining=pending().filter(x=>x!==key);if(remaining.length)safeSet(withdrawKey,JSON.stringify(remaining));else safeRemove(withdrawKey);}}
    catch{}
  }}finally{withdrawing=false;if(!consent)info.textContent=pending().length?'Analytics off. Deletion will retry when connected.':'Analytics off.';}}
  function active(){return !document.hidden&&document.hasFocus()&&Date.now()-activeAt<=30000&&!!currentId&&$('shop-dialog').open;}
  function post(type,id,more={}){
    if(!consent||safeGet(consentKey)!=='allow'||!listingPattern.test(id)||Date.now()<backoff||pending().length)return;
    const sid=getSession();if(!sid)return;
    const data={consentGranted:true,sessionId:sid,publicListingId:id,eventType:type,...more};
    fetch(endpoint+'/event',{method:'POST',mode:'cors',credentials:'omit',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(8000),keepalive:true}).then(r=>{
      if(r.status===429)backoff=Date.now()+Math.max(1000,Math.min(60000,Number(r.headers.get('Retry-After')||60)*1000));
      else if(r.status===404||r.status===503)backoff=Date.now()+60000;
    }).catch(()=>{});
  }
  window.addEventListener('root:interest',e=>{
    const {type,id}=e.detail||{};
    if(type==='detail_close'){currentId='';activeAt=0;return}
    if(type==='detail_open'&&listingPattern.test(id)){currentId=id;activeAt=Date.now();lastBucket=Math.floor(Date.now()/5000);post(type,id);return}
    if(['wishlist_add','wishlist_remove','cart_add','cart_remove'].includes(type))post(type,id);
  });
  for(const kind of ['pointerdown','keydown','touchstart','scroll'])document.addEventListener(kind,()=>{if(!document.hidden&&document.hasFocus())activeAt=Date.now()},{passive:true});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){activeAt=0;lastBucket=-1}});
  window.addEventListener('blur',()=>{activeAt=0;lastBucket=-1});
  window.addEventListener('pagehide',()=>{activeAt=0;lastBucket=-1;currentId=''});
  setInterval(()=>{if(!consent||!active()){lastBucket=-1;return}const bucket=Math.floor(Date.now()/5000);if(bucket===lastBucket)return;
    if(lastBucket<0){lastBucket=bucket;return}lastBucket=bucket;post('dwell_heartbeat',currentId,{deltaSeconds:5,foregroundActive:true,bucketId:bucket});
  },5000);
  allow.addEventListener('click',()=>{if(!safeSet(consentKey,'allow')){info.textContent='Analytics unavailable in this browser; no activity collected.';return}
    consent=true;syncUI();info.textContent='Anonymous analytics enabled. You can withdraw anytime.';if(active())post('detail_open',currentId);});
  decline.addEventListener('click',()=>{
    const previous=consent;consent=false;safeSet(consentKey,'decline');
    const ids=pending();try{const stored=JSON.parse(safeGet(sessionKey)||'null');if(stored&&sessionPattern.test(stored.id))ids.push(stored.id)}catch{}
    if(session&&sessionPattern.test(session.id))ids.push(session.id);
    if(ids.length)safeSet(withdrawKey,JSON.stringify([...new Set(ids)].slice(-10)));
    safeRemove(sessionKey);session=null;lastBucket=-1;syncUI();info.textContent=previous?'Anonymous analytics withdrawn.':'Analytics off.';
    retryWithdrawals();
  });
  prefs.addEventListener('click',()=>{banner.hidden=!banner.hidden;if(!banner.hidden)banner.scrollIntoView({behavior:'smooth',block:'center'})});
  window.addEventListener('storage',e=>{if(e.key===consentKey){consent=safeGet(consentKey)==='allow';if(!consent){session=null;activeAt=0}syncUI()}});
  window.addEventListener('online',()=>retryWithdrawals());
  syncUI();if(pending().length)retryWithdrawals();
})();
