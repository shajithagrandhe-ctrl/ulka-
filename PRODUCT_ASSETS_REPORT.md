# ULKA supplied products and hero video

## Catalogue result

There are now 10 products: six unchanged demo records (IDs 1–6) and four supplied products (IDs 7–10). No demo record or demo image was replaced or deleted, following the instruction to leave demo data undisturbed. Four original photographs were mapped by their visible labels; none requires identity clarification. Four short and detailed descriptions were added, based on visual presentation without invented fragrance or performance claims.

| ID | Supplied product | Original photograph | Demo price | Demo category / collection | Confirmed label |
| --- | --- | --- | --- | --- | --- |
| 7 | Oeno Water | b4291fe5-8d72-4f4b-b929-9f29b55e17ba.jpg | ₹1,499 | Men / Celestial | 100 ml, Eau de Parfum |
| 8 | Candy Boo | a66c79a1-1946-4236-ad3f-04c733da6fae.jpg | ₹1,799 | Women / Celestial | 100 ml, Eau de Parfum |
| 9 | Classico | f08f2bda-3e8e-4e54-aa45-c1f60c5fcdae.jpg | ₹1,599 | Unisex / Celestial | 100 ml, Extrait de Parfum |
| 10 | Nude Vanilla | 604eaded-916c-47b6-818b-3a937dcc8439.jpg | ₹1,899 | Unisex / Celestial | 100 ml, Eau de Parfum |

Prices, categories and collection assignments for these four entries are explicitly authorised demo data, identified as such in each product's expandable details. The 100 ml price is the displayed price; no demo 50-to-100 ml surcharge is added to these new entries. Existing demo size pricing is preserved.

All four JPEG files retain their original bytes and dimensions. Product photos use contain positioning without the demo colour filters. Candy Boo is shown as the supplied packaging photograph; a bottle photo was not provided. There is one supplied image per product, so no extra gallery angles have been invented.

The shared renderer and central data in src/storefront.js supply Home, Collections, Men, Women, search and cart. Home features the first three supplied entries. All four are in Collections and their demo categories. Product details expand within the existing card; dedicated product-detail routes did not exist before this change and were not added. No backend, auth, database or admin services were changed.

## Hero video

The exact supplied watermark-removed-gemini_generated_video_8dd6a5b5.mp4 is served at /videos/ulka-hero-clean.mp4. It is 3,177,597 bytes, 1280 × 720, with a 10-second video track. Its metadata precedes the media payload. SHA-256: 5e791693f4d27ed91844daf1de860e291fc535902af80dea563a5f65c404312e.

No compression, conversion, trimming or artificial loop transition was applied. The existing full-cover responsive hero and subtle overlay, muted autoplay/loop/inline attributes, pause control, visibility handling and playback-error/reduced-motion fallback remain. The introduction video and its reload rule are unchanged. The Home image and poster have now been removed; a video-only hero uses a monochrome surface while unavailable or motion-reduced, with the existing play/retry control. The immediately preceding hero file has been removed from public/videos and the deployed build. The active player and offline asset map use only the replacement. An assertion verifies that the hero template changed only its video URL; navbar, products, global/hero styles, intro and media-controller source are unchanged.

## Changed files

- src/storefront.js: four new unique products, photo/specification fields, detailed copy, shared cards and exact 100 ml pricing.
- src/router.js: search includes descriptions and shows a description when notes are unknown.
- src/routing.css: scoped full-photo framing, original colours and expandable product text.
- src/pages/home.html: new hero video source only; existing heading, navbar, CTA and spacing retained.
- public/products/{oeno-water,candy-boo,classico,nude-vanilla}.jpg: exact supplied images.
- public/videos/ulka-hero-clean.mp4: exact supplied video.
- package-preview.cjs and generated index.html: asset packaging and current shared entry.
- check-build.cjs, check-routes.cjs, check-storefront.cjs, check-hero-video.cjs and fixtures/: regression coverage and asset checksums.

## Validation and limits

Regression checks cover the retained original six records, all ten unique products, correct category filtering, all four supplied image paths and label specifications, new 100 ml cart pricing, existing demo size/cart behavior, search, five routes, navigation/back-forward and media lifecycle. Asset integrity checks compare original bytes, built files and exactly one offline embedding per supplied asset. Existing media tests cover autoplay state, native looping/frame retention, pause/resume, blocked playback, source failure and reduced motion.

Live desktop/tablet/mobile rendering, decoded-video continuity at the loop boundary, bottle cropping and text contrast have not been visually verified. Local video inspection was blocked by the device/browser environment. No seamless-source claim is made. Native looping is retained; if the source has a visual cut, it has not been concealed.

Missing real product information: final prices, gender/collection assignments, inventory, fragrance families, top/heart/base notes, ingredients, longevity and projection. Only prices/categories/collections have temporary demo values; no technical fragrance claims were invented.
