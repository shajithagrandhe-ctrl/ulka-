// Browser-only entry decision; also replaces the old initial circle splash.
(() => {
  window.ulkaIntroOwnsEntry=true;
  const navigation=window.performance?.getEntriesByType?.('navigation')?.[0]?.type;
  let seen=Boolean(window.ulkaIntroSeen);
  try{seen=seen||sessionStorage.getItem('ulka.brand-intro.seen.v1')==='1'}catch{}
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.ulkaIntroEligible=!reduced&&navigation!=='back_forward'&&(navigation==='reload'||(!seen&&(!location.hash||location.hash==='#')));
})();
