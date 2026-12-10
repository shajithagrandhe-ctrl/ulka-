# ULKA navigation, transitions and bag feedback

The project already supports TypeScript, Tailwind and the shadcn component structure. Reusable UI components remain in `components/ui`; global and route styles remain in `src`. GSAP and @gsap/react were already installed, so no dependencies were added.

## Changes

- Adapted the supplied `circle-reveal-loader.tsx` to charcoal, grey and silver. The slower version uses sine easing, longer opacity fades and direct circle clipping instead of rebuilding a full-screen radial-gradient mask every frame. It runs for approximately 1,120 ms on changed routes and collection queries, without waiting to navigate, blocking pointer input, hiding the main content or locking scrolling. Reduced-motion users bypass it. Same-URL clicks and initial page loading do not replay it; the existing brand intro continues to own initial entry.
- Mounted the transition through the shared React navigation host. A newer navigation replaces the previous overlay and cleans up its GSAP context/timeline. Browser back/forward, category links, filters, footer links and search use the same route event.
- Added a four-point Unisex navbar symbol and independent `/unisex` route, rendering only the existing Unisex product records. Existing `/collections?category=Unisex` links remain supported. Category/filter/search destinations now use the independent route where appropriate.
- Matched utility icon and logo colours to Home's dark video and the light About/collection pages. The utility actions share one understated translucent capsule with themed border, badge, hover and focus colours. Added BEYOND FASHION beneath the ULKA navbar wordmark.
- Added persistent, size-specific “Added to bag” button feedback. The button remains usable to add another item. Changing size, removing the final unit and returning to a product update its label from the actual cart state. Existing toast, quantity, subtotal, favorites and pricing logic remain.

The clean replacement hero video from the preceding change is retained. Product identities, descriptions, prices, assignments and photo bytes were not changed in this task.

## Files

- `components/ui/circle-reveal-loader.tsx`, `components/ui/bottom-nav-bar.tsx`, `src/HeroNavigation.tsx`: supplied animation and shared React navigation.
- `src/router.js`, `src/routes.json`, `src/pages/unisex.html`, `src/pages/collections.html`, `src/shared/nav-icons.json`: sixth route, category navigation and route events.
- `src/layout.html`, `src/hero-navigation.css`, `src/routing.css`: tagline, cohesive themed controls and feedback styling.
- `src/storefront.js`: button feedback and selected-size memory, retaining product records.
- `prepare-react.cjs`, `build-routes.cjs`, generated `index.html`: six-route entry generation.
- `check-routes.cjs`, `check-react-nav.mjs`, `check-build.cjs`: expanded regression coverage.

## Validation

The production-source DOM checks cover all six direct URL routes, all 36 navbar combinations, Unisex-only filtering, queries, back/forward, search, media lifecycle and zero recorded script errors. Additional checks exercise rapid transitions, one overlay maximum, automatic removal, no scroll/pointer lock, same-route skip, reduced-motion skip and size-aware add/remove/re-entry feedback. Existing product/hero/intro checks remain in the test suite.

Live desktop/mobile visual alignment and decoded-video smoothness remain unverified. The local preview endpoint did not respond within its readiness check, so its server was stopped. Publishing status should be confirmed separately before treating the existing hosted URL as updated. GitHub pushing remains paused at the user's request.

## Video-only hero follow-up

Removed the old Home image element and poster attribute, retaining the supplied MP4 unchanged. Video is visible by default and preloads directly; rendering no longer waits on requestVideoFrameCallback, which can be delayed for hidden or compositor-throttled media. Intro handoff and aborted playback recover without repeated play calls. Explicit retry is available after a media error, including an error while the previous play promise is pending. Native looping retains the decoded surface without resetting currentTime or reloading the source. Reduced-motion and blocked playback use the monochrome hero surface and existing play control rather than an old photo.

Checks cover the no-callback visibility regression, intro handoff, bounded AbortError retry, stale play completion after a successful error retry, no image/poster in Home, longer splash lifetime, exact media bytes and the existing six-route/cart suite. Live browser decoding was not verified because the available browser required a separate sign-in.
