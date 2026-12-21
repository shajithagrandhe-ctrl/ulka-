const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {JSDOM,VirtualConsole}=require('jsdom');
const html=fs.readFileSync('index.html','utf8');
const expected={'/':3,'/about':0,'/collections':3,'/unisex':3};
const tick=()=>new Promise(resolve=>setTimeout(resolve,25));
async function load(route,reduced=false){
 const errors=[];const console=new VirtualConsole();console.on('jsdomError',error=>errors.push(error.message));
 const dom=new JSDOM(html,{url:'https://ulka.test'+route,runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:console,beforeParse(w){
  w.KeyframeEffect=class{};w.Animation=class{cancel(){}play(){}pause(){}};w.Image.prototype.decode=()=>Promise.resolve();w.IntersectionObserver=class{observe(){}disconnect(){}};w.ResizeObserver=class{observe(){}disconnect(){}};w.Element.prototype.animate=()=>({pause(){},play(){},cancel(){},currentTime:0,set onfinish(fn){}});
  w.matchMedia=()=>({matches:reduced,addEventListener(){},removeEventListener(){}});w.sessionStorage.setItem('ulka.brand-intro.seen.v1','1');w.scrollTo=({top})=>{w.__lastScrollTop=top};w.open=(u)=>{w.__lastOpened=u;return null};
  Object.defineProperty(w.HTMLMediaElement.prototype,'paused',{configurable:true,get(){return this.__paused!==false}});
  Object.defineProperty(w.HTMLMediaElement.prototype,'readyState',{configurable:true,get(){return 2}});
  w.HTMLMediaElement.prototype.play=function(){this.__paused=false;this.dispatchEvent(new w.Event('playing'));return Promise.resolve()};
  w.HTMLMediaElement.prototype.pause=function(){this.__paused=true;this.dispatchEvent(new w.Event('pause'))};w.HTMLMediaElement.prototype.load=function(){};
  w.HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','')};w.HTMLDialogElement.prototype.close=function(){this.removeAttribute('open')};
 }});
 const built=fs.readFileSync('dist/index.html','utf8');const entry=built.match(/<script[^>]+src="(\/assets\/[^\"]+\.js)"/)[1];
 const code=fs.readFileSync('dist'+entry,'utf8');dom.window.eval('(function(){"use strict";\n'+code+'\n})();');
 for(let attempt=0;attempt<60&&!dom.window.document.querySelector('header nav .dock-label[style]');attempt++)await tick();
 assert(dom.window.document.querySelector('header nav .dock-label[style]'),'React navigation did not mount');
 await tick();assert.deepEqual(errors,[],route+' has script errors');return {dom,w:dom.window,d:dom.window.document,errors};
}
function ids(d){return [...d.querySelectorAll('main .product')].map(b=>Number(b.dataset.productId))}
function click(d,selector){const el=d.querySelector(selector);assert(el,'Missing '+selector);el.click()}
function changeHistory(t,direction){return new Promise((resolve,reject)=>{
 const timer=setTimeout(()=>reject(new Error('History navigation timed out')),5000);
 t.w.addEventListener('popstate',()=>{clearTimeout(timer);resolve()},{once:true});t.w.history[direction]();
})}
function assertRoute(t,route){
 assert.equal(t.w.location.pathname,route);assert.equal(t.d.querySelectorAll('main .product').length,expected[route]);
 assert.equal(t.w.__lastScrollTop,0);assert.equal(t.d.querySelectorAll('main section[hidden]').length,0);
 const nav=t.d.querySelector('header nav');assert.equal(nav.querySelectorAll('a').length,4);assert.equal(nav.querySelector('[aria-current="page"]').getAttribute('href'),route);
 if(route==='/'){assert(t.d.querySelector('main .hero.orbit-hero-shell'));assert(t.d.querySelector('.orbit-hero-cta'));assert(!t.d.querySelector('.gender-editorial'))}
 else{assert(!t.d.querySelector('main .hero'))}
 if(route==='/about'){assert(t.d.querySelector('main #story'));assert(!t.d.querySelector('main #collection'))}
 for(const img of t.d.querySelectorAll('main img'))assert(fs.existsSync('public'+new URL(img.src).pathname),'Image must exist: '+img.src);
 if(route==='/')assert.deepEqual(ids(t.d),[1,2,3]);
}
(async()=>{
 for(const route of Object.keys(expected)){
  const t=await load(route);assertRoute(t,route);
  for(const target of Object.keys(expected)){const doc=t.d;click(t.d,'header nav a[href="'+target+'"]');assertRoute(t,target);assert.equal(t.w.document,doc)}
  t.dom.window.close();
 }
 let t=await load('/collections');
 // Clicking a product navigates to dedicated product page with bottle/box photos, qty, reviews, remaining 2 products.
 click(t.d,'main [data-product-open="1"]');
 assert.equal(t.w.location.pathname,'/product/nude-vanilla');
 assert.equal(t.d.querySelectorAll('main .product-gallery-thumb').length,2);
 assert.deepEqual(ids(t.d),[2,3],'Product page shows remaining 2 products');
 click(t.d,'#product-page-root [data-add="1"]');
 assert.equal(t.d.getElementById('bag-count').textContent,'1');
 click(t.d,'#query-tab');assert(t.d.querySelector('#query-dialog[open]'),'Query tab opens from any page');
 click(t.d,'#query-dialog [data-close]');

 t.w.ulkaRouter.navigate('/collections');
 assert.deepEqual([...t.d.querySelectorAll('button[data-filter]')].map(b=>b.dataset.filter),['All']);
 t.w.ulkaRouter.navigate('/collections?collection=Fresh');assert.deepEqual(ids(t.d),[2]);
 const filtered=t.w.location.pathname+t.w.location.search;
 const refresh=await load(filtered);assert.deepEqual(ids(refresh.d),[2]);refresh.dom.window.close();
 click(t.d,'button[data-filter="All"]');assert.deepEqual(ids(t.d),[1,2,3]);

 click(t.d,'#search');const input=t.d.getElementById('fragrance-search');input.value='Oeno';input.dispatchEvent(new t.w.Event('input'));
 assert(t.d.querySelector('#search-results').textContent.includes('Oeno Water'));
 click(t.d,'#search-results a');assert.equal(t.w.location.pathname,'/product/oeno-water');

 t.w.ulkaRouter.navigate('/unisex');t.w.ulkaRouter.navigate('/about');await changeHistory(t,'back');assertRoute(t,'/unisex');await changeHistory(t,'forward');assertRoute(t,'/about');
 assert(t.d.querySelector('.nav-logo small').textContent==='BEYOND FASHION');
 assert(!t.d.querySelector('.nav-logo').textContent.includes('.'));
 for(const destination of ['/unisex','/collections?collection=Warm','/about','/']){
  t.w.ulkaRouter.navigate(destination);assert.equal(t.w.location.pathname+t.w.location.search,destination);
  const overlays=t.d.querySelectorAll('[data-route-transition]');assert.equal(overlays.length,1);
  assert.equal(overlays[0].querySelector('.route-brand span').textContent,'ULKA');
  assert.equal(overlays[0].querySelector('.route-brand small').textContent,'BEYOND FASHION');
 }
 assert.deepEqual(t.errors,[]);t.dom.window.close();

 for(const p of [...Object.keys(expected),'/product/nude-vanilla','/product/oeno-water','/product/candy-boo']){
  const file=path.join('dist',p==='/'?'index.html':p.slice(1)+'/index.html');
  assert(fs.existsSync(file),p+' needs a static direct-entry file');
 }
 console.log('Passed: 4 unisex-only routes + product routes, OrbitSlider hero, product page flow, reviews/query tab, filters, search, and clean transitions.');
})().catch(error=>{console.error(error);process.exitCode=1});
