"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

export type WashSlide = {
  src: string;
  productId?: number;
  alt: string;
  /** The giant word behind the photo. Short words fit best. */
  word: string;
  title: string;
  caption?: string;
  /** The background colour. */
  colour: string;
  /** The giant word's colour, also used for the text and controls. Keep it at 4.5:1 against colour or more. */
  ink?: string;
};

type Props = {
  slides: WashSlide[];
  onSelect?: (slide: WashSlide) => void;
  /** Seconds each slide stays before the next; the line along the bottom fills as it counts. 0 turns autoplay off. */
  interval?: number;
  /** How long the change takes, in seconds. */
  duration?: number;
  className?: string;
};

const EASE = "cubic-bezier(0.76, 0, 0.24, 1)";

/**
 * A full-screen slider where three things change together: the background colour washes across from the side
 * you're heading, the giant word behind the photo rolls out through a mask as the next rolls in, and the photo
 * itself swings out one side as the next swings in from the other. The photo leans toward the pointer.
 */
export function ColourWash({ slides, interval = 5, duration = 1.1, className = "", onSelect }: Props) {
  const host = useRef<HTMLElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [autoplayPaused,setAutoplayPaused]=useState(false);
  const alive=useRef(true);
  const releaseTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const manualPause=useRef(false);
  const [prev, setPrev] = useState<{ index: number; dir: number } | null>(null);
  const state = useRef({ index: 0, busy: false, paused: false, timer: null as Animation | null });
  const goRef = useRef<(to: number) => void>(() => {});
  const n = slides.length;

  useEffect(() => {
    slides.forEach((sl) => {
      const img = new Image();
      img.src = sl.src;
      img.decode().catch(() => {});
    });
  }, [slides]);

  // The countdown: the line fills from the left over the interval, then the next slide comes.
  const countdown = useCallback(() => {
    const s = state.current;
    const el = line.current;
    s.timer?.cancel();
    s.timer = null;
    if (!el || !interval || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = el.animate({ transform: ["scaleX(0)", "scaleX(1)"], transformOrigin: ["left", "left"] }, { duration: interval * 1000, easing: "linear", fill: "forwards" });
    if (s.paused || manualPause.current || document.hidden) t.pause();
    t.onfinish = () => goRef.current(s.index + 1);
    s.timer = t;
  }, [interval]);

  const go = useCallback(
    (to: number) => {
      const s = state.current;
      if (s.busy || n < 2) return;
      const next = ((to % n) + n) % n;
      if (next === s.index) return;
      const dir = to > s.index ? 1 : -1;
      s.busy = true;
      // The filled part of the line drains away to the right rather than snapping back.
      const t = s.timer;
      const k = t && interval ? Math.min(1, Number(t.currentTime ?? 0) / (interval * 1000)) : 0;
      t?.cancel();
      s.timer = null;
      if (k > 0) line.current?.animate({ transform: [`scaleX(${k})`, "scaleX(0)"], transformOrigin: ["right", "right"] }, { duration: 600, easing: EASE });
      const img = new Image();
      img.src = slides[next].src;
      img
        .decode()
        .catch(() => {})
        .then(() => {
          if(!alive.current)return;
          setPrev({ index: s.index, dir });
          s.index = next;
          setIndex(next);
          releaseTimer.current=setTimeout(() => {
            if(!alive.current)return;
            s.busy = false;
            countdown();
          }, duration * 1000 + 150);
        });
    },
    [n, slides, duration, interval, countdown],
  );

  useEffect(() => {
    goRef.current = go;
  });

  // Start the clock, and hold it while the slider is off screen.
  useEffect(() => {
    alive.current=true;
    countdown();
    const el = host.current!;
    const s = state.current;
    const io = new IntersectionObserver(([e]) => {
      s.paused = !e.isIntersecting;
      if (e.isIntersecting && !manualPause.current && !document.hidden) s.timer?.play();
      else s.timer?.pause();
    });
    io.observe(el);
    const visibility=()=>{if(document.hidden||s.paused||manualPause.current)s.timer?.pause();else s.timer?.play()};
    const media=matchMedia('(prefers-reduced-motion: reduce)');
    const preference=()=>{s.timer?.cancel();if(!media.matches)countdown()};
    document.addEventListener('visibilitychange',visibility);media.addEventListener('change',preference);
    return () => {
      alive.current=false;if(releaseTimer.current)clearTimeout(releaseTimer.current);
      document.removeEventListener('visibilitychange',visibility);media.removeEventListener('change',preference);
      io.disconnect();
      s.timer?.cancel();
    };
  }, [countdown]);

  // Keys, swipes, and the photo leaning softly toward the pointer.
  useEffect(() => {
    const el = host.current!;
    const s = state.current;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const aim = { x: 0, y: 0 };
    const lean = { x: 0, y: 0 };
    let raf = 0;
    let visible = false;
    // The lean runs a frame loop only while it's catching up with the pointer, and only on screen.
    let running = false;
    let then = performance.now();
    const wake = () => {
      if (running || !visible || reduced) return;
      running = true;
      then = performance.now();
      raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      wake();
    });
    io.observe(el);
    const tick = () => {
      const now = performance.now();
      // The same easing as 0.07 a frame at 60 frames a second, whatever the display's rate.
      const k = 1 - Math.pow(0.93, Math.min(0.1, (now - then) / 1000) * 60);
      then = now;
      if (!visible || !card.current) {
        running = false;
        return;
      }
      lean.x += (aim.x - lean.x) * k;
      lean.y += (aim.y - lean.y) * k;
      if (Math.abs(aim.x - lean.x) + Math.abs(aim.y - lean.y) < 0.002) {
        lean.x = aim.x;
        lean.y = aim.y;
        running = false;
      } else raf = requestAnimationFrame(tick);
      card.current.style.transform = `rotateX(${(-lean.y * 8).toFixed(3)}deg) rotateY(${(lean.x * 10).toFixed(3)}deg)`;
    };

    const onKey = (e: KeyboardEvent) => {
      if (!visible || !el.contains(document.activeElement)) return;
      if (e.key === "ArrowRight") go(s.index + 1);
      if (e.key === "ArrowLeft") go(s.index - 1);
    };
    let start: { x: number; y: number } | null = null;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const b = el.getBoundingClientRect();
      aim.x = ((e.clientX - b.left) / b.width) * 2 - 1;
      aim.y = ((e.clientY - b.top) / b.height) * 2 - 1;
      wake();
    };
    const leave = () => {
      aim.x = 0;
      aim.y = 0;
      wake();
    };
    const down = (e: PointerEvent) => (start = (e.target as Element).closest("button") ? null : { x: e.clientX, y: e.clientY });
    const up = (e: PointerEvent) => {
      if (!start) return;
      const dx = e.clientX - start.x;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - start.y)) go(s.index + (dx < 0 ? 1 : -1));
      start = null;
    };
    window.addEventListener("keydown", onKey);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointerup", up);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("keydown", onKey);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointerup", up);
    };
  }, [go]);

  const slide = slides[index];
  const toggleAutoplay=()=>{manualPause.current=!manualPause.current;setAutoplayPaused(manualPause.current);if(manualPause.current)state.current.timer?.pause();else if(!state.current.paused&&!document.hidden)state.current.timer?.play()};
  const dir = prev?.dir ?? 1;
  const ms = duration * 1000;
  const moving = (name: string, delay = 0) => (prev ? `${name} ${ms}ms ${EASE} ${delay}ms both` : undefined);
  const word = (i: number, leaving: boolean) => (
    <div key={leaving ? `out-${i}-${index}` : `in-${i}`} aria-hidden="true" className={`[grid-area:1/1] whitespace-nowrap ${leaving ? "wash-leave" : ""}`} style={{ color: slides[i].ink ?? "#fff" }}>
      {[...slides[i].word].map((ch, k) => (
        <span key={k} className="wash-move inline-block" style={{ ["--dir" as string]: dir, animation: moving(leaving ? "wash-down" : "wash-up", k * 45 + (leaving ? 0 : 120)) }}>
          {ch === " " ? " " : ch}
        </span>
      ))}
    </div>
  );
  const photo = (i: number, leaving: boolean) => (
    <div key={leaving ? `out-${i}-${index}` : `in-${i}`} className={`wash-move absolute inset-0 overflow-hidden rounded-[14px] shadow-[0_50px_90px_-40px_rgba(0,0,0,0.55)] ${leaving ? "wash-leave" : ""}`} style={{ ["--dir" as string]: dir, animation: moving(leaving ? "wash-card-out" : "wash-card-in", leaving ? 0 : 60) }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- swapped by hand */}
      <img src={slides[i].src} alt={leaving ? "" : slides[i].alt} draggable={false} className="size-full object-cover" />
    </div>
  );

  return (
    <section
      ref={host}
      aria-roledescription="carousel"
      aria-label="Fragrance colour stories"
      tabIndex={0}
      onFocusCapture={event=>{if((event.target as Element).closest('.wash-play'))return;manualPause.current=true;state.current.timer?.pause();setAutoplayPaused(true)}}
      className={`ulka-colour-wash relative h-svh min-h-[36rem] touch-pan-y overflow-hidden transition-[color] duration-1000 ease-[cubic-bezier(0.76,0,0.24,1)] select-none ${className}`}
      style={{ color: slide.ink ?? "#fff" }}
    >
      {/* The colour: the old one stays underneath while the new one washes across from the side we're heading. */}
      <div aria-hidden="true" className="absolute inset-0" style={{ background: slides[prev ? prev.index : index].colour }} />
      <div key={`wash-${index}`} aria-hidden="true" className="wash-move absolute inset-0" style={{ background: slide.colour, animation: moving(dir > 0 ? "wash-from-right" : "wash-from-left") }} />

      {/* The giant word, clipped top and bottom only. On a phone it sits higher, so the photo only overlaps its foot. */}
      <div className="absolute inset-x-0 top-[31%] grid -translate-y-1/2 justify-items-center py-[0.12em] text-[32vw] sm:top-1/2 sm:text-[clamp(6rem,27vw,26rem)] leading-[0.8] font-semibold tracking-[-0.06em] [clip-path:inset(0_-50vw)]">
        {prev && prev.index !== index && word(prev.index, true)}
        {word(index, false)}
      </div>

      {/* The photo, leaning toward the pointer. */}
      <div className="absolute top-[54%] left-1/2 w-[52vw] -translate-x-1/2 -translate-y-1/2 sm:top-1/2 sm:-translate-y-[54%] [perspective:1200px] sm:w-[clamp(220px,25vw,380px)]">
        <div ref={card} className="relative aspect-[4/5] [transform-style:preserve-3d]">
          {prev && prev.index !== index && photo(prev.index, true)}
          {photo(index, false)}
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-[5vw] bottom-[5vh]">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-[30rem]">
            <Swap index={index} prev={prev} className="text-[clamp(1.6rem,3vw,2.6rem)] leading-[1] font-semibold tracking-[-0.035em]">
              {(i) => slides[i].title}
            </Swap>
            <Swap index={index} prev={prev} delay={90} className="mt-1 text-[16px] leading-[22px]">
              {(i) => slides[i].caption ?? ""}
            </Swap>
            {onSelect&&<button type="button" className="wash-discover pointer-events-auto" onClick={()=>{manualPause.current=true;state.current.timer?.pause();setAutoplayPaused(true);onSelect(slide)}}>Discover fragrance</button>}
          </div>
          <div className="pointer-events-auto flex items-center gap-3">
            <button type="button" className="wash-play" onClick={toggleAutoplay} aria-label={autoplayPaused?"Play fragrance slideshow":"Pause fragrance slideshow"}>{autoplayPaused?"Play":"Pause"}</button>
            {[-1, 1].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => go(index + d)}
                aria-label={d < 0 ? "Previous slide" : "Next slide"}
                className="grid size-12 place-items-center rounded-full ring-1 ring-current/35 transition-[background-color,scale] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-current/15 active:scale-[0.94] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
              >
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                  <path d={d < 0 ? "M11 4 6 9l5 5" : "m7 4 5 5-5 5"} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            ))}
          </div>
        </div>
        <div className="mt-6 flex items-center gap-4 text-[14px] font-medium tabular-nums">
          <Swap index={index} prev={prev}>
            {(i) => String(i + 1).padStart(2, "0")}
          </Swap>
          <div aria-hidden="true" className="relative h-px flex-1 bg-current/25">
            <div ref={line} className="absolute inset-0 origin-left scale-x-0 bg-current" />
          </div>
          <span>{String(n).padStart(2, "0")}</span>
        </div>
      </div>
      <p className="sr-only" aria-live="polite">
        Slide {index + 1} of {n}: {slide.title}
      </p>
      <style>{`
        @keyframes wash-from-right { from { clip-path: ellipse(0% 75% at 100% 50%); } to { clip-path: ellipse(150% 150% at 100% 50%); } }
        @keyframes wash-from-left { from { clip-path: ellipse(0% 75% at 0% 50%); } to { clip-path: ellipse(150% 150% at 0% 50%); } }
        @keyframes wash-up { from { transform: translateY(calc(var(--dir) * 170%)); } to { transform: none; } }
        @keyframes wash-down { from { transform: none; } to { transform: translateY(calc(var(--dir) * -170%)); } }
        @keyframes wash-card-in { from { transform: translate3d(calc(var(--dir) * (50vw + 120%)), 8vh, 0) rotate(calc(var(--dir) * 16deg)); } to { transform: none; } }
        @keyframes wash-card-out { from { transform: none; } to { transform: translate3d(calc(var(--dir) * (-50vw - 120%)), 8vh, 0) rotate(calc(var(--dir) * -16deg)); } }
        @media (prefers-reduced-motion: reduce) { .wash-move { animation: none !important; } .wash-leave { display: none; } }
      `}</style>
    </section>
  );
}

/** Old and new text in one cell: the old leaves and the new arrives in the direction of travel, clipped top and bottom only. */
function Swap({ index, prev, delay = 0, className = "", children }: { index: number; prev: { index: number; dir: number } | null; delay?: number; className?: string; children: (i: number) => ReactNode }) {
  const dir = prev?.dir ?? 1;
  const part = (i: number, leaving: boolean) => (
    <span className="inline-block py-[0.15em] [clip-path:inset(0_-0.3em)]">
      <span
        className="wash-move inline-block"
        style={{ ["--dir" as string]: dir, animation: prev ? `${leaving ? "wash-down" : "wash-up"} 1s ${EASE} ${delay + (leaving ? 0 : 120)}ms both` : undefined }}
      >
        {children(i)}
      </span>
    </span>
  );
  return (
    <div className={`grid ${className}`}>
      {prev && prev.index !== index && (
        <div key={`out-${prev.index}-${index}`} aria-hidden="true" className="wash-leave [grid-area:1/1]">
          {part(prev.index, true)}
        </div>
      )}
      <div key={`in-${index}`} className="[grid-area:1/1]">
        {part(index, false)}
      </div>
    </div>
  );
}

export default ColourWash;
