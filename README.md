# ULKA — Beyond Fashion

Luxury perfume storefront built with React, TypeScript, Vite and Tailwind CSS.

## Run locally

```sh
npm ci
npm run dev
```

## Build and test

```sh
npm run build
npm test
```

On systems that block Vite's native Rollup binary, use the supported WASM build:

```sh
npm run build:portable
node package-preview.cjs
npm test
```

`npm test` checks the current build and offline preview. Run `node package-preview.cjs` after a standard build too. The standalone HTML uses hash navigation for local-file compatibility; the hosted application uses real URL paths.

Serve `dist` as the web root. Directory entry files support `/`, `/about`, `/collections`, `/men`, `/women` and `/unisex` on static hosts that serve `index.html` in route directories.

## Project structure

- `src/pages/`: independent page content.
- `src/layout.html`: shared header, footer and dialogs.
- `src/router.js`: History API routing and search.
- `src/storefront.js`: central product records, shared cards and cart interactions.
- `components/ui/`: reusable React navigation and animation components.
- `public/products/`: supplied product photographs at original quality.
- `public/videos/ulka-hero-clean.mp4`: supplied Home background video.
- `public/videos/ulka-intro.mp4`: brand introduction, replayed on document reload with reduced-motion support.

The catalogue contains six retained demo products and four supplied products. Prices/categories/collections for the supplied entries are demo values; label-confirmed volumes and concentrations are preserved. Cart/favorites are in memory and reset on a full reload. Authentication, database, payments, admin and dedicated product-detail services are not implemented in this checkout.

See `NAVIGATION_REPORT.md`, `ROUTING_REPORT.md` and `PRODUCT_ASSETS_REPORT.md` for implementation details, verification results and remaining visual-testing limits. Historical migration helpers and `src/preview-template.html` are retained as backups; current builds use the page/layout/shared files above.

Dependency folders, generated builds, logs and offline preview exports are excluded from Git. All required source images and videos are included.
