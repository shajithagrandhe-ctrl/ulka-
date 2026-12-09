# ULKA codebase audit before brand intro

Audited this checkout on 9 December 2026, before the intro integration.

| Area | Finding |
| --- | --- |
| Framework | Vite 6.4.6, React/React DOM 19.3.1, TypeScript 5.9.3. No Next.js, SSR or hydration root. Static storefront HTML plus React navigation and transition roots use createRoot. |
| Styling | Tailwind CSS 4.3.5 with @tailwindcss/vite. shadcn-compatible components.json; UI components in components/ui, aliases map @ to the project root. |
| Homepage | src/preview-template.html generates index.html through prepare-react.cjs. Hero, category discovery, six-product collection, story, footer, account/cart/search dialogs. dist contains retained production bundles. |
| Routing | src/transitions.js switches Home, Shop/category/collection and About sections. No React Router, server routes, or history pushState routing. Hash-style anchors are intercepted. |
| Navbar | components/ui/bottom-nav-bar.tsx with src/HeroNavigation.tsx. Home, Shop all, Sun/Men, Moon/Women, Sparkle/Unisex, Collections and About. Search, account, bag and overflow controls remain in the HTML header. |
| Footer | Existing ULKA wordmark, demo text and Our story link in the template. |
| Styles and fonts | src/styles.css, navigation.css, hero-navigation.css and hero-video.css. Manrope body and Cormorant Garamond display fonts, online Google font stylesheet with local fallbacks. Black, silver and ivory palette. |
| Animation | GSAP 3.15.1, @gsap/react 2.1.2, Framer Motion 15.0.2. GSAP circle reveal uses useGSAP cleanup; Framer Motion controls nav labels. Standalone transition fallback uses native requestAnimationFrame. No existing ScrollTrigger instances. |
| Hero media | One persistent muted/looping background MP4, poster fallback, existing pause button, visibility/section pause and reduced-motion handling in src/hero-video.js. |
| Product/cart state | Six unchanged demo records, prices 1399–1999 INR, 50/100 ml options, filtering, favorites, cart quantity and subtotal logic in the template's existing script. State is in memory, not persisted to storage. |
| Auth/checkout | Existing account and checkout descriptions are placeholders. No working auth, payment, order API or session provider in this checkout. |
| Admin/database | No admin implementation, database schema, Supabase client, DB credentials or database calls in this checkout. No such functionality is removed or replaced by the intro. |
| Breakpoints | styles.css: 650, 900, 1600px; navigation.css: 500, 720px; hero-navigation.css: 350, 500, 820, 1100px; hero-video.css: 650, 900px. |

## Integration decision

Use an isolated native JavaScript/CSS intro controller rather than introduce GSAP ScrollTrigger pinning into the section-switching storefront. The intro lives outside both React roots, adds no document height, does not lock scrolling or change focus, and cleans up its listeners, timers, frame callbacks and player on exit, page hide or navigation. There is no new ScrollTrigger instance or hydration mismatch to clean up.

Preserve the existing circle reveal for internal navigation, while replacing its initial-page invocation with the brand intro. The intro uses the exact supplied public/videos/ulka-intro.mp4 (4.2917 seconds of video, 1280×720, 1,885,939 bytes). An inert template prevents loading it for reduced-motion, already-seen, reload, back/forward or deep-link entry. sessionStorage is written when the intro starts so interrupted visits do not replay. Storage failure falls back to the current document's seen flag and navigation type checks.

Scroll controls the overlay's opacity and small video scale. The homepage scrolls naturally underneath; reverse scrolling can restore a partially faded intro before completion. Completing the exit commits it for the session. The source is not repeatedly seeked during scrolling. Video end triggers a short dissolve; rejection, media failure, delayed startup, navigation, hidden-page and keyboard paths fail open. Mobile uses contain framing on black so ULKA lettering is not horizontally cropped.

The hero background player pauses behind the intro and resumes its existing behavior afterward. No products, sections, navigation destinations, cart calculations, dialogs, fonts or responsive breakpoints are removed.

## Validation and delivery

Passed automated checks: first-load playback request, reduced-motion skip, session/reload/history/deep-link skip, partial reverse scroll, complete scroll exit, source-end exit, startup timeout, blocked-autoplay recovery, navigation/keyboard exit, listener/timer/frame cleanup, background player state, required video attributes and responsive CSS rules. Existing product filtering, 50/100 ml cart additions, quantity/removal/subtotals, bag/account dialog actions and section navigation were exercised using the real store script in a simulated DOM. A byte comparison confirmed that original markup/content/styles and the existing compiled React bundle were unchanged except for the initial-splash guard and hero pause coordination.

These are code/state regression checks, not real browser playback or device tests. Live preview access has timed out in this Windows environment. Real desktop/mobile framing, autoplay policy and perceived transition smoothness remain unverified. No fresh Vite build was possible without installed dependencies in this checkout; the retained production entry was updated by an exact one-occurrence startup-guard substitution, syntax-checked and renamed with a new content hash. The matching source change is in src/main.tsx.

The normal source/build loads /videos/ulka-intro.mp4 only when the inert template is mounted. The downloadable standalone HTML embeds the original intro and hero videos once each for offline viewing, so it necessarily contains their bytes even when a session skips playback.

To reproduce: npm ci, node prepare-react.cjs, npm run build, node package-preview.cjs. To update the retained build without changing React: node refresh-intro.cjs, node refresh-hero-video.cjs, node prepare-react.cjs, node package-preview.cjs. Focused checks: node check-brand-intro.cjs, node check-storefront.cjs, node check-hero-video.cjs, node check-preview.cjs. No new runtime dependencies were added.
