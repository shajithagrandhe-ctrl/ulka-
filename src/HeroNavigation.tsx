import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import BottomNavBar, { navItems } from '@/components/ui/bottom-nav-bar';
import RippleRevealWave from '@/components/ui/circle-reveal-loader';
export function HeroNavigation(){
  const read=()=>{const route=window.ulkaRouter.current();const target=route.page==='product'?'/collections':(route.category==='Unisex'&&route.path==='/collections'?'/unisex':route.path);return Math.max(0,navItems.findIndex(item=>item.path===target))};
  const [active,setActive]=useState(read);
  const [transition,setTransition]=useState<number|null>(null);
  const sequence=useRef(0);
  useEffect(()=>{
    const media=window.matchMedia('(prefers-reduced-motion: reduce)');
    const update=(event:Event)=>{
      const animate=(event as CustomEvent).detail?.animate&&!media.matches&&document.documentElement.dataset.ulkaIntroActive!=='true';
      // Mount before the next paint; routing never waits for the animation.
      flushSync(()=>{setActive(read());setTransition(animate?++sequence.current:null)});
    };
    const preference=()=>{if(media.matches)setTransition(null)};
    window.addEventListener('ulka:route',update);media.addEventListener('change',preference);
    return ()=>{window.removeEventListener('ulka:route',update);media.removeEventListener('change',preference)};
  },[]);
  return <><BottomNavBar activeIndex={active} onSelect={index=>window.ulkaRouter.navigate(navItems[index].path)}/>
    {transition!==null&&<RippleRevealWave key={transition} color1="#000000" color2="#525252" color3="#e5e5e5" className="route-reveal" onComplete={()=>setTransition(current=>current===transition?null:current)}><div className="route-brand"><span>ULKA</span><small>BEYOND FASHION</small></div></RippleRevealWave>}</>;
}
