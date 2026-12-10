const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const html=fs.readFileSync('dist/index.html','utf8'),css=fs.readFileSync('src/hero-video.css','utf8');
const home=html.match(/<template id="page-home">([\s\S]*?)<\/template>/)?.[1];assert(home);
const tag=home.match(/<video\b[^>]*id="hero-video"[^>]*>/)?.[0];assert(tag);
assert(tag.includes('src="/videos/ulka-hero-clean.mp4"'));assert(!/poster=|hero-photo/.test(home),'Home must not contain the old hero photo or poster');
for(const attr of ['autoplay','muted','loop','playsinline'])assert(new RegExp('\\s'+attr+'(?:\\s|>)').test(tag));
assert(!tag.includes('controls'));assert(tag.includes('preload="auto"'));assert.equal((html.match(/id="hero-video"/g)||[]).length,1);
assert(css.includes('width:100%;height:100%;object-fit:cover'));assert(css.includes('pointer-events:none;opacity:1'),'native video cannot stay hidden waiting for a compositor callback');
assert(css.includes('z-index:1')&&css.includes('z-index:3'));assert(css.includes('object-position:50% 50%')&&css.includes('object-position:60% 50%')&&css.includes('object-position:70% 50%'));
const source='videos/ulka-hero-clean.mp4',hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
assert.equal(hash('public/'+source),'5e791693f4d27ed91844daf1de860e291fc535902af80dea563a5f65c404312e');assert.equal(hash('public/'+source),hash('dist/'+source));
const standalone=fs.readFileSync('ULKA-Homepage-Preview.html','utf8');
const embedded=standalone.match(/"\/videos\/ulka-hero-clean.mp4":"data:video\/mp4;base64,([^\"]+)"/);assert(embedded);assert.equal(crypto.createHash('sha256').update(Buffer.from(embedded[1],'base64')).digest('hex'),hash('public/'+source));
assert.equal((standalone.match(/data:video\/mp4;base64,/g)||[]).length,2);
const code=fs.readFileSync('src/hero-video.js','utf8');new vm.Script(code);assert(!/currentTime\s*=|\.src\s*=/.test(code),'native loops cannot reload or reset the source');
function fixture({reject=false,reduced=false,intro=false,eligibleOnly=false,aborts=0,pendingPlay=false}={}){
 const listeners={},docListeners={},windowListeners={},attrs={};let observer,frameRequests=0,release;
 const button={disabled:false,setAttribute:(n,v)=>attrs[n]=v};
 const hero={hidden:false,dataset:{},querySelector:()=>video};
 const video={paused:true,dataset:{},readyState:2,error:null,playCalls:0,pauseCalls:0,loadCalls:0,
  addEventListener:(name,fn)=>listeners[name]=fn,removeEventListener:(name)=>delete listeners[name],
  // Deliberately never fire: reproduces the previous visibility deadlock.
  requestVideoFrameCallback(){frameRequests++;return 1},
  play(){this.playCalls++;if(pendingPlay)return new Promise(resolve=>{release=resolve});if(aborts-->0)return Promise.reject({name:'AbortError'});if(reject)return Promise.reject({name:'NotAllowedError'});this.paused=false;listeners.playing?.();return Promise.resolve()},
  pause(){this.pauseCalls++;this.paused=true;listeners.pause?.()},load(){this.loadCalls++;this.error=null;this.readyState=2;this.paused=true}};
 const document={hidden:false,documentElement:{dataset:intro?{ulkaIntroActive:'true'}:{}},body:{classList:{toggle(){}}},querySelector:()=>hero,getElementById:()=>button,addEventListener:(name,fn)=>docListeners[name]=fn,removeEventListener:(name)=>delete docListeners[name]};
 const window={ulkaIntroEligible:intro||eligibleOnly,addEventListener:(name,fn)=>windowListeners[name]=fn,removeEventListener:(name)=>delete windowListeners[name],matchMedia:()=>({matches:reduced,addEventListener(){},removeEventListener(){}})};
 const context=vm.createContext({document,window,MutationObserver:class{constructor(fn){observer=fn}observe(){}disconnect(){}},Promise});vm.runInContext(code,context);
 return {video,hero,button,attrs,listeners,document,docListeners,window,windowListeners,frameRequests:()=>frameRequests,observe:()=>observer(),allowPlay:()=>reject=false,allowPendingPlay:()=>pendingPlay=false,release:()=>release?.(),flush:async()=>{for(let i=0;i<12;i++)await Promise.resolve()}};
}
(async()=>{
 let f=fixture();await f.flush();assert(f.video.muted&&f.video.defaultMuted);assert(!f.video.paused);assert.equal(f.video.dataset.ready,'true');assert.equal(f.frameRequests(),0);assert.equal(f.attrs['aria-label'],'Pause background video');
 const plays=f.video.playCalls;await f.windowListeners['ulka:intro-state']();assert.equal(f.video.playCalls,plays,'no duplicate play requests');
 f.button.onclick();assert(f.video.paused);f.button.onclick();await f.flush();assert(!f.video.paused);
 f.hero.hidden=true;await f.observe();assert(f.video.paused);f.hero.hidden=false;await f.observe();await f.flush();assert(!f.video.paused);
 f.document.hidden=true;await f.docListeners.visibilitychange();assert(f.video.paused);f.document.hidden=false;await f.docListeners.visibilitychange();await f.flush();assert(!f.video.paused);
 f.listeners.waiting?.();f.listeners.seeking?.();assert.equal(f.video.dataset.ready,'true');assert.equal(f.video.loadCalls,0,'buffering and loops retain the decoded surface');
 f.video.error={code:3};f.listeners.error();assert.equal(f.hero.dataset.videoStatus,'error');assert(!f.button.disabled);assert.equal(f.attrs['aria-label'],'Retry background video');f.button.onclick();await f.flush();assert.equal(f.video.loadCalls,1);assert(!f.video.paused);
 f.window.ulkaDisposeHeroVideo();assert(f.video.paused);assert.equal(Object.keys(f.windowListeners).length,0);assert.equal(Object.keys(f.listeners).length,0);
 f=fixture({reject:true});await f.flush();assert.equal(f.hero.dataset.videoStatus,'blocked');assert(!f.button.disabled);f.allowPlay();f.button.onclick();await f.flush();assert(!f.video.paused);
 f=fixture({reduced:true});await f.flush();assert.equal(f.video.playCalls,0);f.button.onclick();await f.flush();assert(!f.video.paused,'explicit user play can opt into motion');
 f=fixture({intro:true});await f.flush();assert.equal(f.video.playCalls,0);f.window.ulkaIntroEligible=false;f.document.documentElement.dataset.ulkaIntroActive='true';await f.windowListeners['ulka:intro-state']();assert.equal(f.video.playCalls,0);delete f.document.documentElement.dataset.ulkaIntroActive;await f.windowListeners['ulka:intro-state']();await f.flush();assert(!f.video.paused);
 f=fixture({eligibleOnly:true});await f.flush();assert(!f.video.paused,'an intro that is skipped before mounting cannot block Home playback');
 f=fixture({aborts:1});await f.flush();assert.equal(f.video.playCalls,2);assert(!f.video.paused);assert.equal(f.hero.dataset.videoStatus,'playing');
 f=fixture({aborts:5});await f.flush();assert.equal(f.video.playCalls,2,'aborted playback retry must be bounded');assert.equal(f.hero.dataset.videoStatus,'blocked');
 f=fixture({pendingPlay:true});assert.equal(f.video.playCalls,1);f.video.error={code:2};f.listeners.error();f.allowPendingPlay();f.button.onclick();await f.flush();assert.equal(f.video.playCalls,2);assert.equal(f.hero.dataset.videoStatus,'playing');f.release();await f.flush();assert.equal(f.hero.dataset.videoStatus,'playing','stale playback completion must not undo a successful retry');
 console.log('Passed: video-only Home, no photo/poster; exact video bytes; visibility without compositor callbacks; intro handoff; aborted-play recovery; native loops; explicit error retry; blocked autoplay; reduced motion; pause/resume and cleanup.');
})().catch(error=>{console.error(error);process.exitCode=1});
