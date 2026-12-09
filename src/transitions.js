// The standalone preview uses the same three-layer reveal without external dependencies.
// The Vite entry replaces this adapter with the supplied React/GSAP component.
(() => {
  let busy=false;
  const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ease=t=>t<.5?8*t*t*t*t:1-Math.pow(-2*t+2,4)/2;
  function animate(duration,delay,update){return new Promise(resolve=>{let start;function frame(now){if(start===undefined)start=now;const elapsed=now-start-delay;if(elapsed<0){requestAnimationFrame(frame);return}const progress=Math.min(1,elapsed/duration);update(ease(progress));if(progress<1)requestAnimationFrame(frame);else resolve()}requestAnimationFrame(frame)})}
  window.ulkaNavigate=async function(action){
    if(busy)return;
    if(reduced()){action();return}
    busy=true;
    const previousFocus=document.activeElement;
    const overlay=document.createElement('dialog');overlay.className='ripple-overlay';overlay.setAttribute('aria-label','Opening screen');
    overlay.innerHTML='<div class="ripple-panel"><div class="ripple-layer" style="background:#c7c3bf"></div><div class="ripple-layer" style="background:#f5f3f0;clip-path:circle(0px at 50% 0px)"></div><div class="ripple-layer" style="background:#151515;clip-path:circle(0px at 50% 0px)"></div></div><div class="ripple-brand" aria-hidden="true">ULKA<small>BEYOND FASHION</small></div>';
    document.body.append(overlay);
    const panel=overlay.querySelector('.ripple-panel'),layers=overlay.querySelectorAll('.ripple-layer');
    overlay.addEventListener('cancel',e=>e.preventDefault());
    const previousOverflow=document.body.style.overflow;document.body.style.overflow='hidden';
    const maxRadius=Math.ceil(Math.hypot(innerWidth,innerHeight))*1.2;
    try{
      overlay.showModal();action();
      const circle=v=>`circle(${v*maxRadius}px at 50% 0px)`;
      const clip=(el,v)=>{el.style.clipPath=circle(v);el.style.webkitClipPath=circle(v)};
      const hole=v=>{const mask=`radial-gradient(circle at 50% 0px, transparent ${v*maxRadius}px, #000 ${v*maxRadius+1}px)`;panel.style.maskImage=mask;panel.style.webkitMaskImage=mask};
      hole(0);
      await Promise.all([animate(850,50,v=>clip(layers[1],v)),animate(850,320,v=>clip(layers[2],v)),animate(850,590,hole)]);
    }finally{
      overlay.close();overlay.remove();document.body.style.overflow=previousOverflow;busy=false;
      if(previousFocus instanceof HTMLElement&&previousFocus.isConnected&&!previousFocus.closest('[hidden]'))previousFocus.focus({preventScroll:true});
      document.getElementById('main-content').focus({preventScroll:true});
    }
  };
  function screen(name,filter='All',scrollTarget){
    document.querySelectorAll('dialog[open]:not(.ripple-overlay)').forEach(d=>d.close());
    document.body.dataset.screen=name;
    document.querySelector('.hero').hidden=name!=='home';
    document.getElementById('discover').hidden=name!=='home';
    document.getElementById('collection').hidden=name==='about';
    document.getElementById('story').hidden=name==='shop';
    document.querySelector('.note').hidden=name!=='home';
    if(name!=='about')render(filter);
    document.querySelector('nav').classList.remove('open');document.getElementById('menu').setAttribute('aria-expanded','false');
    document.getElementById('utility-menu').hidden=true;document.getElementById('collection-popover').hidden=true;
    const activeIndex=name==='home'?0:name==='about'?6:({All:1,Men:2,Women:3,Unisex:4})[filter]??5;
    document.querySelectorAll('[data-nav-index]').forEach(a=>{const active=Number(a.dataset.navIndex)===activeIndex;a.classList.toggle('is-active',active);active?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')});
    window.dispatchEvent(new CustomEvent('ulka:screen',{detail:{name,filter}}));
    if(scrollTarget)document.querySelector(scrollTarget).scrollIntoView({behavior:'instant'});else window.scrollTo({top:0,behavior:'instant'});
    document.title=(name==='home'?'ULKA — Beyond Fashion':name==='about'?'Our story — ULKA':(filter==='All'?'All fragrances':filter)+' — ULKA');
  }
  window.ulkaGoTo=(name,filter='All')=>window.ulkaNavigate(()=>screen(name,filter));
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href^="#"]');if(!a)return;
    const hash=a.getAttribute('href');if(!['#','#discover','#collection','#story'].includes(hash))return;
    e.preventDefault();e.stopImmediatePropagation();
    const filter=a.dataset.filter||'All',name=hash==='#story'?'about':hash==='#collection'?'shop':'home';
    window.ulkaNavigate(()=>screen(name,filter,hash==='#discover'?'#discover':undefined));
  },true);
  const input=document.getElementById('fragrance-search'),results=document.getElementById('search-results');
  function search(){const term=input.value.trim().toLowerCase();const matches=perfumes.filter(p=>[p.name,p.notes,p.category,p.collection].join(' ').toLowerCase().includes(term));results.innerHTML=matches.length?matches.map(p=>`<a href="#collection" data-filter="${p.category}"><span>${p.name}<small>${p.notes}</small></span><span>${money(p.price)}</span></a>`).join(''):'<p>No matching fragrances. Try a note such as oud or magnolia.</p>'}
  input.addEventListener('input',search);
  document.getElementById('search').onclick=()=>{search();document.getElementById('search-dialog').showModal();input.focus()};
  function closeMenus(){document.getElementById('utility-menu').hidden=true;document.getElementById('collection-popover').hidden=true;document.getElementById('menu').setAttribute('aria-expanded','false');document.querySelector('[data-fallback-collections]')?.setAttribute('aria-expanded','false');window.dispatchEvent(new CustomEvent('ulka:close-collections'))}
  document.getElementById('menu').onclick=()=>{const menu=document.getElementById('utility-menu');const open=menu.hidden;closeMenus();menu.hidden=!open;document.getElementById('menu').setAttribute('aria-expanded',String(open))};
  document.addEventListener('click',e=>{const toggle=e.target.closest('[data-fallback-collections]');if(toggle){const popup=document.getElementById('collection-popover');const open=popup.hidden;closeMenus();popup.hidden=!open;toggle.setAttribute('aria-expanded',String(open))}else if(!e.target.closest('.hero-nav'))closeMenus();const filter=e.target.closest('.filters [data-filter]');if(filter&&document.body.dataset.screen==='shop')window.dispatchEvent(new CustomEvent('ulka:screen',{detail:{name:'shop',filter:filter.dataset.filter}}))});
  window.addEventListener('keydown',e=>{if(e.key==='Escape'){closeMenus();document.getElementById('menu').focus()}});
  document.body.dataset.screen='home';
  if(!window.ulkaIntroOwnsEntry&&!document.getElementById('transition-root'))window.ulkaNavigate(()=>{});
})();
