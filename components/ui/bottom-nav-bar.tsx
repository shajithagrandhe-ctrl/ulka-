"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Home, Sun, Moon, Sparkle, Layers, Info, type LucideIcon } from "lucide-react";
import routes from '@/src/routes.json';
import { cn } from "@/lib/utils";

const icons:Record<string,LucideIcon>={home:Home,about:Info,collections:Layers,men:Sun,women:Moon,unisex:Sparkle};
export const navItems=routes.map(route=>({...route,icon:icons[route.icon]}));

type BottomNavBarProps = {
  className?: string;
  defaultIndex?: number;
  stickyBottom?: boolean;
  activeIndex?: number;
  onSelect?: (index: number) => void;
  collectionsOpen?: boolean;
};

export function BottomNavBar({ className, defaultIndex = 0, stickyBottom = false,
  activeIndex: controlledIndex, onSelect, collectionsOpen = false }: BottomNavBarProps) {
  const [selected, setSelected] = useState(defaultIndex);
  const activeIndex = controlledIndex ?? selected;
  const reducedMotion = useReducedMotion();

  return (
    <motion.nav id="primary-nav" aria-label="Fragrance navigation"
      initial={reducedMotion ? false : { scale: 0.94, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 300, damping: 26 }}
      className={cn("symbol-nav bg-card border border-border rounded-full flex items-center p-2 shadow-xl",
        stickyBottom && "fixed inset-x-0 bottom-4 mx-auto z-20 w-fit", className)}>
      {navItems.map((item, index) => {
        const Icon = item.icon;
        const active = index === activeIndex;
        return <motion.a key={item.label} href={typeof window!=='undefined'&&window.ulkaRouter?window.ulkaRouter.href(item.path):item.path}
          whileTap={reducedMotion ? undefined : { scale: 0.97 }}
          className={cn("dock-item", active && "is-active")}
          aria-label={item.label} title={item.label}
          aria-current={active ? "page" : undefined}
          data-nav-index={index}
          onClick={event => {if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;if(onSelect){event.preventDefault();onSelect(index)}else setSelected(index)}}>
          <Icon size={21} strokeWidth={1.6} aria-hidden="true" />
          <motion.span className="dock-label" initial={false}
            animate={{ width: active ? (item.path==='/collections' ? 78 : 65) : 0, opacity: active ? 1 : 0, marginLeft: active ? 8 : 0 }}
            transition={reducedMotion ? { duration: 0 } : {
              width: { type: "spring", stiffness: 350, damping: 32 },
              opacity: { duration: 0.19 }, marginLeft: { duration: 0.19 },
            }} aria-hidden="true">{item.label}</motion.span>
        </motion.a>;
      })}
    </motion.nav>
  );
}

export default BottomNavBar;
