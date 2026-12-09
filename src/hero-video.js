// The Home route owns one player and disposes its listeners when it unmounts.
(() => {
  function mountHeroVideo(){
    window.ulkaDisposeHeroVideo?.();
    const hero=document.querySelector('.hero'),video=hero?.querySelector('.hero-video'),button=document.getElementById('motion');
    if(!hero||!video||!button)return;
    const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
    let userPaused=motion.matches||Boolean(window.ulkaHeroUserPaused),failed=false,blocked=false,disposed=false,playAttempt=0,framePending=false,frameId=null;
    const removeListeners=[],previousClick=button.onclick;
    const listen=(target,event,fn)=>{target.addEventListener(event,fn);removeListeners.push(()=>target.removeEventListener(event,fn))};
    video.muted=true;video.defaultMuted=true;video.volume=0;
    const available=()=>!userPaused&&!failed&&!hero.hidden&&!document.hidden&&document.documentElement.dataset.ulkaIntroActive!=='true';
    function updateButton(){if(disposed)return;const paused=video.paused||failed;button.textContent=paused?'\u25b7':'\u2161';button.disabled=failed;button.setAttribute('aria-label',failed?'Background video unavailable':paused?'Play background video':'Pause background video');button.setAttribute('aria-pressed',String(paused));document.body.classList.toggle('paused',paused)}
    function fallback(status){if(disposed)return;blocked=status==='blocked';video.dataset.ready='false';hero.dataset.videoStatus=status;updateButton()}
    function showFrame(){
      if(framePending||failed||blocked||disposed)return;
      const show=()=>{framePending=false;frameId=null;if(!disposed&&!failed&&!blocked&&video.readyState>=2){video.dataset.ready='true';hero.dataset.videoStatus=video.paused?'paused':'playing'}};
      if(video.requestVideoFrameCallback){framePending=true;frameId=video.requestVideoFrameCallback(show)}else show();
    }
    async function syncPlayback(){
      const attempt=++playAttempt;if(disposed)return;
      if(!available()){video.pause();updateButton();return}
      blocked=false;
      try{await video.play();if(!disposed&&attempt===playAttempt){showFrame();updateButton()}}
      catch(error){if(disposed||attempt!==playAttempt||error?.name==='AbortError')return;fallback('blocked')}
    }
    listen(video,'loadeddata',showFrame);listen(video,'playing',()=>{showFrame();updateButton()});listen(video,'pause',updateButton);
    listen(video,'error',()=>{failed=true;playAttempt++;video.pause();fallback('error')});
    button.onclick=()=>{userPaused=!video.paused;window.ulkaHeroUserPaused=userPaused;if(userPaused){playAttempt++;video.pause();updateButton()}else{failed=Boolean(video.error);void syncPlayback()}};
    listen(document,'visibilitychange',syncPlayback);listen(window,'ulka:intro-state',syncPlayback);
    const observer=new MutationObserver(syncPlayback);observer.observe(hero,{attributes:true,attributeFilter:['hidden']});
    listen(motion,'change',event=>{userPaused=event.matches;window.ulkaHeroUserPaused=userPaused;void syncPlayback()});
    function dispose(){if(disposed)return;disposed=true;playAttempt++;removeListeners.forEach(remove=>remove());observer.disconnect();if(frameId!==null)video.cancelVideoFrameCallback?.(frameId);button.onclick=previousClick;video.pause();if(window.ulkaDisposeHeroVideo===dispose)window.ulkaDisposeHeroVideo=undefined}
    window.ulkaDisposeHeroVideo=dispose;
    if(video.error){failed=true;fallback('error')}else{hero.dataset.videoStatus='loading';void syncPlayback()}
    return dispose;
  }
  window.mountHeroVideo=mountHeroVideo;
  mountHeroVideo();
})();
