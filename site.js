/* Progressive enhancement. The site needs no tracker, embedded widget or remote font. */
document.documentElement.classList.add('js');
/* Keep useful fragments from older service pages when a host redirects the old paths.
   Fragments never reach the web server. Only the fixed destinations below are used. */
(() => {
  'use strict';
  function handleOldBookmark() {
    if (!location.hash) return;
    const oldAnchor=location.hash.slice(1).toLowerCase();
    let target;
    if (document.body.classList.contains('page-legal-compliance')) {
      target = new Map([
        ['indirecttaxcomplianceadvisoryservices','tax-regulatory.html#gst'],
        ['directtaxcomplianceadvisoryservices','tax-regulatory.html#direct-tax'],
        ['transferpricingcomplianceadvisoryservices','tax-regulatory.html#transfer-pricing'],
        ['corporatesecretarialcomplianceadvisoryservices','#calendar'],
        ['otherservices','#digital-filings']
      ]).get(oldAnchor);
    } else if (document.body.matches('.page-audit-assurance, .page-services')) {
      const ref = new Map([
        ['financialreportingadvisoryservices','#reporting-standards'],
        ['internalaudit','#internal-audit']
      ]).get(oldAnchor);
      if (ref) target = (document.body.classList.contains('page-services') ? 'audit-assurance.html' : '') + ref;
    }
    if (target) location.replace(target);
  }
  window.addEventListener('hashchange',handleOldBookmark);
  handleOldBookmark();
})();
(() => {
  'use strict';
  const q = (s, root = document) => root.querySelector(s);
  const all = (s, root = document) => Array.from(root.querySelectorAll(s));
  const on = (el, event, fn) => el?.addEventListener(event,fn);
  const nav = q('#main-nav'), opener = q('#nav-toggle');
  const trigger = q('#services-trigger'), panel = q('#service-menu');
  const small = window.matchMedia('(max-width: 980px)');
  const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
  const expanded = el => el.getAttribute('aria-expanded') === 'true';
  function services(open) {
    panel.hidden = !open;
    trigger.setAttribute('aria-expanded', String(open));
  }
  function menu(open) {
    opener.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('open', open);
    if (!open) services(false);
  }
  on(trigger,'click',() => services(panel.hidden));
  on(opener,'click',() => {
    const state = !expanded(opener);
    menu(state);
    if (state) q('a',nav).focus({preventScroll:true});
  });
  on(document,'click',e => {
    if (!e.target.closest('.service-nav')) services(false);
    if (!e.target.closest('.header') || e.target.closest('a')) menu(false);
  });
  on(document,'focusin',e => {
    if (!e.target.closest('.service-nav')) services(false);
    if (!e.target.closest('.header')) menu(false);
  });
  on(document,'keydown',e => {
    if (e.key !== 'Escape') return;
    if (!panel.hidden) {services(false); trigger.focus();}
    else if (expanded(opener)) {menu(false); opener.focus();}
  });
  on(trigger,'keydown',e => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      services(true);
      q('a',panel).focus();
    }
  });
  small.addEventListener?.('change',() => menu(false));
  window.addEventListener('pageshow',() => menu(false));
  all('.service-row').forEach(row => on(row,'toggle',() => {
    if (row.open) all('.service-row').forEach(sibling => {
      if (sibling !== row) sibling.open = false;
    });
  }));
  if ('IntersectionObserver' in window && motion.matches) {
    const io = new IntersectionObserver(entries => {
      let order=0;
      for (const item of entries) {
        if (!item.isIntersecting) continue;
        const el=item.target;
        if (motion.matches && !el.matches(':focus-within') && el.getBoundingClientRect().top>0) {
          el.animate([{opacity:0,transform:'translateY(36px)'},{opacity:1,transform:'translateY(0)'}],
            {duration:720,delay:Math.min(order++,4)*85,fill:'backwards',easing:'cubic-bezier(.2,.75,.18,1)'});
        }
        io.unobserve(el);
      }
    },{threshold:0,rootMargin:'0px 0px -3% 0px'});
    all('.reveal:not(.service-list),.service-row,.team-person,.topic,.dir-row,.short-list>div,.first-step').forEach(el=>io.observe(el));
  }
})();


/* Service and topic search. Terms are compared locally, with no search history. */
(() => {
  'use strict';
  const input = document.getElementById('service-search');
  if (!input) return;
  const box = input.closest('.find-service');
  const clear = box.querySelector('.clear');
  const status = document.getElementById('found');
  const none = document.getElementById('no-services');
  const normal = val => val.toLowerCase().replace(/start[\s-]*up/g,'startup')
    .replace(/book[\s-]*keeping/g,'bookkeeping').replace(/[^a-z0-9]+/g, ' ').trim();
  const groups = Array.from(document.querySelectorAll('.dir-row'), (row,index) => ({
    index,
    row, name:normal(row.querySelector('h2').textContent),
    items:Array.from(row.querySelectorAll('li'), li => ({li, label:normal(li.textContent), data:normal(li.textContent+' '+li.dataset.terms)}))
  }));
  function filter() {
    const words = normal(input.value).split(' ').filter(Boolean);
    const match = str => words.every(term => str.includes(term) || (term.length > 4 && term.endsWith('s') && str.includes(term.slice(0,-1))));
    let topics = 0;
    const directory = document.getElementById('directory');
    const ranking = [];
    for (const {row,name,items,index} of groups) {
      let visible = 0;
      let score = 0;
      for (const {li,label,data} of items) {
        const relevance = match(label) ? 4 : match(name) ? 3 : match(data) ? 2 : (match(name+' '+data) ? 1 : 0);
        li.hidden = !relevance;
        if (!li.hidden) visible++;
        score=Math.max(score,relevance);
      }
      row.hidden = !visible;
      if(visible) topics += visible;
      ranking.push({row,index,score});
    }
    const filtering = Boolean(words.length);
    directory.classList.toggle('filtering',filtering);
    ranking.sort((a,b)=>(b.score-a.score)||(a.index-b.index)).forEach(x=>directory.append(x.row));
    none.hidden = topics !== 0;
    clear.hidden = !input.value;
    status.textContent = filtering ? (topics ? topics+' matching '+(topics === 1 ? 'topic' : 'topics') : 'No matching topics') : '';
  }
  function reset(){input.value='';filter();input.focus();}
  clear.addEventListener('click',reset);
  document.getElementById('reset-search').addEventListener('click',reset);
  input.addEventListener('input',filter);
  input.addEventListener('keydown',event => { if (event.key==='Escape') reset(); });
  box.hidden=false;
  window.addEventListener('pageshow',filter);
})();

/* Deep links refer to real sections even when JavaScript is disabled. */
(() => {
  'use strict';
  const group = document.querySelector('.sector-tabs');
  if (!group) return;
  const tabs = Array.from(group.querySelectorAll('a'));
  const panels = tabs.map(a => document.getElementById(a.hash.slice(1)));
  const mobile=matchMedia('(max-width:720px)');
  const native = document.createElement('select');
  native.id = 'choose-sector';
  const choose = document.createElement('label');
  choose.className = 'sector-select';
  choose.htmlFor = native.id;
  choose.textContent = 'Choose an industry';
  choose.append(native);
  group.before(choose);
  group.setAttribute('role','tablist');
  group.setAttribute('aria-orientation','vertical');
  let active=0;
  function select(i, focus=false, updateURL=false) {
    active=i;
    tabs.forEach((t,j) => {
      t.setAttribute('aria-selected',String(i===j));
      t.tabIndex = i===j ? 0 : -1;
      panels[j].hidden = i!==j;
    });
    native.selectedIndex=i;
    if (focus) tabs[i].focus();
    if (updateURL && location.hash !== tabs[i].hash) {
      try {history.replaceState(null,'',tabs[i].hash);}
      catch {location.hash=tabs[i].hash;}
    }
  }
  tabs.forEach((t,i)=>{
    native.add(new Option(t.textContent.trim(),panels[i].id));
    t.setAttribute('role','tab');
    t.setAttribute('aria-controls',panels[i].id);
    panels[i].setAttribute('role','tabpanel');
    panels[i].tabIndex=0;
    t.addEventListener('click',e=>{
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();select(i,false,true);
    });
    t.addEventListener('keydown',e=>{
      const count=tabs.length;
      const target={ArrowDown:(i+1)%count,ArrowUp:(i-1+count)%count,Home:0,End:count-1,' ':i};
      if (Object.hasOwn(target,e.key)) {
        e.preventDefault();
        select(target[e.key],true,true);
      }
    });
  });
  native.addEventListener('change',()=>select(native.selectedIndex,false,true));
  function hashNav() {
    const i=tabs.findIndex(t=>t.hash===location.hash);
    if (i!==-1) select(i);
    else if (!location.hash) select(0);
  }
  function mode(){
    panels.forEach((el,i) => {
      if (mobile.matches) {
        el.removeAttribute('role');
        el.removeAttribute('aria-labelledby');
        el.removeAttribute('tabindex');
      } else {
        el.setAttribute('aria-labelledby',tabs[i].id);
        el.setAttribute('role','tabpanel');el.tabIndex=0;
      }
    });
    native.selectedIndex=active;
  }
  select(0);hashNav();mode();
  mobile.addEventListener?.('change',mode);
  window.addEventListener('hashchange',hashNav);
  window.addEventListener('pageshow',hashNav);
})();

(() => {
  const toc=document.querySelector('.topic-toc nav');
  if (!toc || !('IntersectionObserver' in window)) return;
  const links=Array.from(toc.querySelectorAll('a[href^="#"]'));
  const parts=links.map(t=>document.getElementById(t.hash.slice(1)));
  function highlight(){
    let current=0;
    parts.forEach((el,i)=>{ if (el && el.getBoundingClientRect().top<=innerHeight*.35+2) current=i; });
    links.forEach((a,i)=>i===current?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'));
  }
  const watcher=new IntersectionObserver(highlight,{rootMargin:'-5% 0px -65% 0px'});
  parts.forEach(p=>{if(p)watcher.observe(p);});
  highlight();
})();

/* An on-device composer. No message is included in an HTTP request or page URL. */
(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const form=byId('email-form');
  if (!form) return;
  const container = byId('write');
  const careers = container.dataset.mode === 'career';
  const topic=byId('topic'), msg=byId('message'), phone=byId('call-number');
  const agreement=byId('consent'), preview=byId('preview'), recipient=byId('recipient');
  const review=byId('draft-body'), subject=byId('draft-subject'), open=byId('open-email');
  const option = new URLSearchParams(location.search).get('topic');
  if (option && Array.from(topic.options).some(t=>t.value===option)) topic.value=option;
  async function copy(value, output, fallback) {
    try {
      await navigator.clipboard.writeText(value);
      output.textContent='Copied to clipboard.';
    } catch {
      fallback();
      output.textContent='Text selected. Use the copy command on your device.';
    }
  }
  byId('copy-address')?.addEventListener('click',()=>{
    const address=byId('address');
    copy(address.innerText.replaceAll('\n',' '),byId('address-note'),()=>{
      const range=document.createRange();range.selectNodeContents(address);
      const selection=getSelection();selection.removeAllRanges();selection.addRange(range);
    });
  });
  const consentText=agreement.closest('label').querySelector('span').textContent;
  function setError(el,key,problem){
    const err=byId(key+'-error');
    err.hidden = !problem;
    err.textContent=problem||'';
    if (problem) el.setAttribute('aria-invalid','true'); else el.removeAttribute('aria-invalid');
  }
  function updateNumber(){
    if (!phone) return;
    const requesting=form.elements.reply.value==='phone';
    byId('phone-field').hidden=!requesting;
    phone.disabled=!requesting;
    phone.required=requesting;
    if (!requesting) { phone.value=''; setError(phone,'phone',''); }
  }
  function count(){byId('char-count').textContent=msg.value.length+' / 500';}
  form.querySelectorAll('input[name=reply]').forEach(el=>el.addEventListener('change',updateNumber));
  msg.addEventListener('input',()=>{count(); setError(msg,'message','');});
  phone?.addEventListener('input',()=>setError(phone,'phone',''));
  agreement.addEventListener('change',()=>setError(agreement,'consent',''));
  function makeLink(){
    const enc=t=>encodeURIComponent(t.toWellFormed?t.toWellFormed():t.replace(/[\uD800-\uDFFF]/g,' '));
    const base='mailto:'+recipient.value+'?subject='+enc(subject.textContent);
    const body=enc(review.value.replace(/\n/g,'\r\n'));
    open.href=base+'&body='+body;
    byId('copy-note').textContent = open.href.length>1900 ?
      'For this longer message, copy the draft if your email app cuts it short.' : '';
  }
  recipient.addEventListener('change',makeLink);
  byId('copy-message').addEventListener('click',()=>copy(review.value,byId('copy-note'),()=>{
    review.focus();review.select();
  }));
  function edit(clear=false,focus=true) {
    preview.hidden=true;
    subject.textContent=''; review.value=''; open.href='mailto:'+recipient.options[0].value;
    byId('copy-note').textContent='';
    form.hidden=false;
    if(clear){
      form.reset(); msg.value='';recipient.selectedIndex=0;agreement.checked=false;
      if (phone) phone.value='';
      for (const [k,el] of [['message',msg],['phone',phone],['consent',agreement]]) if(el) setError(el,k,'');
      updateNumber();count();
    }
    if(focus) topic.focus();
  }
  byId('edit-message').addEventListener('click',()=>edit());
  byId('clear-message').addEventListener('click',()=>edit(true));
  form.addEventListener('submit',event=>{
    event.preventDefault();
    const number = phone && !phone.disabled ? phone.value.trim() : '';
    const digits = number.replace(/\D/g,'');
    const text=msg.value.trim();
    let invalid=null;
    function check(el,key,bad,reason) {
      setError(el,key,bad?reason:'');
      if(bad && !invalid) invalid=el;
    }
    if (phone) check(phone,'phone',!phone.disabled && (!/^\+?[\d ().-]+$/.test(number) || digits.length<7 || digits.length>15),'Enter a phone number with 7 to 15 digits.');
    check(msg,'message',!text || text.length>500,careers?'Add a short introduction of up to 500 characters.':'Briefly describe your enquiry in up to 500 characters.');
    check(agreement,'consent',!agreement.checked,'Please confirm that we may use your details to reply.');
    if (invalid){invalid.focus();return;}
    const selected=topic.selectedOptions[0].textContent;
    const how=careers?'':number?'\n\nPlease call me on '+number+'.':'\n\nPlease reply by email.';
    subject.textContent=(careers?'Careers':'Enquiry')+' – '+selected;
    review.value='Hello P K Rungta & Co,\n\n'+text+how+'\n\n'+consentText;
    makeLink();form.hidden=true;preview.hidden=false;
    byId('draft-heading').focus();
  });
  window.addEventListener('pagehide',()=>edit(true,false));
  updateNumber();count();container.hidden=false;
})();


/* The full biographies remain visible without dialog support. */
(() => {
 const modal=document.querySelector('#partner-view');
 if (!modal?.showModal) return;
 const wrap=modal.querySelector('.profile-detail');
 let origin;
 document.querySelectorAll('.team-person').forEach(card=>{
   const trigger=card.querySelector('.profile-open');
   card.classList.add('interactive');
   const show=()=>{
     origin=trigger;
     const title=document.createElement('h2');
     title.id='partner-name';title.textContent=trigger.textContent;
     const head=document.createElement('div');head.className='bio-head';
     const details=document.createElement('div');
     details.append(card.querySelector('.minor').cloneNode(true),title,card.querySelector('.qualification').cloneNode(true));
     head.append(card.querySelector('.portrait').cloneNode(true),details);
     wrap.replaceChildren(head,card.querySelector('.profile-info').cloneNode(true));
     modal.showModal();modal.scrollTop=0;
   };
   card.addEventListener('click',show);
 });
 modal.querySelector('.close-profile').addEventListener('click',()=>modal.close());
 modal.addEventListener('click',e=>{
   const b=modal.getBoundingClientRect();
   if(e.target===modal&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom))modal.close();
 });
 modal.addEventListener('close',()=>origin?.focus({preventScroll:true}));
})();
