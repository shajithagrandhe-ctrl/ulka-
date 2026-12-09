# ULKA page separation and reload intro

## Analysis before implementation

The checkout is Vite 6.4.6, React 19.3.1, TypeScript 5.9.3 and Tailwind 4.3.5. It is not a Next.js application. Its storefront used a single HTML template, native section hiding, a React/Framer Motion navbar, GSAP circle transitions and a shared in-memory cart. Fonts are Manrope and Cormorant Garamond. Existing responsive breakpoints and the black/silver/ivory design were retained.

Before editing, the Home template contained the hero, category discovery, full product grid and full story. The six existing products have unchanged IDs, names, prices, sizes, notes, descriptions, category/collection assignments and images. There was no product-detail, implemented auth/login, admin, database, order or payment service in this checkout. Existing account/checkout placeholders remain intact.

## Result

| URL | Rendered content |
| --- | --- |
| `/` | Existing cinematic hero and looping background video, branding, CTA, three featured products from the existing records and a short brand highlight. |
| `/about` | Existing brand introduction language, full story and editorial image/content. |
| `/collections` | Existing category overview, all six products and original category/collection filters. |
| `/men` | Only products 1 and 4, with available collection filtering. |
| `/women` | Only products 2 and 5, with available collection filtering. |

Unisex remains available at `/collections?category=Unisex`. Celestial and Oud remain collection filters, including combined queries such as `/collections?category=Unisex&collection=Oud`. Gender pages constrain every filter to their own category; products are never reassigned.

Each route mounts its own template into one shared main outlet using replaceChildren. Unrelated sections are not mounted or CSS-hidden. Shared header, footer, dialogs and store state remain outside that outlet. Native History API navigation updates the URL without reloading, responds to popstate, resets each route to its top, and keeps cart/favorites state alive. The primary navbar has five real links: Home, About, Collections, Men, Women. Existing icon design, active labels, mobile behavior and utility actions are reused.

The static build includes `/about/index.html`, `/collections/index.html`, `/men/index.html` and `/women/index.html`, in addition to `/index.html`. Asset URLs are root-relative, so direct loads and refreshes work on static hosts that serve directory index files, as well as Vite's history fallback. The downloadable offline HTML uses `#/about`-style URLs solely because file URLs cannot serve a website root; the actual source/build uses the requested real paths.

The original 4.29-second intro now replays on every document reload, even after a previous session visit. It still skips reduced motion and browser back/forward document restores, and is never mounted by internal route navigation. The Home hero video mounts and cleans up with Home; its pause preference survives internal navigation. Page changes use a short 180ms content animation without a loading screen, scroll lock or navigation delay.

## Files changed

| Files | Purpose |
| --- | --- |
| `src/routes.json`, `src/router.js` | Five-route manifest, actual page mounting, History API, filters/queries, utility navigation and offline-preview compatibility. |
| `src/pages/home.html`, `about.html`, `collections.html`, `men.html`, `women.html` | Existing content separated into route templates. |
| `src/layout.html`, `src/shared/catalog.html`, `src/shared/nav-icons.json` | Shared layout, catalog structure and retained SVG imagery. |
| `src/storefront.js` | Reused original data/cart logic and one shared product-card renderer, adapted to route constraints. |
| `src/main.tsx`, `src/HeroNavigation.tsx`, `components/ui/bottom-nav-bar.tsx` | Shared React navbar with five true links and active route state. |
| `src/hero-video.js` | Player mount/unmount lifecycle, listener cleanup and preserved pause preference. |
| `src/brand-intro-bootstrap.js`, `src/brand-intro.js` | Reload replay rule and asset handling for offline delivery. |
| `src/routing.css` | Scoped route headings/highlight styles, category-label sizing and overflow protection. Existing global styles/fonts remain unchanged. |
| `prepare-react.cjs`, `build-routes.cjs`, `portable-build.mjs`, `package-preview.cjs` | Route-template assembly, direct-entry files, source compilation and offline packaging. |
| `vite.config.ts`, `package.json`, `package-lock.json`, `.gitignore` | Root asset base, build/test commands, portable build/test dependencies and artifact exclusions. |
| `check-routes.cjs`, `check-build.cjs`, `check-react-nav.mjs`, existing media/intro/store tests | Route and preservation regression checks. |

`src/preview-template.html` and old one-shot migration/refresh helpers are retained as historical source backups; they are not used by the current entry or build. Edit the new page/layout/shared source files and use the commands below.

## Validation

Passed TypeScript checking and a fresh portable production build from source. The production React bundle was executed alongside the actual store/router scripts in a browser-like DOM test environment. Tests passed for all five direct URL initializations, all 25 navbar source/destination combinations, back/forward, refresh initialization with queries, category/collection intersections, image URL resolution, page-top behavior, cart sizes/quantity/removal/subtotals across routes, favorites, search, native dialogs, correct active links and Home media cleanup. No script errors were recorded in those tests. Direct-entry output files and referenced compiled assets were checked for every route. Original video assets are reused without re-encoding.

Intro tests cover replay on reload after a previous visit, no replay during internal navigation/back-forward restores, scroll and partial reverse, automatic/source-error exits, reduced motion, keyboard exit and cleanup. These are programmatic state/DOM checks, not proof of decoded-video smoothness or pixel layout.

### Remaining limitations

- Windows Application Control blocks Vite's native Rollup binary here. The verified `build:portable` command uses official Rollup WASM, TypeScript, Tailwind's JavaScript compiler and Terser without weakening that policy. Standard Vite build/dev remains available on machines where its native dependencies are allowed.
- Real desktop/mobile visual playback and overflow measurements have not been verified through a live browser connection. Responsive rules and DOM constraints are covered, but physical-device smoothness remains a manual check.
- Cart state remains in memory and clears on a full reload, matching the original behavior. Intro replay on reload does not add cart persistence.
- Auth, checkout, admin, database and product-detail services were absent before this restructuring and were not invented or removed.

## Commands

```sh
npm ci
npm run build:portable
node package-preview.cjs
npm test
```

On a machine permitting Vite's native dependencies, `npm run dev`, `npm run build` and `npm run preview` use the same source. For a static preview, serve `dist` as the web root, not the repository root.
