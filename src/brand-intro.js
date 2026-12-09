// A fixed, decorative layer over the unchanged document: no pin, spacer or scroll lock.
(() => {
  window.ulkaDisposeIntro?.();
  if(!window.ulkaIntroEligible)return;
  const template=document.getElementById('ulka-intro-template');
  if(!template)return;
  const overlay=template.content.firstElementChild.cloneNode(true);
  const video=overlay.querySelector('video');
  if(window.ulkaAssets?.['/videos/ulka-intro.mp4'])video.src=window.ulkaAssets['/videos/ulka-intro.mp4'];
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  if(motion.matches||window.scrollY>8)return;
  let disposed=false,exiting=false,progress=0,frame=0,scrollFrame=0,ready=false;
  const timers=new Set(),removeListeners=[];
  const later=(fn,delay)=>{const id=setTimeout(()=>{timers.delete(id);fn()},delay);timers.add(id);return id};
  const listen=(target,name,handler,options)=>{target.addEventListener(name,handler,options);removeListeners.push(()=>target.removeEventListener(name,handler,options))};
  const announce=()=>window.dispatchEvent(new CustomEvent('ulka:intro-state'));
  function dispose(){
    if(disposed)return;disposed=true;
    cancelAnimationFrame(frame);cancelAnimationFrame(scrollFrame);timers.forEach(clearTimeout);timers.clear();removeListeners.forEach(remove=>remove());
    video.pause();video.removeAttribute('src');video.load();overlay.remove();
    delete document.documentElement.dataset.ulkaIntroActive;
    if(window.ulkaDisposeIntro===dispose)window.ulkaDisposeIntro=undefined;
    announce();
  }
  function paint(value){
    progress=Math.max(0,Math.min(1,value));overlay.style.opacity=String(1-progress);video.style.transform=`scale(${1+progress*.035})`;
  }
  function exit(immediate=false){
    if(disposed)return;if(immediate){dispose();return}if(exiting)return;exiting=true;
    cancelAnimationFrame(scrollFrame);
    const from=progress,start=performance.now();
    const tick=now=>{if(disposed)return;const t=Math.min(1,(now-start)/340);paint(from+(1-from)*(1-Math.pow(1-t,3)));if(t<1)frame=requestAnimationFrame(tick);else dispose()};
    frame=requestAnimationFrame(tick);
    // Fail open even if requestAnimationFrame is throttled.
    later(dispose,430);
  }
  function scroll(){
    if(exiting||disposed||scrollFrame)return;
    scrollFrame=requestAnimationFrame(()=>{scrollFrame=0;const distance=Math.max(180,Math.min(window.innerHeight*.45,360));paint(window.scrollY/distance);if(progress>=1)dispose()});
  }
  window.ulkaIntroSeen=true;
  try{sessionStorage.setItem('ulka.brand-intro.seen.v1','1')}catch{}
  window.ulkaIntroEligible=false;
  window.ulkaDisposeIntro=dispose;
  document.documentElement.dataset.ulkaIntroActive='true';
  video.muted=true;video.defaultMuted=true;video.volume=0;
  document.body.append(overlay);
  announce();
  listen(window,'scroll',scroll,{passive:true});
  listen(window,'resize',scroll,{passive:true});
  listen(video,'playing',()=>{ready=true});
  listen(video,'ended',()=>exit());
  listen(video,'error',()=>exit(true));
  listen(window,'ulka:screen',()=>exit(true));
  listen(window,'popstate',()=>exit(true));
  listen(window,'hashchange',()=>exit(true));
  listen(window,'pagehide',dispose);
  listen(window,'pageshow',event=>{if(event.persisted)dispose()});
  listen(document,'visibilitychange',()=>{if(document.hidden)dispose()});
  listen(motion,'change',event=>{if(event.matches)dispose()});
  listen(document,'pointerdown',event=>{if(event.target.closest?.('a,button,input,select,textarea,[role="button"]'))exit(true)},{passive:true,capture:true});
  listen(document,'keydown',event=>{if(event.key==='Tab'||event.key==='Escape')exit(true);else if(['ArrowDown','PageDown','End',' '].includes(event.key))exit()});
  later(()=>{if(!ready)exit(true)},1200);
  later(()=>exit(),4700);
  try{const playing=video.play();playing?.catch?.(()=>exit(true))}catch{exit(true)}
})();
