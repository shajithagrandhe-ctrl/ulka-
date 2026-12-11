const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {JSDOM,VirtualConsole}=require('jsdom');
const html=fs.readFileSync('index.html','utf8');
const expected={'/':3,'/about':0,'/collections':30,'/men':9,'/women':9,'/unisex':12};
const tick=()=>new Promise(resolve=>setTimeout(resolve,25));
async function load(route,reduced=false){
 const errors=[];const console=new VirtualConsole();console.on('jsdomError',error=>errors.push(error.message));
 const dom=new JSDOM(html,{url:'https://ulka.test'+route,runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:console,beforeParse(w){
  w.KeyframeEffect=class{};w.Animation=class{cancel(){}play(){}pause(){}};w.Image.prototype.decode=()=>Promise.resolve();w.IntersectionObserver=class{observe(){}disconnect(){}};w.Element.prototype.animate=()=>({pause(){},play(){},cancel(){},currentTime:0});
  w.matchMedia=()=>({matches:reduced,addEventListener(){},removeEventListener(){}});w.sessionStorage.setItem('ulka.brand-intro.seen.v1','1');w.scrollTo=({top})=>{w.__lastScrollTop=top};
  Object.defineProperty(w.HTMLMediaElement.prototype,'paused',{configurable:true,get(){return this.__paused!==false}});
  Object.defineProperty(w.HTMLMediaElement.prototype,'readyState',{configurable:true,get(){return 2}});
  w.HTMLMediaElement.prototype.play=function(){this.__paused=false;this.dispatchEvent(new w.Event('playing'));return Promise.resolve()};
  w.HTMLMediaElement.prototype.pause=function(){this.__paused=true;this.dispatchEvent(new w.Event('pause'))};w.HTMLMediaElement.prototype.load=function(){};
  w.HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','')};w.HTMLDialogElement.prototype.close=function(){this.removeAttribute('open')};
 }});
 const built=fs.readFileSync('dist/index.html','utf8');const entry=built.match(/<script[^>]+src="(\/assets\/[^\"]+\.js)"/)[1];
 const code=fs.readFileSync('dist'+entry,'utf8');dom.window.eval('(function(){"use strict";\n'+code+'\n})();');
 // Wait for the actual React navigation to replace its static fallback before
 // exercising transition events; fixed 25 ms waits race on slower machines.
 for(let attempt=0;attempt<60&&!dom.window.document.querySelector('header nav .dock-label[style]');attempt++)await tick();
 assert(dom.window.document.querySelector('header nav .dock-label[style]'),'React navigation did not mount');
 await tick();assert.deepEqual(errors,[],route+' has script errors');return {dom,w:dom.window,d:dom.window.document,errors};
}
function ids(d){return [...d.querySelectorAll('main [data-product-id]')].map(b=>Number(b.dataset.productId))}
function click(d,selector){const el=d.querySelector(selector);assert(el,'Missing '+selector);el.click()}
function changeHistory(t,direction){return new Promise((resolve,reject)=>{
 const timer=setTimeout(()=>reject(new Error('History navigation timed out')),5000);
 t.w.addEventListener('popstate',()=>{clearTimeout(timer);resolve()},{once:true});t.w.history[direction]();
})}
function assertRoute(t,route){
 assert.equal(t.w.location.pathname,route);assert.equal(t.d.querySelectorAll('main .product').length,expected[route]);
 assert.equal(t.w.__lastScrollTop,0);assert.equal(t.d.querySelectorAll('main section[hidden]').length,0);
 const nav=t.d.querySelector('header nav');assert.equal(nav.querySelectorAll('a').length,6);assert.equal(nav.querySelector('[aria-current="page"]').getAttribute('href'),route);
 if(route==='/'){assert(t.d.querySelector('main .hero'));assert(t.d.querySelector('main .hero img'));assert(!t.d.querySelector('main .hero video'));assert(!t.d.querySelector('main #discover'));assert(!t.d.querySelector('main #story'))}
 else{assert(!t.d.querySelector('main .hero'));assert(!t.d.querySelector('main #home-highlight'))}
 if(route==='/about'){assert(t.d.querySelector('main #story'));assert(!t.d.querySelector('main #collection'))}
 if(route==='/unisex')assert.deepEqual(ids(t.d),[3,6,9,10,12,14,15,16,21,24,26,30]);
 if(route==='/men')assert.deepEqual(ids(t.d),[1,4,7,13,18,20,25,28,29]);if(route==='/women')assert.deepEqual(ids(t.d),[2,5,8,11,17,19,22,23,27]);
 for(const img of t.d.querySelectorAll('main img'))assert(fs.existsSync('public'+new URL(img.src).pathname),'Image must exist: '+img.src);
 if(route==='/')assert.deepEqual(ids(t.d),[7,8,9]);
}
(async()=>{
 for(const route of Object.keys(expected)){
  const t=await load(route);assertRoute(t,route);
  // Every shared nav destination works from every source page without a new document.
  for(const target of Object.keys(expected)){const doc=t.d;click(t.d,'header nav a[href="'+target+'"]');assertRoute(t,target);assert.equal(t.w.document,doc)}
  t.dom.window.close();
 }
 let t=await load('/collections');
 click(t.d,'main [data-product-open="1"]');click(t.d,'#product-dialog [data-add="1"]');click(t.d,'#product-dialog [data-add="1"]');
 const subtotal=t.d.getElementById('subtotal').textContent;
 click(t.d,'[data-like="1"]');
 for(const target of ['/about','/men','/women','/']){t.w.ulkaRouter.navigate(target);assert.equal(t.d.getElementById('bag-count').textContent,'2');assert.equal(t.d.getElementById('subtotal').textContent,subtotal)}
 t.w.ulkaRouter.navigate('/collections');assert.equal(t.d.querySelector('[data-like="1"]').getAttribute('aria-pressed'),'true');
 click(t.d,'#bag');assert(t.d.querySelector('#bag-dialog[open]'));click(t.d,'#account');assert(t.d.querySelector('#account-dialog[open]'));
 click(t.d,'[data-qty="0"][data-delta="-1"]');assert.equal(t.d.getElementById('bag-count').textContent,'1');
 t.w.ulkaRouter.navigate('/men');click(t.d,'button[data-filter="Oud"]');assert.deepEqual(ids(t.d),[1,4,20,25,28]);assert.equal(t.w.location.pathname,'/men');
 t.w.ulkaRouter.navigate('/women');click(t.d,'button[data-filter="Celestial"]');assert.deepEqual(ids(t.d),[2,5,8,11,17,19,22,23,27]);
 t.w.ulkaRouter.navigate('/collections');click(t.d,'button[data-filter="Unisex"]');assert.deepEqual(ids(t.d),[3,6,9,10,12,14,15,16,21,24,26,30]);
 click(t.d,'button[data-filter="Oud"]');assert.deepEqual(ids(t.d),[6,12,14,15,21,30]);const filtered=t.w.location.pathname+t.w.location.search;
 const refresh=await load(filtered);assert.deepEqual(ids(refresh.d),[6,12,14,15,21,30]);refresh.dom.window.close();
 click(t.d,'#search');const input=t.d.getElementById('fragrance-search');input.value='Luna';input.dispatchEvent(new t.w.Event('input'));click(t.d,'#search-results a');assertRoute(t,'/women');assert(!t.d.querySelector('#search-dialog[open]'));
 for(const [term,route,id] of [['Oeno','/men',7],['Candy','/women',8],['Classico','/unisex',9],['Nude Vanilla','/unisex',10]]){click(t.d,'#search');input.value=term;input.dispatchEvent(new t.w.Event('input'));assert(t.d.querySelector('#search-results').textContent.includes(term));click(t.d,'#search-results a');assert.equal(t.w.location.pathname,route);assert(t.d.querySelector('main [data-product-open=\"'+id+'\"]'))}
 t.w.ulkaRouter.navigate('/men');t.w.ulkaRouter.navigate('/about');await changeHistory(t,'back');assertRoute(t,'/men');await changeHistory(t,'forward');assertRoute(t,'/about');
 t.w.ulkaRouter.navigate('/');assert(!t.d.querySelector('main video'));assert(t.d.getElementById('motion').hidden);
 assert.deepEqual(t.errors,[]);t.dom.window.close();

 t=await load('/collections');
 assert(t.d.querySelector('.nav-logo small').textContent==='BEYOND FASHION');
 // Changed URL/query routes animate once, immediately and without scroll/click locks.
 for(const destination of ['/women','/unisex','/unisex?collection=Oud','/about','/collections?collection=Celestial','/men']){
  t.w.ulkaRouter.navigate(destination);assert.equal(t.w.location.pathname+t.w.location.search,destination);
  const overlays=t.d.querySelectorAll('[data-route-transition]');assert.equal(overlays.length,1);assert.equal(overlays[0].querySelector('.route-brand').parentElement.style.willChange,'clip-path','Brand text must leave with the splash');assert.equal(overlays[0].querySelector('.route-brand span').textContent,'ULKA');assert.equal(overlays[0].querySelector('.route-brand small').textContent,'BEYOND FASHION');assert.equal(overlays[0].style.pointerEvents,'none');assert.notEqual(t.d.body.style.overflow,'hidden');
 }
 await new Promise(resolve=>setTimeout(resolve,550));assert.equal(t.d.querySelectorAll('[data-route-transition]').length,1,'transition must remain visible beyond the previous fast timing');
 await new Promise(resolve=>setTimeout(resolve,900));assert.equal(t.d.querySelectorAll('[data-route-transition]').length,0);
 t.w.ulkaRouter.navigate('/men');assert.equal(t.d.querySelectorAll('[data-route-transition]').length,0,'same URL does not replay');
 assert.deepEqual(t.errors,[]);t.dom.window.close();
 t=await load('/men',true);t.w.ulkaRouter.navigate('/women');assert.equal(t.w.location.pathname,'/women');assert.equal(t.d.querySelectorAll('[data-route-transition]').length,0);assert.deepEqual(t.errors,[]);t.dom.window.close();
 console.log('Passed: size-aware Added to bag feedback, quantity/removal/re-entry, tagline, six-way rapid/query transitions, one overlay maximum, automatic cleanup, no scroll/click locks, same-route skip and reduced-motion skip.');

 for(const route of Object.keys(expected)){const file=path.join('dist',route==='/'?'index.html':route.slice(1)+'/index.html');assert(fs.existsSync(file),route+' needs a static direct-entry file');const built=fs.readFileSync(file,'utf8');assert(!/src="\.\/assets/.test(built));for(const [,asset]of built.matchAll(/(?:src|href)="(\/assets\/[^\"]+)"/g))assert(fs.existsSync('dist'+asset))}
 console.log('Passed: six direct routes and refreshes, 36 nav combinations, correct gender/category filtering, real history back/forward, shared cart/favorites/dialog/search state, static Home banner, top-of-page navigation and zero script errors in DOM tests.');
})().catch(error=>{console.error(error);process.exitCode=1});
