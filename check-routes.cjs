const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {JSDOM,VirtualConsole}=require('jsdom');
const html=fs.readFileSync('index.html','utf8');
const expected={'/':3,'/about':0,'/collections':10,'/men':3,'/women':3};
const tick=()=>new Promise(resolve=>setTimeout(resolve,25));
async function load(route){
 const errors=[];const console=new VirtualConsole();console.on('jsdomError',error=>errors.push(error.message));
 const dom=new JSDOM(html,{url:'https://ulka.test'+route,runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:console,beforeParse(w){
  w.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});w.sessionStorage.setItem('ulka.brand-intro.seen.v1','1');w.scrollTo=({top})=>{w.__lastScrollTop=top};
  Object.defineProperty(w.HTMLMediaElement.prototype,'paused',{configurable:true,get(){return this.__paused!==false}});
  Object.defineProperty(w.HTMLMediaElement.prototype,'readyState',{configurable:true,get(){return 2}});
  w.HTMLMediaElement.prototype.play=function(){this.__paused=false;this.dispatchEvent(new w.Event('playing'));return Promise.resolve()};
  w.HTMLMediaElement.prototype.pause=function(){this.__paused=true;this.dispatchEvent(new w.Event('pause'))};w.HTMLMediaElement.prototype.load=function(){};
  w.HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','')};w.HTMLDialogElement.prototype.close=function(){this.removeAttribute('open')};
 }});
 const built=fs.readFileSync('dist/index.html','utf8');const entry=built.match(/<script[^>]+src="(\/assets\/[^\"]+\.js)"/)[1];
 const code=fs.readFileSync('dist'+entry,'utf8');dom.window.eval('(function(){"use strict";\n'+code+'\n})();');
 await tick();assert.deepEqual(errors,[],route+' has script errors');return {dom,w:dom.window,d:dom.window.document,errors};
}
function ids(d){return [...d.querySelectorAll('main [data-add]')].map(b=>Number(b.dataset.add))}
function click(d,selector){const el=d.querySelector(selector);assert(el,'Missing '+selector);el.click()}
function assertRoute(t,route){
 assert.equal(t.w.location.pathname,route);assert.equal(t.d.querySelectorAll('main .product').length,expected[route]);
 assert.equal(t.w.__lastScrollTop,0);assert.equal(t.d.querySelectorAll('main section[hidden]').length,0);
 const nav=t.d.querySelector('header nav');assert.equal(nav.querySelectorAll('a').length,5);assert.equal(nav.querySelector('[aria-current="page"]').getAttribute('href'),route);
 if(route==='/'){assert(t.d.querySelector('main .hero'));assert(!t.d.querySelector('main #discover'));assert(!t.d.querySelector('main #story'))}
 else{assert(!t.d.querySelector('main .hero'));assert(!t.d.querySelector('main #home-highlight'))}
 if(route==='/about'){assert(t.d.querySelector('main #story'));assert(!t.d.querySelector('main #collection'))}
 if(route==='/men')assert.deepEqual(ids(t.d),[1,4,7]);if(route==='/women')assert.deepEqual(ids(t.d),[2,5,8]);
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
 click(t.d,'[data-add="1"]');t.d.querySelector('[data-size="1"]').value='100';click(t.d,'[data-add="1"]');
 const subtotal=t.d.getElementById('subtotal').textContent;
 click(t.d,'[data-like="1"]');
 for(const target of ['/about','/men','/women','/']){t.w.ulkaRouter.navigate(target);assert.equal(t.d.getElementById('bag-count').textContent,'2');assert.equal(t.d.getElementById('subtotal').textContent,subtotal)}
 t.w.ulkaRouter.navigate('/collections');assert.equal(t.d.querySelector('[data-like="1"]').getAttribute('aria-pressed'),'true');
 click(t.d,'#bag');assert(t.d.querySelector('#bag-dialog[open]'));click(t.d,'#account');assert(t.d.querySelector('#account-dialog[open]'));
 click(t.d,'[data-qty="0"][data-delta="-1"]');assert.equal(t.d.getElementById('bag-count').textContent,'1');
 t.w.ulkaRouter.navigate('/men');click(t.d,'button[data-filter="Oud"]');assert.deepEqual(ids(t.d),[1,4]);assert.equal(t.w.location.pathname,'/men');
 t.w.ulkaRouter.navigate('/women');click(t.d,'button[data-filter="Celestial"]');assert.deepEqual(ids(t.d),[2,5,8]);
 t.w.ulkaRouter.navigate('/collections');click(t.d,'button[data-filter="Unisex"]');assert.deepEqual(ids(t.d),[3,6,9,10]);
 click(t.d,'button[data-filter="Oud"]');assert.deepEqual(ids(t.d),[6]);const filtered=t.w.location.pathname+t.w.location.search;
 const refresh=await load(filtered);assert.deepEqual(ids(refresh.d),[6]);refresh.dom.window.close();
 click(t.d,'#search');const input=t.d.getElementById('fragrance-search');input.value='Luna';input.dispatchEvent(new t.w.Event('input'));click(t.d,'#search-results a');assertRoute(t,'/women');assert(!t.d.querySelector('#search-dialog[open]'));
 for(const [term,route,id] of [['Oeno','/men',7],['Candy','/women',8],['Classico','/collections',9],['Nude Vanilla','/collections',10]]){click(t.d,'#search');input.value=term;input.dispatchEvent(new t.w.Event('input'));assert(t.d.querySelector('#search-results').textContent.includes(term));click(t.d,'#search-results a');assert.equal(t.w.location.pathname,route);assert(t.d.querySelector('[data-add=\"'+id+'\"]'))}
 t.w.ulkaRouter.navigate('/men');t.w.ulkaRouter.navigate('/about');t.w.history.back();await tick();assertRoute(t,'/men');t.w.history.forward();await tick();assertRoute(t,'/about');
 t.w.ulkaRouter.navigate('/');const oldVideo=t.d.getElementById('hero-video');click(t.d,'#motion');assert(oldVideo.paused);t.w.ulkaRouter.navigate('/men');assert(!oldVideo.isConnected);assert(oldVideo.paused);t.w.ulkaRouter.navigate('/');assert.notEqual(t.d.getElementById('hero-video'),oldVideo);assert(t.d.getElementById('hero-video').paused);
 assert.deepEqual(t.errors,[]);t.dom.window.close();
 for(const route of Object.keys(expected)){const file=path.join('dist',route==='/'?'index.html':route.slice(1)+'/index.html');assert(fs.existsSync(file),route+' needs a static direct-entry file');const built=fs.readFileSync(file,'utf8');assert(!/src="\.\/assets/.test(built));for(const [,asset]of built.matchAll(/(?:src|href)="(\/assets\/[^\"]+)"/g))assert(fs.existsSync('dist'+asset))}
 console.log('Passed: five direct routes and refreshes, 25 nav combinations, correct gender/category filtering, real history back/forward, shared cart/favorites/dialog/search state, Home-only media lifecycle, top-of-page navigation and zero script errors in DOM tests.');
})().catch(error=>{console.error(error);process.exitCode=1});
