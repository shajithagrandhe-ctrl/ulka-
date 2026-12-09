const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const boot=fs.readFileSync('src/brand-intro-bootstrap.js','utf8'),controller=fs.readFileSync('src/brand-intro.js','utf8');
const crypto=require('node:crypto'),hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const asset=fs.readFileSync('public/videos/ulka-intro.mp4');assert.equal(asset.length,1885939);assert.equal(hash(asset),hash(fs.readFileSync('dist/videos/ulka-intro.mp4')));
const preview=fs.readFileSync('ULKA-Homepage-Preview.html','utf8');const encoded=preview.match(/"\/videos\/ulka-intro.mp4":"data:video\/mp4;base64,([^\"]+)"/);assert(encoded);assert.equal(hash(asset),hash(Buffer.from(encoded[1],'base64')));
new vm.Script(boot);new vm.Script(controller);
function fixture({seen=false,reduced=false,type='navigate',reject=false,storageBlocked=false,playing=true,hash=''}={}){
 let now=0,next=0,appends=0,removed=0;const timers=new Map(),frames=new Map(),registry=new Map(),storage=new Map(seen?[['ulka.brand-intro.seen.v1','1']]:[]);
 const target=name=>({addEventListener(event,fn,options){const key=name+':'+event;if(!registry.has(key))registry.set(key,new Set());registry.get(key).add(fn)},removeEventListener(event,fn){registry.get(name+':'+event)?.delete(fn)}});
 const emit=(name,event,data={})=>[...(registry.get(name+':'+event)||[])].forEach(fn=>fn(data));
 const video={...target('video'),style:{},muted:false,defaultMuted:false,volume:1,paused:true,src:'/videos/ulka-intro.mp4',plays:0,
  play(){this.plays++;if(reject)return Promise.reject(Error('Autoplay blocked'));this.paused=false;if(playing)emit('video','playing');return Promise.resolve()},
  pause(){this.paused=true},removeAttribute(){this.src=undefined},load(){}};
 const overlay={style:{},querySelector:()=>video,remove(){removed++}};
 const motion={...target('motion'),matches:reduced};
 const window={...target('window'),scrollY:0,innerHeight:800,performance:{getEntriesByType:()=>[{type}]},matchMedia:()=>motion,dispatchEvent(event){emit('window',event.type,event)}};
 const document={...target('document'),hidden:false,documentElement:{dataset:{}},body:{style:{overflow:'auto'},append(){appends++}},getElementById:()=>({content:{firstElementChild:{cloneNode:()=>overlay}}})};
 const context=vm.createContext({window,document,location:{hash},sessionStorage:{getItem(key){if(storageBlocked)throw Error();return storage.get(key)},setItem(key,value){if(storageBlocked)throw Error();storage.set(key,value)}},performance:{now:()=>now},CustomEvent:class{constructor(type){this.type=type}},
  setTimeout(fn,delay){const id=++next;timers.set(id,{fn,time:now+delay});return id},clearTimeout:id=>timers.delete(id),requestAnimationFrame(fn){const id=++next;frames.set(id,fn);return id},cancelAnimationFrame:id=>frames.delete(id),Promise,Math,Set});
 const run=()=>{vm.runInContext(boot,context);vm.runInContext(controller,context)};
 return {run,window,document,video,overlay,storage,emit,appends:()=>appends,removed:()=>removed,listeners:()=>[...registry.values()].reduce((n,s)=>n+s.size,0),timers,frames,
  step(ms){now+=ms;const batch=[...frames.values()];frames.clear();batch.forEach(fn=>fn(now));for(const [id,t]of [...timers])if(t.time<=now){timers.delete(id);t.fn()}},flush:async()=>{await Promise.resolve();await Promise.resolve()}};
}
(async()=>{
 let f=fixture();f.run();assert.equal(f.appends(),1);assert.equal(f.video.plays,1);assert(f.video.muted&&f.video.defaultMuted);assert.equal(f.storage.get('ulka.brand-intro.seen.v1'),'1');assert.equal(f.document.body.style.overflow,'auto');
 f.window.scrollY=180;f.emit('window','scroll');f.step(16);assert.equal(f.overlay.style.opacity,'0.5');f.window.scrollY=0;f.emit('window','scroll');f.step(16);assert.equal(f.overlay.style.opacity,'1','partial reverse scroll restores the layer');
 f.window.scrollY=360;f.emit('window','scroll');f.step(16);assert.equal(f.removed(),1);assert.equal(f.listeners(),0);assert.equal(f.timers.size,0);f.run();assert.equal(f.appends(),1,'same-session entry cannot replay');
 for(const options of [{seen:true},{reduced:true},{type:'back_forward'},{hash:'#collection'}]){f=fixture(options);f.run();assert.equal(f.appends(),0);assert.equal(f.video.plays,0)}
 f=fixture({seen:true,type:'reload'});f.run();assert.equal(f.appends(),1,'every reload replays even after an earlier visit');f.window.ulkaDisposeIntro();
 f=fixture();f.run();f.emit('video','ended');f.step(340);assert.equal(f.removed(),1,'source end auto-exits');assert.equal(f.listeners(),0);
 f=fixture({playing:false});f.run();f.step(1200);assert.equal(f.removed(),1,'delayed decoding cannot trap access');
 f=fixture({reject:true});f.run();await f.flush();assert.equal(f.removed(),1,'autoplay rejection reveals homepage');
 for(const event of ['ulka:screen','popstate','hashchange','pagehide']){f=fixture();f.run();f.emit('window',event);assert.equal(f.removed(),1);assert.equal(f.listeners(),0)}
 f=fixture();f.run();f.emit('document','keydown',{key:'Tab'});assert.equal(f.removed(),1);
 f=fixture({storageBlocked:true});f.run();assert.equal(f.appends(),1);f.window.ulkaDisposeIntro();f.run();assert.equal(f.appends(),1);
 const html=fs.readFileSync('dist/index.html','utf8');assert(html.includes('<template id="ulka-intro-template">'));assert(html.includes('src="/videos/ulka-intro.mp4" autoplay muted playsinline preload="auto"'));assert(!/preventDefault|ScrollTrigger|overflow\s*=/.test(controller));
 const css=fs.readFileSync('src/brand-intro.css','utf8');assert(css.includes('height:100dvh'));assert(css.includes('overflow:hidden;background:#000000'));assert(css.includes('object-fit:cover'));assert(css.includes('object-fit:contain'));
 console.log('Passed: initial autoplay request; scroll and partial reverse; auto-exit; session/reload/history/deep-link skips; reduced motion; delayed/error fail-open; navigation and keyboard exit; full cleanup; no scroll lock; responsive framing rules.');
})().catch(e=>{console.error(e);process.exitCode=1});
