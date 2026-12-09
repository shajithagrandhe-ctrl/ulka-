import { useEffect, useState } from 'react';
import BottomNavBar, { navItems } from '@/components/ui/bottom-nav-bar';
export function HeroNavigation(){
  const read=()=>Math.max(0,navItems.findIndex(item=>item.path===window.ulkaRouter.current().path));
  const [active,setActive]=useState(read);
  useEffect(()=>{const update=()=>setActive(read());window.addEventListener('ulka:route',update);return ()=>window.removeEventListener('ulka:route',update)},[]);
  return <BottomNavBar activeIndex={active} onSelect={index=>window.ulkaRouter.navigate(navItems[index].path)}/>;
}
