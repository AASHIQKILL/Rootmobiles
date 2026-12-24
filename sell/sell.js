'use strict';
(() => {
  const data=window.ROOT_SELL, phone='916262090959', $=id=>document.getElementById(id);
  const stage=$('sell-stage'), bar=$('sell-progress'), stepText=$('sell-step'), back=$('sell-back'), chosen=$('sell-chosen');
  const steps=['category','brand','model','storage','condition','plan','review'];
  const faults={
    Phones:['Screen cracked','Lines, spots or display fault','Touch problem','Battery drains fast','Charging problem','Camera problem','Speaker or mic problem','Face ID / fingerprint not working','Network or Wi-Fi problem','Buttons not working','Back glass broken','Water damage','Repaired before / part changed'],
    Laptops:['Screen cracked','Lines, spots or display fault','Keyboard or trackpad problem','Battery drains fast','Charging problem','Webcam or speaker problem','Ports not working','Hinge damage','Heating or slow','Water damage','Repaired before / part changed'],
    Tablets:['Screen cracked','Lines, spots or display fault','Touch problem','Battery drains fast','Charging problem','Camera problem','Speaker or mic problem','Bent body','Water damage','Repaired before / part changed'],
    Consoles:['Controller drift or fault','Disc drive problem','Heating or loud fan','HDMI / display problem','Turns off by itself','Water damage','Repaired before / part changed'],
    Accessories:['Not charging','Battery drains fast','Sound problem','Screen cracked','Connection problem','Water damage','Repaired before / part changed']
  };
  const bodies=[['Like new','No visible marks'],['Good','Light marks from normal use'],['Fair','Clear scratches or small dents'],['Damaged','Cracks, bends or heavy dents']];
  const blank=()=>({category:'',brand:'',model:'',storage:'',power:'',faults:[],noFaults:false,body:'',battery:'',extras:[],goal:'Sell',want:'',handover:'',area:'',owner:false});
  let s=blank(), step=0;

  const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n};
  const button=(text,cls,fn)=>{const b=el('button',text,cls);b.type='button';b.addEventListener('click',fn);return b};
  function art(id){const ns='http://www.w3.org/2000/svg',v=document.createElementNS(ns,'svg'),u=document.createElementNS(ns,'use');v.setAttribute('class','category-art');v.setAttribute('aria-hidden','true');u.setAttribute('href','#'+id);v.append(u);return v}
  const title=()=>!s.model?s.brand:(!s.brand||s.model.toLowerCase().startsWith(s.brand.toLowerCase())?s.model:s.brand+' '+s.model);
  const skip=i=>steps[i]==='storage'&&!data[s.category]?.storage.length;

  function go(i,push=true){step=i;if(push)history.pushState({sell:i,s},'');render();$('sell-tool').scrollIntoView({block:'start'});stage.querySelector('h2')?.focus({preventScroll:true})}
  function next(){let i=step+1;if(skip(i))i++;go(i)}
  back.addEventListener('click',()=>{let i=step-1;if(skip(i))i--;go(Math.max(0,i))});
  window.addEventListener('popstate',e=>{if(Number.isInteger(e.state?.sell)){s={...blank(),...e.state.s};go(e.state.sell,false)}});

  function heading(text,note){const h=el('h2',text);h.tabIndex=-1;stage.append(h);if(note)stage.append(el('p',note,'sell-note'))}
  // One-tap choices that move to the next step.
  function choices(list,current,pick,cls='sell-chips'){const box=el('div','',cls);for(const v of list){const b=button(v,'sell-chip',()=>pick(v));if(v===current)b.classList.add('on');box.append(b)}return box}
  // Radio or checkbox group that stays on the page.
  function group(label,name,options,type,isOn,change,note){const f=el('fieldset','','sell-group');f.append(el('legend',label));if(note)f.append(el('p',note,'sell-note'));const box=el('div','','sell-options');
    for(const o of options){const [v,hint]=Array.isArray(o)?o:[o],l=el('label','','sell-option'),i=el('input');i.type=type;i.name=name;i.value=v;i.checked=isOn(v);i.addEventListener('change',()=>change(v,i.checked,f));const t=el('span');t.append(el('strong',v));if(hint)t.append(el('small',hint));l.append(i,t);box.append(l)}
    f.append(box);return f}
  function field(label,value,placeholder,max,change){const l=el('label','','sell-field');l.append(el('span',label));const i=el('input');i.type='text';i.maxLength=max;i.value=value;i.placeholder=placeholder;i.autocomplete='off';i.addEventListener('input',()=>change(i.value.trim()));l.append(i);return l}
  function proceed(text,check){const err=el('p','','sell-error');err.setAttribute('role','alert');stage.append(err,button(text,'cta sell-next',()=>{const m=check();err.textContent=m||'';if(!m)next()}))}

  const views={
    category(){heading('What do you want to sell?','Choose your device to begin. No sign-up needed.');const box=el('div','','sell-types');
      for(const [key,d] of Object.entries(data)){const b=button('','sell-type',()=>{if(s.category!==key)s={...blank(),category:key,goal:s.goal};next()});b.append(art(d.art),el('span',d.label));if(s.category===key)b.classList.add('on');box.append(b)}stage.append(box)},
    brand(){heading('Which brand?');const pick=v=>{if(s.brand!==v){s.brand=v;s.model='';s.storage=''}next()};stage.append(choices([...Object.keys(data[s.category].brands)],s.brand,pick,'sell-brands'),button('My brand is not listed','sell-link',()=>pick('')))},
    model(){const list=data[s.category].brands[s.brand]||[];heading('Which model?',list.length?'Search or tap your model. You can also type it in.':'Type the model name. It is usually in Settings or on the box.');
      const f=el('form','','sell-model'),i=el('input');i.type='text';i.maxLength=80;i.autocomplete='off';i.setAttribute('aria-label','Model name');i.placeholder=list.length?'Search '+s.brand+' models':s.brand?(data[s.category].typed||'Type your model'):'Brand and model';i.value=list.includes(s.model)?'':s.model;
      const use=el('button','Use this','cta');use.type='submit';f.append(i,use);const holder=el('div'),pick=v=>{if(s.model!==v){s.model=v;s.storage=''}next()};
      const draw=()=>{const q=i.value.trim().toLowerCase(),hits=list.filter(m=>m.toLowerCase().includes(q));use.hidden=!i.value.trim();holder.replaceChildren(hits.length?choices(hits,s.model,pick):el('p',list.length?'Not in our list. Tap "Use this" to continue with what you typed.':'','sell-note'))};
      i.addEventListener('input',draw);f.addEventListener('submit',e=>{e.preventDefault();const v=i.value.trim();if(!v)return;pick(list.find(m=>m.toLowerCase()===v.toLowerCase())||v)});stage.append(f,holder);draw()},
    storage(){heading('How much storage?','Check Settings if you are not sure.');stage.append(choices([...data[s.category].storage,'Not sure'],s.storage,v=>{s.storage=v;next()}))},
    condition(){heading('What condition is it in?','Honest answers help us give a closer price.');
      stage.append(group('Does it turn on?','power',['Yes','No'],'radio',v=>s.power===v,v=>{s.power=v}));
      const none='No problems',all=faults[s.category];
      stage.append(group('Any problems? Tick all that apply','faults',[none,...all],'checkbox',v=>v===none?s.noFaults:s.faults.includes(v),(v,on,f)=>{const boxes=[...f.querySelectorAll('input')];
        if(v===none){s.noFaults=on;if(on){s.faults=[];boxes.slice(1).forEach(b=>b.checked=false)}}else{s.faults=on?[...s.faults,v]:s.faults.filter(x=>x!==v);if(on){s.noFaults=false;boxes[0].checked=false}}}));
      stage.append(group('How does the body look?','body',bodies,'radio',v=>s.body===v,v=>{s.body=v}));
      if(s.category==='Phones'&&s.brand==='Apple')stage.append(group('Battery health','battery',['90% or more','80–89%','Below 80%','Not sure'],'radio',v=>s.battery===v,v=>{s.battery=v},'Settings → Battery → Battery Health'));
      stage.append(group('What do you have with it?','extras',['Original box','Bill / invoice','Original charger','Brand warranty left'],'checkbox',v=>s.extras.includes(v),(v,on)=>{s.extras=on?[...s.extras,v]:s.extras.filter(x=>x!==v)}));
      proceed('Continue',()=>!s.power?'Please tell us if it turns on.':!s.noFaults&&!s.faults.length?'Please tick any problems, or choose "No problems".':!s.body?'Please choose how the body looks.':'')},
    plan(){heading('What would you like to do?');const want=field('Which device do you want?',s.want,'e.g. iPhone 15 128 GB',80,v=>{s.want=v});want.hidden=s.goal!=='Exchange';
      stage.append(group('Sell or exchange','goal',[['Sell','Get paid for your device'],['Exchange','Put its value towards another device']],'radio',v=>s.goal===v,v=>{s.goal=v;want.hidden=v!=='Exchange'}),want);
      stage.append(group('How will you hand it over?','handover',[['Visit the showroom','GP Tower, Gandhipuram. Open daily, 10 AM – 9 PM'],['Doorstep pickup','Coimbatore only. Our team confirms the time'],['Send by courier','For customers outside Coimbatore']],'radio',v=>s.handover===v,v=>{s.handover=v}));
      stage.append(field('Your area or city',s.area,'e.g. Peelamedu',60,v=>{s.area=v}));
      const l=el('label','','sell-option sell-own'),i=el('input');i.type='checkbox';i.checked=s.owner;i.addEventListener('change',()=>{s.owner=i.checked});l.append(i,el('span','This device is mine, or I have the owner’s permission to sell it.'));stage.append(l);
      proceed('Review details',()=>!s.handover?'Please choose how you will hand it over.':s.handover!=='Visit the showroom'&&!s.area?'Please enter your area or city.':!s.owner?'Please confirm that you can sell this device.':'')},
    review(){heading('Check and send','WhatsApp opens with these details filled in. Tap send, then add 3 or 4 clear photos.');const dl=el('dl','','sell-review');
      for(const [k,v,to] of rows()){const d=el('div'),dt=el('dt',k),dd=el('dd',v),e=button('Edit','sell-edit',()=>go(steps.indexOf(to)));e.setAttribute('aria-label','Edit '+k.toLowerCase());d.append(dt,dd,e);dl.append(d)}stage.append(dl);
      const a=el('a','Get my price on WhatsApp','cta sell-next');a.href='https://wa.me/'+phone+'?text='+encodeURIComponent(message());a.target='_blank';a.rel='noopener';stage.append(a,el('p','You get an estimate first. The final price is confirmed after we check the device in person. Never send your passcode, passwords or OTP.','sell-note'),button('Start again','sell-link',()=>{s=blank();go(0)}))}
  };
  function rows(){const r=[['Device',title(),'model']];if(s.storage)r.push(['Storage',s.storage,'storage']);
    r.push(['Turns on',s.power,'condition'],['Problems',s.noFaults?'None':s.faults.join(', '),'condition'],['Body',s.body,'condition']);if(s.battery)r.push(['Battery health',s.battery,'condition']);
    r.push(['Comes with',s.extras.join(', ')||'Device only','condition'],['I want to',s.goal==='Exchange'?'Exchange'+(s.want?' for '+s.want:''):'Sell','plan'],['Handover',s.handover+(s.area?' – '+s.area:''),'plan']);return r}
  function message(){return 'Hi Root Mobiles, I want a price for my '+data[s.category].label.toLowerCase()+'.\n\n'+rows().map(([k,v])=>k+': '+v).join('\n')+'\n\nI will send photos now.'}

  function render(){stage.replaceChildren();views[steps[step]]();back.hidden=step===0;const pct=Math.round((step+1)/steps.length*100);bar.style.width=pct+'%';stepText.textContent='Step '+(step+1)+' of '+steps.length;chosen.textContent=step>1?[title()||data[s.category].label,s.storage].filter(Boolean).join(' · '):''}

  // Links such as /sell/?category=Phones&brand=Apple open at the right step.
  const p=new URL(location.href).searchParams,c=p.get('category'),b=p.get('brand');
  if(p.get('goal')==='exchange')s.goal='Exchange';
  if(Object.hasOwn(data,c||'')){s.category=c;step=1;if(Object.hasOwn(data[c].brands,b||'')){s.brand=b;step=2}}
  if(Number.isInteger(history.state?.sell)&&history.state.s){s={...blank(),...history.state.s};step=history.state.sell}
  history.replaceState({sell:step,s},'');render();$('sell-tool').hidden=false;
  // Keep typed answers when the customer goes back or refreshes.
  stage.addEventListener('change',()=>{const e=stage.querySelector('.sell-error');if(e)e.textContent=''});
  stage.addEventListener('change',()=>history.replaceState({sell:step,s},''));stage.addEventListener('input',()=>history.replaceState({sell:step,s},''));
})();
