(() => {
  'use strict';
  const nav = document.querySelector('#navlinks');
  if (!nav) return;
  const header = nav.closest('header');
  const entries = [...nav.querySelectorAll(':scope > a, :scope > details a')];
  const home = document.body.classList.contains('corporate-home');
  const fallback = nav.querySelector(home ? '[data-i="home"]' : '[data-i="products"]');
  const more = nav.querySelector('details');
  function closeMore(restoreFocus = false) {
    if (!more?.open) return;
    more.open = false;
    if (restoreFocus) more.querySelector('summary')?.focus();
  }
  const marker = document.createElement('span');
  marker.className = 'glass-indicator';
  marker.setAttribute('aria-hidden', 'true');
  nav.prepend(marker);
  const local = entries.filter(a => a.getAttribute('href').startsWith('#'))
    .map(a => ({a, section: document.getElementById(a.hash.slice(1))}))
    .filter(item => item.section && item.section.id !== 'top');
  let current = fallback, hover = null, focus = null, frame = 0, lockedUntil = 0;
  const targetFor = a => a?.closest('details')?.querySelector('summary') || a;
  function paint() {
    const target = targetFor(hover || focus || current);
    if (!target || !nav.getClientRects().length || !target.getClientRects().length) {
      nav.classList.remove('glass-ready'); return;
    }
    const bounds = nav.getBoundingClientRect(), rect = target.getBoundingClientRect();
    const inset = matchMedia('(max-width:800px)').matches ? 0 : 5;
    marker.style.transform = 'translate(' + (rect.left - bounds.left - inset) + 'px,' + (rect.top - bounds.top + 2) + 'px)';
    marker.style.width = (rect.width + inset * 2) + 'px';
    marker.style.height = Math.max(1, rect.height - 4) + 'px';
    nav.classList.add('glass-ready');
  }
  function select(a) {
    current = a || fallback;
    entries.forEach(link => {
      link.classList.toggle('active', link === current);
      if (link === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    more?.classList.toggle('active', !!current?.closest('details'));
    paint();
  }
  function sync() {
    frame = 0;
    if (performance.now() < lockedUntil) {paint(); return;}
    let active = fallback;
    const line = (header?.getBoundingClientRect().bottom || 76) + 70;
    for (const {a, section} of local) if (!section.hidden && !a.hidden && section.getBoundingClientRect().top <= line) active = a;
    select(active);
  }
  function schedule() {if (!frame) frame = requestAnimationFrame(sync);}
  const targets = [...nav.querySelectorAll(':scope > a, :scope > details > summary')];
  for (const target of targets) {
    target.addEventListener('pointerenter', e => {if (e.pointerType === 'mouse') {hover=target;paint();}});
    target.addEventListener('pointerleave', () => {hover=null;paint();});
  }
  nav.addEventListener('focusin', e => {focus=e.target.closest('a,summary');paint();});
  nav.addEventListener('focusout', () => {focus=null;paint();});
  nav.addEventListener('click', e => {
    const a=e.target.closest('a');
    if (!a || !entries.includes(a)) return;
    closeMore();
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    hover=null;focus=null;
    if (a.getAttribute('href').startsWith('#')) {
      lockedUntil=performance.now()+1100;
      select(a);
      setTimeout(schedule,1150);
    }
  });
  document.addEventListener('click', e => {if (more?.open && !more.contains(e.target)) closeMore();});
  document.addEventListener('keydown', e => {if (e.key === 'Escape' && more?.open) closeMore(more.contains(document.activeElement));});
  function resetLock(){lockedUntil=0;schedule();}
  window.addEventListener('wheel',resetLock,{passive:true});
  window.addEventListener('touchstart',resetLock,{passive:true});
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule,{passive:true});
  window.addEventListener('hashchange',schedule);
  window.addEventListener('pageshow',()=>{closeMore();resetLock();});
  if ('ResizeObserver' in window) new ResizeObserver(paint).observe(nav);
  // Keep the nested dropdown in sync with the existing mobile navigation.
  const menu = document.querySelector('#menuButton');
  if (menu) new MutationObserver(()=>{if(menu.getAttribute('aria-expanded')==='false')closeMore();paint();}).observe(menu,{attributes:true,attributeFilter:['aria-expanded']});
  if(document.fonts) document.fonts.ready.then(paint);
  sync();
})();
