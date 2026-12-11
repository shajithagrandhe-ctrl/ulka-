// The Home route owns one player and disposes its listeners when it unmounts.
(() => {
  function mountHeroVideo(){
    window.ulkaDisposeHeroVideo?.();
    const hero=document.querySelector('.hero'),video=hero?.querySelector('.hero-video'),button=document.getElementById('motion');
    if(!hero||!video||!button)return;
    const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
    let userPaused=motion.matches||Boolean(window.ulkaHeroUserPaused),failed=false,blocked=false,disposed=false,playAttempt=0,playPending=false,abortRetries=0;
    const removeListeners=[],previousClick=button.onclick;
    const listen=(target,event,fn)=>{target.addEventListener(event,fn);removeListeners.push(()=>target.removeEventListener(event,fn))};
    video.muted=true;video.defaultMuted=true;video.volume=0;
    const available=()=>!userPaused&&!failed&&!hero.hidden&&!document.hidden&&document.documentElement.dataset.ulkaIntroActive!=='true';
    function updateButton(){if(disposed)return;const paused=video.paused||failed;button.textContent=failed?'Retry background video':paused?'Play background video':'Pause background video';button.disabled=false;button.setAttribute('aria-label',failed?'Retry background video':paused?'Play background video':'Pause background video');button.setAttribute('aria-pressed',String(paused));document.body.classList.toggle('paused',paused)}
    function fallback(status){if(disposed)return;blocked=status==='blocked';video.dataset.ready='false';hero.dataset.videoStatus=status;updateButton()}
    function showFrame(){
      // Decoded data is enough. A hidden/compositor-throttled video may never fire
      // requestVideoFrameCallback, so presentation must not depend on that callback.
      if(!disposed&&!failed&&!blocked&&video.readyState>=2){video.dataset.ready='true';hero.dataset.videoStatus=video.paused?'paused':'playing'}
    }
    async function syncPlayback(){
      if(disposed)return;
      if(!available()){playAttempt++;playPending=false;video.pause();updateButton();return}
      if(playPending)return;
      if(!video.paused){showFrame();updateButton();return}
      const attempt=++playAttempt;playPending=true;
      blocked=false;
      try{await video.play();if(!disposed&&attempt===playAttempt){abortRetries=0;showFrame();updateButton()}}
      catch(error){
        if(disposed||attempt!==playAttempt)return;
        if(error?.name==='AbortError'){playPending=false;if(available()&&abortRetries++<1)void syncPlayback();else fallback('blocked');return}
        fallback('blocked');
      }finally{if(attempt===playAttempt)playPending=false}
    }
    listen(video,'loadeddata',showFrame);listen(video,'canplay',showFrame);listen(video,'playing',()=>{showFrame();updateButton()});listen(video,'pause',updateButton);
    listen(video,'error',()=>{failed=true;playAttempt++;playPending=false;video.pause();fallback('error')});
    button.onclick=()=>{
      if(failed||video.error){playAttempt++;playPending=false;failed=false;blocked=false;abortRetries=0;userPaused=false;window.ulkaHeroUserPaused=false;video.load();void syncPlayback();return}
      userPaused=!video.paused;window.ulkaHeroUserPaused=userPaused;
      if(userPaused){playAttempt++;playPending=false;video.pause();updateButton()}else void syncPlayback();
    };
    listen(document,'visibilitychange',syncPlayback);listen(window,'ulka:intro-state',syncPlayback);
    const observer=new MutationObserver(syncPlayback);observer.observe(hero,{attributes:true,attributeFilter:['hidden']});
    listen(motion,'change',event=>{userPaused=event.matches;window.ulkaHeroUserPaused=userPaused;void syncPlayback()});
    function dispose(){if(disposed)return;disposed=true;playAttempt++;removeListeners.forEach(remove=>remove());observer.disconnect();button.onclick=previousClick;video.pause();if(window.ulkaDisposeHeroVideo===dispose)window.ulkaDisposeHeroVideo=undefined}
    window.ulkaDisposeHeroVideo=dispose;
    if(video.error){failed=true;fallback('error')}else{hero.dataset.videoStatus='loading';void syncPlayback()}
    return dispose;
  }
  window.mountHeroVideo=mountHeroVideo;
  mountHeroVideo();
})();
