// History routing mounts one page fragment; shared store/dialogs stay alive.
(() => {
  window.ulkaRouter?.dispose();
  const routes=window.ulkaRoutes;
  const main=document.getElementById('main-content');
  const standalone=Boolean(window.ulkaStandalone);
  const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clean=path=>path.replace(/\/+$/,'')||'/';
  const gender=new Set(perfumes.map(p=>p.category));
  const collections=new Set(perfumes.map(p=>p.collection));
  const listeners=[];let currentKey=null,currentRoute=null,animation;
  const previousRestoration=history.scrollRestoration;
  history.scrollRestoration='manual';
  function listen(target,name,fn,options){target.addEventListener(name,fn,options);listeners.push(()=>target.removeEventListener(name,fn,options))}
  function readURL(){return standalone?new URL(location.hash.startsWith('#/')?location.hash.slice(1):'/', 'https://ulka.preview'):new URL(location.href)}
  function href(path){return standalone?'#'+path:path}
  function resolve(url){
    const route=routes.find(r=>r.path===clean(url.pathname));
    if(!route)return {path:clean(url.pathname),page:'not-found',label:'Page not found',title:'Page not found — ULKA',category:null,filter:'All'};
    const category=route.category||(route.page==='collections'&&gender.has(url.searchParams.get('category'))?url.searchParams.get('category'):null);
    const filter=collections.has(url.searchParams.get('collection'))?url.searchParams.get('collection'):'All';
    return {...route,category,filter};
  }
  function closeMenus(){
    document.getElementById('utility-menu').hidden=true;
    document.getElementById('collection-popover').hidden=true;
    document.getElementById('menu').setAttribute('aria-expanded','false');
  }
  function prepareAssets(fragment){
    fragment.querySelectorAll('img[src],video[src],[poster]').forEach(element=>{
      for(const attr of ['src','poster']){const key=element.getAttribute(attr);if(key&&window.ulkaAssets?.[key])element.setAttribute(attr,window.ulkaAssets[key])}
    });
    if(standalone)fragment.querySelectorAll('a[href^="/"]').forEach(a=>a.setAttribute('href',href(a.getAttribute('href'))));
  }
  function commit(url){
    const key=clean(url.pathname)+url.search;
    if(key===currentKey){window.scrollTo({top:0,behavior:'instant'});return}
    const first=currentKey===null;currentKey=key;currentRoute=resolve(url);
    window.ulkaDisposeHeroVideo?.();animation?.cancel();
    document.querySelectorAll('dialog[open]').forEach(dialog=>dialog.close());closeMenus();
    const template=document.getElementById('page-'+currentRoute.page);
    const fragment=template?template.content.cloneNode(true):document.createRange().createContextualFragment('<section class="not-found"><h1>Page not found</h1><a class="pill dark" href="/">Return home</a></section>');
    prepareAssets(fragment);main.replaceChildren(fragment);
    main.dataset.page=currentRoute.page;main.setAttribute('aria-label',currentRoute.label);
    document.body.dataset.screen=currentRoute.page==='home'?'home':currentRoute.page==='about'?'about':'shop';
    document.body.dataset.route=currentRoute.path;
    window.ulkaPageConfig={category:currentRoute.category,fixedCategory:currentRoute.page==='men'||currentRoute.page==='women',featured:currentRoute.page==='home'};
    const filters=main.querySelector('.filters');
    if(filters&&window.ulkaPageConfig.fixedCategory){
      const allowed=['All',...new Set(perfumes.filter(p=>p.category===currentRoute.category).map(p=>p.collection))];
      filters.replaceChildren(...allowed.map(value=>{const button=document.createElement('button');button.dataset.filter=value;button.textContent=value;return button}));
    }
    render(currentRoute.page==='home'?'All':currentRoute.filter);
    document.querySelectorAll('[data-nav-index]').forEach(a=>{
      const active=routes[Number(a.dataset.navIndex)]?.path===currentRoute.path;
      a.classList.toggle('is-active',active);active?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current');
    });
    document.title=currentRoute.title;
    window.scrollTo({top:0,behavior:'instant'});
    if(!first)main.focus({preventScroll:true});
    if(!first&&!reduced()&&main.animate)animation=main.animate([{opacity:.6,transform:'translateY(4px)'},{opacity:1,transform:'translateY(0)'}],{duration:180,easing:'ease-out'});
    window.mountHeroVideo?.();
    window.dispatchEvent(new CustomEvent('ulka:route',{detail:currentRoute}));
    window.dispatchEvent(new CustomEvent('ulka:screen',{detail:{name:document.body.dataset.screen,filter:currentRoute.filter}}));
  }
  function navigate(path,{replace=false}={}){
    const base=standalone?readURL():location.href;
    const url=new URL(path,base);
    if(!standalone&&url.origin!==location.origin)return;
    const target=clean(url.pathname)+url.search;
    if(currentKey!==target)history[replace?'replaceState':'pushState']({...(history.state&&typeof history.state==='object'?history.state:{}),ulkaRoute:target},'',href(target));
    commit(url);
  }
  function filterTo(value){
    if(value==='Men'||value==='Women'){navigate('/'+value.toLowerCase());return}
    const path=currentRoute.page==='men'||currentRoute.page==='women'?currentRoute.path:'/collections';
    const query=new URLSearchParams();
    if(value==='Unisex')query.set('category','Unisex');
    else if(value!=='All'&&collections.has(value)){
      if(path==='/collections'&&currentRoute.category)query.set('category',currentRoute.category);
      query.set('collection',value);
    }
    navigate(path+(query.size?'?'+query.toString():''));
  }
  listen(document,'click',event=>{
    if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    const a=event.target.closest('a[href]');
    if(a&&!a.hasAttribute('download')&&(!a.target||a.target==='_self')){
      const raw=a.getAttribute('href');
      if(raw.startsWith('#')&&!raw.startsWith('#/'))return;
      const url=new URL(standalone&&raw.startsWith('#/')?raw.slice(1):raw,standalone?readURL():location.href);
      if(url.origin!==(standalone?'https://ulka.preview':location.origin))return;
      event.preventDefault();event.stopImmediatePropagation();navigate(url.pathname+url.search);return;
    }
    const filter=event.target.closest('button[data-filter]');
    if(filter){event.preventDefault();event.stopImmediatePropagation();filterTo(filter.dataset.filter)}
  },true);
  listen(window,'popstate',()=>commit(readURL()));
  if(standalone)listen(window,'hashchange',()=>commit(readURL()));
  const input=document.getElementById('fragrance-search'),results=document.getElementById('search-results');
  function search(){
    const term=input.value.trim().toLowerCase();
    const matches=perfumes.filter(p=>[p.name,p.notes,p.description,p.category,p.collection].join(' ').toLowerCase().includes(term));
    results.innerHTML=matches.length?matches.map(p=>`<a href="${href(p.category==='Unisex'?'/collections?category=Unisex':'/'+p.category.toLowerCase())}"><span>${p.name}<small>${p.notes||p.description}</small></span><span>${money(p.price)}</span></a>`).join(''):'<p>No matching fragrances. Try a note such as oud or magnolia.</p>';
  }
  listen(input,'input',search);
  document.getElementById('search').onclick=()=>{search();document.getElementById('search-dialog').showModal();input.focus()};
  document.getElementById('menu').onclick=()=>{const menu=document.getElementById('utility-menu');const open=menu.hidden;closeMenus();menu.hidden=!open;document.getElementById('menu').setAttribute('aria-expanded',String(open))};
  listen(document,'click',event=>{if(!event.target.closest('.hero-nav'))closeMenus()});
  listen(window,'keydown',event=>{if(event.key==='Escape')closeMenus()});
  window.ulkaRouter={navigate,href,current:()=>currentRoute,dispose(){listeners.forEach(remove=>remove());window.ulkaDisposeHeroVideo?.();animation?.cancel();history.scrollRestoration=previousRestoration}};
  // Keep the former public helper's destinations working for existing integrations.
  window.ulkaGoTo=(name,filter='All')=>navigate(name==='home'?'/':name==='about'?'/about':filter==='Men'?'/men':filter==='Women'?'/women':filter==='Unisex'?'/collections?category=Unisex':filter==='All'?'/collections':'/collections?collection='+encodeURIComponent(filter));
  if(standalone)document.querySelectorAll('header a[href^="/"],footer a[href^="/"]').forEach(a=>a.setAttribute('href',href(a.getAttribute('href'))));
  commit(readURL());
})();
