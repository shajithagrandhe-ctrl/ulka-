# ULKA navbar and circle reveal

The downloadable HTML preview runs directly in a browser. React, Framer Motion, Lucide icons and GSAP are bundled into it, along with the perfume image. No package installation is needed to open the preview. Optional Google fonts load online; local serif and sans-serif fallbacks are included.

## Run the React project

```sh
npm install
npm run dev
```

```sh
npm run build
npm run preview
```

Dependencies installed successfully and the TypeScript/production build passed. Code checks passed for the real React navigation's active states, accessible labels, screen navigation, reduced motion, repeated transitions and cleanup. Live browser checks were blocked by the preview browser's connection/policy restrictions.

Run `node prepare-react.cjs` after changing the HTML template or transition adapter, then `npm run build`. Run `node package-preview.cjs` after a successful build to refresh the downloadable self-contained HTML. Run `node check-preview.cjs && node check-react-nav.cjs` for the focused checks.

## Structure

- `components/ui/circle-reveal-loader.tsx`: the supplied reveal, with reduced-motion support, cleanup, and an `onCovered` callback to change the screen while covered.
- `components/ui/bottom-nav-bar.tsx`: the supplied Framer Motion pattern adapted to Home, Shop all, Men, Women, Unisex, Collections and About. Keeps the defaultIndex, className and stickyBottom props, and adds controlled activeIndex/onSelect and collectionsOpen for real screen navigation.
- `src/HeroNavigation.tsx`: connects navigation to the store screens and Celestial/Oud popover.
- `components/ui/demo.tsx`: standalone React demo.
- `src/main.tsx`: mounts the loader and replays it on navigation.
- `src/styles.css`: the existing design plus Tailwind v4 entry point.
- `src/navigation.css`: reference navbar and transition styling.
- `src/hero-navigation.css`: merged hero header, symbol dock and responsive active labels.
- `src/transitions.js`: standalone preview adapter and screen navigation.
- `components.json`: shadcn-compatible aliases and Tailwind configuration.
- `lib/utils.ts`: shadcn class-name helper.

Shared UI lives in `/components/ui` so the supplied `@/components/ui/...` imports and shadcn-generated components resolve consistently. `@` maps to the project root in Vite and TypeScript. The project already includes React, TypeScript, Tailwind, GSAP, and @gsap/react dependency declarations. No CLI initialization is needed to use this component. To add a shadcn component later, run `npx shadcn@latest add button` from this directory after npm access works.

The header overlays the hero image without a separate background, border or gap. Its center dock uses the reference symbols: Sun for Men, Moon for Women and four-point Sparkle for Unisex. Other sections use House, Grid, Layers and Info icons. Search, account, bag and the overflow menu remain at the right. On desktop the active label expands inside its pill; on phones it appears beneath the selected symbol so all seven controls fit. The mobile dock remains integrated at the top of the hero; stickyBottom is left false. Every icon retains an accessible label, tooltip and keyboard focus indicator. Framer Motion's useReducedMotion and the splash respect reduced-motion preferences. No theme/context providers or additional image assets are required.

The circle reveal runs on initial entry and changes between Home, shop/category/collection screens, and About. Filtering within a screen and opening account/bag overlays do not replay the splash. Account, payment and order services remain placeholders from the design-preview scope.

ULKA overrides the component's sample colors with silver, ivory and charcoal. The splash uses the original 0.85-second layers and 0.58-second overlap. The React component blocks pointer input during the transition and restores scrolling when complete or unmounted.

## Supplied hero background video

Only hero media markup, its styles, playback handling and packaging were changed for this integration. The navbar, content, routing, typography, shopping functionality and compiled React bundles were compared with the previous source package and remain unchanged.

The asset is `public/watermark-removed-gemini_generated_video_43667efd.mp4`: 3,685,025 bytes, 1280 × 720, ten seconds of video, SHA-256 `72452b645ea8cc5c958b993104d5126baa0b3191500fdb4b61a92bbd95bedc8e`. It contains an audio track but playback is always muted. MP4 metadata precedes media data, so no remux, re-encoding or replacement was needed. Copies in the build and the single embedded standalone player were checked against the original hash.

One absolutely positioned video covers the hero with autoplay, muted, loop and playsinline. Native controls are omitted. The existing image remains behind it and is also its poster. The video becomes visible only when a decoded frame is available. Buffering and the native loop seek retain that surface; no fades, manual currentTime resets, source changes or reloads conceal the source boundary. The small dark scrim and hero content have explicit stacking, with the existing navbar above them. Framing follows the previous poster's center/60%/70% focal positions across desktop/tablet/mobile. The existing pause control operates the video; it pauses when the page or hero is hidden. Reduced-motion preferences start paused. Playback rejection displays the fallback and permits a gesture to retry; an unrecoverable media error leaves the fallback visible.

`src/hero-video.js` and `src/hero-video.css` contain the integration. After editing them, run `node refresh-hero-video.cjs`, `node prepare-react.cjs`, and `node package-preview.cjs` to update the existing prebuilt preview without rebuilding unrelated React code. A future Vite build includes the source links normally. Run `node check-hero-video.cjs` for focused checks.

Passed: exact video hash, one player/source, native looping attributes, full-bleed geometry/stacking declarations, responsive focal rules, pause/resume state, hidden-section/page behavior, buffering/seek frame retention, rejected-autoplay recovery, media-error fallback and reduced-motion handling. These playback tests use simulated media events; they do not prove real decoding or visual continuity.

Live browser testing was attempted but the local preview connection timed out. Real autoplay, repeated loop playback, device framing and visible first/last-frame continuity remain unverified. The source's loop boundary has not been assessed and must not be described as seamless. Review the preview for at least three loops, at desktop/tablet/mobile widths; test the pause button and block the MP4 request to verify fallback rendering. No artificial transition was added to hide any source discontinuity.
