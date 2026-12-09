const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const html=fs.readFileSync('dist/index.html','utf8');
const css=fs.readFileSync('src/hero-video.css','utf8');
assert(css.includes('position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:cover'));
assert(css.includes('z-index:1')&&css.includes('z-index:3'));
assert(css.includes('object-position:50% 50%')&&css.includes('object-position:60% 50%')&&css.includes('object-position:70% 50%'));
const tag=html.match(/<video\b[^>]*id="hero-video"[^>]*>/)?.[0];assert(tag);
assert(tag.includes('src="/videos/ulka-hero-clean.mp4"'),'Home must use the newly supplied hero asset');
for(const attr of ['autoplay','muted','loop','playsinline'])assert(new RegExp('\\s'+attr+'(?:\\s|>)').test(tag));
assert(!tag.includes('controls'));assert(tag.includes('preload="metadata"'));assert(tag.includes('poster="/hero.png"'));assert.equal((html.match(/id="hero-video"/g)||[]).length,1);
assert(!html.includes('/videos/ulka-hero.mp4'),'Old hero must not be referenced');
const source='videos/ulka-hero-clean.mp4';
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
assert.equal(hash('public/'+source),'5e791693f4d27ed91844daf1de860e291fc535902af80dea563a5f65c404312e');assert.equal(hash('public/'+source),hash('dist/'+source));
const standalone=fs.readFileSync('ULKA-Homepage-Preview.html','utf8');
const embedded=standalone.match(/"\/videos\/ulka-hero-clean.mp4":"data:video\/mp4;base64,([^\"]+)"/);assert(embedded);assert.equal(crypto.createHash('sha256').update(Buffer.from(embedded[1],'base64')).digest('hex'),hash('public/'+source));
assert.equal((standalone.match(/data:video\/mp4;base64,/g)||[]).length,2);
const code=fs.readFileSync('src/hero-video.js','utf8');new vm.Script(code);assert(!/\.load\(|currentTime\s*=|\.src\s*=/.test(code),'native looping must not reload or manually reset the source');
function fixture({reject=false,reduced=false}={}){
 const listeners={},docListeners={},attrs={},frames=[];let observer;
 const button={disabled:false,setAttribute:(n,v)=>attrs[n]=v};
 const hero={hidden:false,dataset:{},querySelector:()=>video};
 const video={paused:true,dataset:{},readyState:2,error:null,playCalls:0,pauseCalls:0,
 addEventListener:(name,fn)=>listeners[name]=fn,
 requestVideoFrameCallback:fn=>frames.push(fn),
 play(){this.playCalls++;if(reject)return Promise.reject({name:'NotAllowedError'});this.paused=false;listeners.playing?.();return Promise.resolve()},
 pause(){this.pauseCalls++;this.paused=true;listeners.pause?.()}};
 const document={hidden:false,documentElement:{dataset:{}},body:{classList:{toggle(){}}},querySelector:()=>hero,getElementById:()=>button,addEventListener:(name,fn)=>docListeners[name]=fn};
 const context=vm.createContext({document,window:{addEventListener(){},matchMedia:()=>({matches:reduced,addEventListener(){}})},MutationObserver:class{constructor(fn){observer=fn}observe(){}},Promise});
 vm.runInContext(code,context);
 return {video,hero,button,attrs,listeners,document,docListeners,frames,observe:()=>observer(),allowPlay:()=>reject=false,flush:async()=>{await Promise.resolve();await Promise.resolve();while(frames.length)frames.shift()();await Promise.resolve()}};
}
(async()=>{
 let f=fixture();await f.flush();assert.equal(f.video.muted,true);assert.equal(f.video.defaultMuted,true);assert.equal(f.video.paused,false);assert.equal(f.video.dataset.ready,'true');assert.equal(f.attrs['aria-label'],'Pause background video');
 f.button.onclick();assert(f.video.paused);assert.equal(f.attrs['aria-pressed'],'true');f.button.onclick();await f.flush();assert(!f.video.paused);
 f.hero.hidden=true;await f.observe();assert(f.video.paused);f.hero.hidden=false;await f.observe();await f.flush();assert(!f.video.paused);
 f.document.hidden=true;await f.docListeners.visibilitychange();assert(f.video.paused);f.document.hidden=false;await f.docListeners.visibilitychange();await f.flush();assert(!f.video.paused);
 f.listeners.waiting?.();f.listeners.seeking?.();assert.equal(f.video.dataset.ready,'true','keep decoded surface visible during buffering/loop seeking');
 f.video.error={code:3};f.listeners.error();assert.equal(f.video.dataset.ready,'false');assert.equal(f.hero.dataset.videoStatus,'error');assert(f.button.disabled);
 f=fixture({reject:true});await f.flush();assert.equal(f.video.dataset.ready,'false');assert.equal(f.hero.dataset.videoStatus,'blocked');f.listeners.loadeddata();await f.flush();assert.equal(f.video.dataset.ready,'false');assert(!f.button.disabled);
 f.allowPlay();f.button.onclick();await f.flush();assert(!f.video.paused);assert.equal(f.video.dataset.ready,'true');
 f=fixture({reduced:true});await f.flush();assert.equal(f.video.playCalls,0);
 console.log('Passed: exact asset bytes; one embedded video; required media attributes; autoplay state handling; pause/resume; hidden-page/section pause; buffering/loop frame retention; playback rejection/error fallback; reduced motion.');
})().catch(e=>{console.error(e);process.exitCode=1});
