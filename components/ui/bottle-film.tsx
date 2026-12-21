import { useEffect, useRef, useState } from 'react';

export function BottleFilm({ poster }: { poster: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const el = video.current;
    if (!el) return;
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    let visible = false;
    const sync = () => {
      if (!visible || document.hidden || media.matches || paused) el.pause();
      else void el.play().catch(() => setPaused(true));
    };
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
    observer.observe(el);
    media.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    return () => { observer.disconnect(); media.removeEventListener('change', sync); document.removeEventListener('visibilitychange', sync); el.pause(); };
  }, [paused]);
  return <div className="bottle-film">
    {failed ? <img src={poster} alt="ULKA fragrance bottle" /> : <video ref={video} src="/videos/ulka-hero-clean.mp4" poster={poster} muted loop playsInline preload="metadata" aria-label="ULKA bottle brand animation" onError={() => setFailed(true)} />}
    {!failed && <button type="button" className="film-motion" aria-label={paused ? 'Play bottle animation' : 'Pause bottle animation'} onClick={event => { event.stopPropagation(); setPaused(!paused); }}>{paused ? '▶' : 'Ⅱ'}</button>}
  </div>;
}
