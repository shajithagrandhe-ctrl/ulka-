import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { ColourWash, type WashSlide } from '@/components/ui/colour-wash';
declare global { interface Window {
  ulkaAssets?: Record<string,string>;
  ulkaShowcaseSlides?: WashSlide[];
  ulkaOpenProduct?: (id:number)=>void;
} }
export function FragranceShowcase(){
  const [host,setHost]=useState<HTMLElement|null>(()=>document.getElementById('colour-wash-root'));
  useEffect(()=>{const update=()=>setHost(document.getElementById('colour-wash-root'));window.addEventListener('ulka:route',update);return()=>window.removeEventListener('ulka:route',update)},[]);
  const slides=useMemo(()=>(window.ulkaShowcaseSlides||[]).map(slide=>({...slide,src:window.ulkaAssets?.[slide.src]||slide.src})),[host]);
  if(!host||!slides.length)return null;
  return createPortal(<ColourWash slides={slides} interval={5} duration={1.1} onSelect={slide=>{if(slide.productId)window.ulkaOpenProduct?.(slide.productId)}}/>,host);
}
