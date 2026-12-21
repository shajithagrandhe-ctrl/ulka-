import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { ColourWash, type WashSlide } from '@/components/ui/colour-wash';
import { OrbitSlider, type OrbitSlide } from '@/components/ui/orbit-slider';

declare global {
  interface Window {
    ulkaAssets?: Record<string, string>;
    ulkaHeroSlides?: OrbitSlide[];
    ulkaShowcaseSlides?: WashSlide[];
    ulkaOpenProduct?: (id: number) => void;
  }
}

export function FragranceShowcase() {
  const [heroHost, setHeroHost] = useState<HTMLElement | null>(() => document.getElementById('orbit-hero-root'));
  const [washHost, setWashHost] = useState<HTMLElement | null>(() => document.getElementById('colour-wash-root'));

  useEffect(() => {
    const update = () => {
      setHeroHost(document.getElementById('orbit-hero-root'));
      setWashHost(document.getElementById('colour-wash-root'));
    };
    window.addEventListener('ulka:route', update);
    return () => window.removeEventListener('ulka:route', update);
  }, []);

  const heroSlides = useMemo(
    () => (window.ulkaHeroSlides || []).map((slide) => ({ ...slide, src: window.ulkaAssets?.[slide.src] || slide.src })),
    [heroHost],
  );
  const washSlides = useMemo(
    () => (window.ulkaShowcaseSlides || []).map((slide) => ({ ...slide, src: window.ulkaAssets?.[slide.src] || slide.src })),
    [washHost],
  );

  return (
    <>
      {heroHost && heroSlides.length > 0 &&
        createPortal(
          <OrbitSlider
            slides={heroSlides}
            interval={6}
            duration={1.2}
            exploreLabel="Explore collection"
            onExploreCollection={() => window.ulkaRouter?.navigate('/collections')}
            onSelectSlide={(slide) => {
              if (slide.productId) window.ulkaOpenProduct?.(slide.productId);
            }}
          />,
          heroHost,
        )}
      {washHost && washSlides.length > 0 &&
        createPortal(
          <ColourWash
            slides={washSlides}
            interval={5}
            duration={1.1}
            onSelect={(slide) => {
              if (slide.productId) window.ulkaOpenProduct?.(slide.productId);
            }}
          />,
          washHost,
        )}
    </>
  );
}
