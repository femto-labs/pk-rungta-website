/* The splash has no cross-visit memory. A home link or deep link goes straight in. */
(() => {
  'use strict';
  const box = document.getElementById('intro');
  const skip = document.getElementById('skip-intro');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  let timer, closeTimer, replaying = false;
  const restore = () => {
    box.hidden = true;
    box.classList.remove('depart');
    const site = document.getElementById('site');
    if (site) site.inert = false;
  };
  function dismiss(immediate = false) {
    clearTimeout(timer);
    clearTimeout(closeTimer);
    document.body.classList.remove('showing-intro');
    const returnFocus = box.contains(document.activeElement);
    const site = document.getElementById('site');
    if (site) site.inert = false;
    if (immediate || reduce.matches) restore();
    else {
      box.classList.add('depart');
      closeTimer = setTimeout(restore, 480);
    }
    if (returnFocus && site) {
      const next = replaying ? document.getElementById('replay') : document.querySelector('.skip');
      if (replaying) next?.focus({ preventScroll: true });
      else document.activeElement.blur();
    }
  }
  function show(isReplay) {
    if (!box.hidden) return;
    clearTimeout(closeTimer);
    replaying = isReplay;
    box.hidden = false;
    document.body.classList.add('showing-intro');
    const site = document.getElementById('site');
    if (site) site.inert = true;
    skip.querySelector('span').textContent = isReplay ? 'Close intro' : 'Skip intro';
    if (isReplay) skip.focus({preventScroll:true});
    if (!isReplay) timer = setTimeout(() => dismiss(), 4200);
    box.classList.toggle('replay',isReplay);
    if (!reduce.matches) {
      box.querySelectorAll('.figures dd span').forEach((num,i)=>{
      const total=Number(num.dataset.final || num.textContent);
      num.dataset.final=String(total);
      num.parentElement.setAttribute('aria-label', total+(num.nextSibling?.textContent==='+'?' plus':''));
      num.parentElement.setAttribute('aria-live','off');
      const begin=performance.now()+740+i*135;num.textContent="0";
      function count(now){
        const t=Math.max(0,Math.min(1,(now-begin)/1380));
        if(box.hidden||reduce.matches) {num.textContent=String(total);return;}
        num.textContent=String(Math.round(total*(1-(1-t)**1.4)));
        if(t<1) requestAnimationFrame(count);
      }
      requestAnimationFrame(count);
      });
    }
  }
  skip.addEventListener('click', () => dismiss(true));
  window.addEventListener('keydown', (event) => {
    if (box.hidden || box.classList.contains('depart')) return;
    if (event.key === 'Escape') { event.preventDefault(); dismiss(true); }
    if (event.key === 'Tab') { event.preventDefault(); skip.focus({preventScroll:true}); }
  });
  const onPageMove = () => { if (!box.hidden) dismiss(true); };
  window.addEventListener('wheel', onPageMove, { passive:true });
  window.addEventListener('touchmove', onPageMove, { passive:true });
  window.addEventListener('pagehide', onPageMove);
  reduce.addEventListener?.('change', () => { if (reduce.matches) dismiss(true); });
  const nav = performance.getEntriesByType?.('navigation')?.[0];
  if (!location.hash && nav?.type !== 'back_forward' && !reduce.matches) show(false);
  document.addEventListener('DOMContentLoaded', () => {
    const site = document.getElementById('site');
    if (!box.hidden && !box.classList.contains('depart')) site.inert = true;
    document.getElementById('replay')?.addEventListener('click', () => show(true));
  });
})();

