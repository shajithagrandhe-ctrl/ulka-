import { createRoot } from 'react-dom/client';
import { HeroNavigation } from './HeroNavigation';
import { FragranceShowcase } from './FragranceShowcase';
declare global { interface Window {
  ulkaRouter:{navigate:(path:string,options?:{replace?:boolean})=>void;href:(path:string)=>string;current:()=>{path:string;category:string|null;filter:string;page:string};dispose:()=>void};
  ulkaGoTo:(name:string,filter?:string)=>void;
  ulkaIntroOwnsEntry?:boolean;
} }
createRoot(document.getElementById('symbol-navigation')!).render(<><HeroNavigation/><FragranceShowcase/></>);
