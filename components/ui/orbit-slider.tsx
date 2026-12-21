"use client";
import { BottleFilm } from "./bottle-film";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

export type OrbitSlide = {
  src: string;
  alt: string;
  title: string;
  tags?: [string, string, string] | string[];
  caption?: string;
  productId?: number;
  slug?: string;
};

type Props = {
  slides: OrbitSlide[];
  /** Seconds each slide stays before the next; the ring fills as it counts. 0 turns autoplay off. */
  interval?: number;
  /** How long the reveal takes, in seconds. */
  duration?: number;
  className?: string;
  exploreLabel?: string;
  onExploreCollection?: () => void;
  onSelectSlide?: (slide: OrbitSlide) => void;
};

const EASE = "cubic-bezier(0.76, 0, 0.24, 1)";
// Where the dot sits on the ring, and how far apart the three labels are, in degrees (0 is three o'clock).
const DOT = -32;
const STEP = 17;
// The labels ride just outside the ring; on a phone, just inside it, so they stay on screen.
const labelR = (g: { r: number; w: number }) => (g.w < 640 ? g.r - 14 : g.r + 18);

/**
 * A full-screen slider with an orbit: a thin ring over the photo carries three labels and a dot. Each new
 * slide opens out of the dot as a growing circle while the labels travel on round the ring and the next three
 * follow them in. The ring fills as the slide's time runs down. Arrows, swipes, the keyboard and the little
 * stack of next slides all move it cleanly in an endless loop.
 */
export function OrbitSlider({
  slides,
  interval = 6,
  duration = 1.2,
  className = "",
  exploreLabel = "Explore collection",
  onExploreCollection,
  onSelectSlide,
}: Props) {
  const host = useRef<HTMLElement>(null);
  const layers = useRef<(HTMLImageElement | null)[]>([null, null]);
  const ring = useRef<SVGCircleElement>(null);
  const pulse = useRef<SVGCircleElement>(null);
  const labels = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  // The slide before, and which way we went, for the labels' hand-over.
  const [prev, setPrev] = useState<{ index: number; dir: number } | null>(null);
  const goRef = useRef<(to: number) => void>(() => {});
  const [geo, setGeo] = useState({ cx: 0, cy: 0, r: 0, w: 0, h: 0 });
  const state = useRef({ index: 0, front: 0, busy: false, timer: null as Animation | null, paused: false });
  const reduced = useRef(false);

  // Every slide loaded up front, so each reveal is instant.
  useEffect(() => {
    slides.forEach((sl) => {
      const img = new Image();
      img.src = sl.src;
    });
  }, [slides]);

  // The ring: right of centre on wide screens, high and centred on phones.
  useEffect(() => {
    reduced.current = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const el = host.current!;
    const fit = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      const phone = w < 640;
      setGeo(phone ? { cx: w * 0.5, cy: h * 0.4, r: w * 0.36, w, h } : { cx: w * 0.64, cy: h * 0.5, r: Math.min(w, h) * 0.34, w, h });
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const n = slides.length;
  const dotAt = () => {
    const a = (DOT * Math.PI) / 180;
    return { x: geo.cx + Math.cos(a) * geo.r, y: geo.cy + Math.sin(a) * geo.r };
  };

  // The ring's countdown: its stroke draws round once per slide, then the next one comes continuously.
  const countdown = useCallback(
    (wait = 0) => {
      const s = state.current;
      const c = ring.current;
      const old = s.timer;
      s.timer = null;
      if (!c || !interval || reduced.current) {
        old?.cancel();
        return;
      }
      const len = 2 * Math.PI * Number(c.getAttribute("r"));
      c.style.strokeDasharray = `${len}`;
      const begin = () => {
        old?.cancel();
        const t = c.animate(
          { strokeDashoffset: [len, 0] },
          { duration: interval * 1000, delay: Math.max(0, wait - 320), easing: "linear", fill: "forwards" },
        );
        if (s.paused) t.pause();
        t.onfinish = () => goRef.current(s.index + 1);
        s.timer = t;
      };
      if (!old) return begin();
      old.pause();
      const fade = c.animate({ opacity: [1, 0] }, { duration: 320, easing: "ease-out", fill: "forwards" });
      fade.onfinish = () => {
        begin();
        fade.cancel();
      };
    },
    [interval],
  );

  // The reveal itself: the new slide opens out of the dot while the old one sinks back beneath it.
  const reveal = (next: number, forward: boolean, front: HTMLImageElement, back: HTMLImageElement) => {
    const s = state.current;
    const { x, y } = dotAt();
    // Far enough to cover the furthest corner.
    const reach = Math.hypot(Math.max(x, geo.w - x), Math.max(y, geo.h - y)) + 4;
    const ms = duration * 1000;
    front.style.zIndex = "2";
    back.style.zIndex = "1";
    const done = () => {
      s.front = 1 - s.front;
      s.busy = false;
      back.getAnimations().forEach((a) => a.cancel());
    };
    if (reduced.current) {
      front.animate({ opacity: [0, 1] }, { duration: 400, fill: "forwards" }).onfinish = done;
    } else {
      // A ring breathes out from the dot as the new slide opens from it.
      pulse.current?.animate({ r: ["5px", "34px"], opacity: [0.7, 0] }, { duration: 900, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
      front.getAnimations().forEach((a) => a.cancel());
      front.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${reach}px at ${x}px ${y}px)`], transform: ["scale(1.12)", "scale(1)"] },
        { duration: ms, easing: EASE, fill: "forwards" },
      ).onfinish = done;
      back.animate({ transform: ["scale(1)", "scale(1.05)"], filter: ["brightness(1)", "brightness(0.45)"] }, { duration: ms, easing: EASE, fill: "forwards" });
    }
    setPrev({ index: s.index, dir: forward ? 1 : -1 });
    s.index = next;
    setIndex(next);
    countdown(ms * 0.6);
  };

  const go = useCallback(
    (to: number) => {
      const s = state.current;
      if (s.busy || !n) return;
      const next = ((to % n) + n) % n;
      if (next === s.index) return;
      const forward = to > s.index || (s.index === n - 1 && next === 0 && to !== n - 2);
      s.busy = true;
      const back = layers.current[s.front]!;
      const front = layers.current[1 - s.front]!;
      front.src = slides[next].src;
      front.alt = slides[next].alt;
      // Only once the picture is ready, so the reveal never opens on an empty frame.
      front
        .decode()
        .catch(() => {})
        .then(() => reveal(next, forward, front, back));
    },
    // reveal reads the same props and geometry.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [n, slides, duration, geo, countdown],
  );

  useEffect(() => {
    goRef.current = go;
  });

  // The labels: once the new slide's three are in place, the old three travel on round the ring and fade,
  // and the new three come in behind them.
  useLayoutEffect(() => {
    const box = labels.current;
    if (!box || !prev || reduced.current) return;
    const ms = duration * 1000;
    [...box.children].forEach((el) => {
      const node = el as HTMLElement;
      const outgoing = Number(node.dataset.set) === prev.index;
      const base = DOT + Number(node.dataset.slot) * STEP;
      const keys = outgoing ? [base, base + prev.dir * 70] : [base - prev.dir * 70, base];
      node.animate(
        { transform: keys.map((a) => `rotate(${a}deg) translateX(${labelR(geo)}px) rotate(${-a}deg)`), opacity: outgoing ? [1, 0] : [0, 1] },
        { duration: ms * 0.9, easing: EASE, fill: "both", delay: outgoing ? 0 : ms * 0.12 + Number(node.dataset.slot) * 60 },
      );
    });
  }, [index, prev, duration, geo]);

  // Start the clock, and keep it paused while the slider is off screen or being looked at closely.
  useEffect(() => {
    countdown();
    const el = host.current!;
    const s = state.current;
    const io = new IntersectionObserver(([e]) => {
      s.paused = !e.isIntersecting;
      if (e.isIntersecting) s.timer?.play();
      else s.timer?.pause();
    });
    io.observe(el);
    return () => {
      io.disconnect();
      s.timer?.cancel();
    };
  }, [countdown]);

  // Keys and swipes (click without horizontal swipe navigates to active product when handler provided).
  useEffect(() => {
    const el = host.current!;
    const onKey = (e: KeyboardEvent) => {
      if (!el.contains(document.activeElement) && document.activeElement !== document.body) return;
      if (e.key === "ArrowRight") go(state.current.index + 1);
      if (e.key === "ArrowLeft") go(state.current.index - 1);
    };
    let start: { x: number; y: number; target: EventTarget | null } | null = null;
    const down = (e: PointerEvent) => {
      start = { x: e.clientX, y: e.clientY, target: e.target };
    };
    const up = (e: PointerEvent) => {
      if (!start) return;
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
        go(state.current.index + (dx < 0 ? 1 : -1));
      } else if (Math.abs(dx) < 8 && Math.abs(dy) < 8) {
        const target = start.target as HTMLElement | null;
        if (!target?.closest("button,a")) {
          onSelectSlide?.(slides[state.current.index]);
        }
      }
      start = null;
    };
    window.addEventListener("keydown", onKey);
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointerup", up);
    return () => {
      window.removeEventListener("keydown", onKey);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointerup", up);
    };
  }, [go, onSelectSlide, slides]);

  const slide = slides[index];
  const len = 2 * Math.PI * geo.r;
  const dot = dotAt();
  const tagsFor = (i: number) => (slides[i]?.tags ?? []).slice(0, 3);
  const sets = prev && prev.index !== index ? [prev.index, index] : [index];

  return (
    <section
      ref={host}
      aria-roledescription="carousel"
      aria-label="ULKA signature fragrances"
      className={`rh-inter-tight relative h-svh min-h-[34rem] touch-pan-y overflow-hidden bg-black text-white select-none cursor-pointer ${className}`}
      style={{ fontFamily: "'Inter Tight', sans-serif" }}
    >
      {[0, 1].map((k) => (
        // eslint-disable-next-line @next/next/no-img-element -- two layers swapped by hand
        <img
          key={k}
          ref={(el) => {
            layers.current[k] = el;
          }}
          src={k === 0 ? slides[0]?.src : slides[1 % n]?.src}
          alt={k === 0 ? slides[0]?.alt : ""}
          draggable={false}
          className="orbit-bottle absolute inset-0 size-full object-contain object-center will-change-transform"
          style={{ zIndex: k === 0 ? 2 : 1 }}
        />
      ))}
      {geo.r > 0 && <div className="orbit-film" style={{ left: geo.cx - geo.r, top: geo.cy - geo.r, width: geo.r * 2, height: geo.r * 2 }}><BottleFilm poster={slide.src} /></div>}
      {/* High-contrast monochrome scrims for top navbar & bottom typography readability */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[3] bg-[linear-gradient(180deg,rgba(0,0,0,0.62)_0%,rgba(0,0,0,0.14)_36%,rgba(0,0,0,0.34)_72%,rgba(0,0,0,0.82)_100%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[3] bg-[radial-gradient(90%_70%_at_0%_100%,rgba(0,0,0,0.72),transparent_62%)]"
      />

      {/* The orbit: the ring, its countdown, the dot, and the labels riding it. */}
      {geo.r > 0 && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[4]">
          <svg className="absolute inset-0 size-full overflow-visible" width={geo.w} height={geo.h}>
            <circle cx={geo.cx} cy={geo.cy} r={geo.r} fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="1" />
            <circle
              ref={ring}
              cx={geo.cx}
              cy={geo.cy}
              r={geo.r}
              fill="none"
              stroke="white"
              strokeWidth="1.5"
              strokeDasharray={len}
              strokeDashoffset={len}
              transform={`rotate(${DOT} ${geo.cx} ${geo.cy})`}
            />
            <circle ref={pulse} cx={dot.x} cy={dot.y} r="5" fill="none" stroke="white" strokeWidth="1" opacity="0" />
            <circle cx={dot.x} cy={dot.y} r="5" fill="white" />
            <line x1={dot.x} y1={dot.y} x2={dot.x + 60} y2={dot.y - 60} stroke="rgba(255,255,255,0.55)" strokeWidth="1" />
          </svg>

        </div>
      )}

      {/* The title, CTA buttons, count and next reel. */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[5] flex flex-wrap items-end justify-between gap-6 p-[5vw] pb-[6vh]">
        <div className="max-w-[44rem]">
          <Swap index={index} prev={prev} className="mb-3 text-[14px] font-medium tabular-nums">
            {(i) => (
              <span className="opacity-85">
                {String(i + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
              </span>
            )}
          </Swap>
          <Swap index={index} prev={prev} words className="text-[clamp(2.75rem,7.5vw,6.8rem)] leading-[0.95] font-semibold tracking-[-0.04em]">
            {(i) => slides[i].title}
          </Swap>
          <Swap index={index} prev={prev} delay={90} className="mt-3 text-[16px] leading-[22px]">
            {(i) => <span className="opacity-90">{slides[i].caption ?? ""}</span>}
          </Swap>
          <div className="pointer-events-auto mt-6 flex flex-wrap items-center gap-3">
            {onExploreCollection && (
              <button
                type="button"
                className="orbit-hero-cta"
                onClick={onExploreCollection}
              >
                {exploreLabel}
              </button>
            )}
            {onSelectSlide && (
              <button
                type="button"
                className="orbit-view-pill"
                onClick={() => onSelectSlide(slide)}
              >
                View {slide.title}
              </button>
            )}
          </div>
        </div>
        <div className="pointer-events-auto flex items-center gap-3">
          {[-1, 1].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => go(index + d)}
              aria-label={d < 0 ? "Previous slide" : "Next slide"}
              className="grid size-12 place-items-center rounded-full bg-white/15 backdrop-blur-md transition-[background-color,scale] duration-500 ease-[cubic-bezier(0.19,1,0.22,1)] hover:bg-white/30 active:scale-[0.94] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                <path d={d < 0 ? "M11 4 6 9l5 5" : "m7 4 5 5-5 5"} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          ))}
        </div>
      </div>
      <p className="sr-only" aria-live="polite">
        Slide {index + 1} of {n}: {slide.title}
      </p>
      <style>{`
        @keyframes orbit-in { from { transform: translateY(calc(var(--dir) * 135%)); } to { transform: none; } }
        @keyframes orbit-out { from { transform: none; } to { transform: translateY(calc(var(--dir) * -135%)); } }
        @keyframes orbit-join { from { opacity: 0; } }
        @media (prefers-reduced-motion: reduce) { .orbit-move, [class*="animate-[orbit"] { animation: none !important; } }
      `}</style>
    </section>
  );
}

/** Old and new text in one cell: the old leaves and the new arrives in the direction of travel. */
function Swap({
  index,
  prev,
  words = false,
  delay = 0,
  className = "",
  children,
}: {
  index: number;
  prev: { index: number; dir: number } | null;
  words?: boolean;
  delay?: number;
  className?: string;
  children: (i: number) => React.ReactNode;
}) {
  const dir = prev?.dir ?? 1;
  const parts = (i: number, leaving: boolean) => {
    const content = children(i);
    const pieces = words && typeof content === "string" ? content.split(" ") : [content];
    return pieces.map((piece, w) => (
      <span key={w} className="inline-block py-[0.1em] [clip-path:inset(0_-0.3em)]">
        <span
          className="orbit-move inline-block"
          style={{
            ["--dir" as string]: dir,
            animation: prev
              ? `${leaving ? "orbit-out" : "orbit-in"} 1s cubic-bezier(0.76, 0, 0.24, 1) ${delay + w * 55 + (leaving ? 0 : 120)}ms both`
              : undefined,
          }}
        >
          {piece}
          {words && w < pieces.length - 1 ? "\u00a0" : null}
        </span>
      </span>
    ));
  };
  return (
    <div className={`grid ${className}`}>
      {prev && prev.index !== index && (
        <div key={`out-${prev.index}-${index}`} aria-hidden="true" className="[grid-area:1/1]">
          {parts(prev.index, true)}
        </div>
      )}
      <div key={`in-${index}`} className="[grid-area:1/1]">
        {parts(index, false)}
      </div>
    </div>
  );
}

export default OrbitSlider;
