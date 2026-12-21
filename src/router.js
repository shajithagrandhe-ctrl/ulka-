// History routing mounts one page fragment; shared store/dialogs/query tab stay alive.
(() => {
  window.ulkaRouter?.dispose();
  const routes=window.ulkaRoutes;
  const main=document.getElementById('main-content');
  const standalone=Boolean(window.ulkaStandalone);
  const clean=path=>path.replace(/\/+$/,'')||'/';
  const collections=new Set(perfumes.map(p=>p.collection));
  const listeners=[];let currentKey=null,currentRoute=null;
  const previousRestoration=history.scrollRestoration;
  history.scrollRestoration='manual';
  function listen(target,name,fn,options){target.addEventListener(name,fn,options);listeners.push(()=>target.removeEventListener(name,fn,options))}
  function readURL(){return standalone?new URL(location.hash.startsWith('#/')?location.hash.slice(1):'/', 'https://ulka.preview'):new URL(location.href)}
  function href(path){return standalone?'#'+path:path}
  function resolve(url){
    const pathname=clean(url.pathname);
    if(pathname.startsWith('/product/')){
      const slug=pathname.slice('/product/'.length);
      const found=perfumes.find(p=>p.slug===slug||String(p.id)===slug);
      if(found)return {path:pathname,page:'product',productSlug:found.slug,label:found.name,title:`${found.name} — ULKA`,category:'Unisex',filter:'All'};
    }
    const route=routes.find(r=>r.path===pathname);
    if(!route)return {path:pathname,page:'not-found',label:'Page not found',title:'Page not found — ULKA',category:null,filter:'All'};
    const category=route.category||(route.page==='collections'&&url.searchParams.get('category')==='Unisex'?'Unisex':null);
    const filter=collections.has(url.searchParams.get('collection'))?url.searchParams.get('collection'):'All';
    return {...route,category,filter};
  }
  function closeMenus(){
    const u=document.getElementById('utility-menu'),c=document.getElementById('collection-popover'),m=document.getElementById('menu');
    if(u)u.hidden=true;if(c)c.hidden=true;if(m)m.setAttribute('aria-expanded','false');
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
    window.ulkaDisposeHeroVideo?.();
    document.querySelectorAll('dialog[open]').forEach(dialog=>dialog.close());closeMenus();
    const template=document.getElementById('page-'+currentRoute.page);
    const fragment=template?template.content.cloneNode(true):document.createRange().createContextualFragment('<section class="not-found"><h1>Page not found</h1><a class="pill dark" href="/">Return home</a></section>');
    prepareAssets(fragment);main.replaceChildren(fragment);
    main.dataset.page=currentRoute.page;main.setAttribute('aria-label',currentRoute.label);
    document.body.dataset.screen=currentRoute.page==='home'?'home':currentRoute.page==='about'?'about':'shop';
    document.body.dataset.route=currentRoute.path;
    window.ulkaPageConfig={category:currentRoute.category,fixedCategory:currentRoute.page==='unisex',featured:currentRoute.page==='home'};
    if(currentRoute.page==='product'){
      window.ulkaRenderProductPage?.(currentRoute.productSlug);
    }else{
      render(currentRoute.page==='home'?'All':currentRoute.filter);
    }
    document.querySelectorAll('[data-nav-index]').forEach(a=>{
      const targetPath=currentRoute.page==='product'?'/collections':(currentRoute.path==='/collections'&&currentRoute.category==='Unisex'?'/unisex':currentRoute.path);
      const active=routes[Number(a.dataset.navIndex)]?.path===targetPath;
      a.classList.toggle('is-active',active);active?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current');
    });
    document.title=currentRoute.title;
    window.scrollTo({top:0,behavior:'instant'});
    if(!first)main.focus({preventScroll:true});
    const motionBtn=document.getElementById('motion');if(motionBtn)motionBtn.hidden=true;
    window.mountHeroVideo?.();
    window.dispatchEvent(new CustomEvent('ulka:route',{detail:{...currentRoute,animate:!first}}));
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
    if(value==='Unisex'){navigate('/unisex');return}
    const path=currentRoute.page==='unisex'?'/unisex':'/collections';
    const query=new URLSearchParams();
    if(value!=='All'&&collections.has(value)){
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
    const term=(input?.value||'').trim().toLowerCase();
    const matches=perfumes.filter(p=>[p.name,p.notes,p.description,p.category,p.collection].join(' ').toLowerCase().includes(term));
    if(results)results.innerHTML=matches.length?matches.map(p=>`<a href="${href('/product/'+p.slug)}"><span>${p.name}<small>${p.notes||p.description}</small></span><span>${money(p.price)} <s class="price-original">${money(p.originalPrice)}</s></span></a>`).join(''):'<p>No matching fragrances. Try Nude Vanilla, Oeno Water, or Candy Boo.</p>';
  }
  if(input)listen(input,'input',search);
  const searchBtn=document.getElementById('search');if(searchBtn)searchBtn.onclick=()=>{search();document.getElementById('search-dialog').showModal();input?.focus()};
  const menuBtn=document.getElementById('menu');if(menuBtn)menuBtn.onclick=()=>{const menu=document.getElementById('utility-menu');const open=menu.hidden;closeMenus();menu.hidden=!open;menuBtn.setAttribute('aria-expanded',String(open))};
  listen(document,'click',event=>{if(!event.target.closest('.hero-nav'))closeMenus()});
  listen(window,'keydown',event=>{if(event.key==='Escape')closeMenus()});
  window.ulkaRouter={navigate,href,current:()=>currentRoute,dispose(){listeners.forEach(remove=>remove());window.ulkaDisposeHeroVideo?.();history.scrollRestoration=previousRestoration}};
  window.ulkaGoTo=(name,filter='All')=>navigate(name==='home'?'/':name==='about'?'/about':filter==='Unisex'?'/unisex':filter==='All'?'/collections':'/collections?collection='+encodeURIComponent(filter));
  if(standalone)document.querySelectorAll('header a[href^="/"],footer a[href^="/"]').forEach(a=>a.setAttribute('href',href(a.getAttribute('href'))));
  commit(readURL());
})();
