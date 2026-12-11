# ULKA product imagery and previews

Added four generated bottle concepts inspired by the supplied catalogue's sculptural bottles and studio presentation: Rose Atelier, Emerald Dusk, Blue Nocturne and Amber Form. Each has its own 1122 × 1402 PNG, description, proposed demo notes, 100 ml demo size and a demo price between ₹1,699 and ₹1,999. These are additional records, IDs 11–14, shown on Home and in the appropriate catalogue/category/search results. They are ULKA design concepts, not Amouage products.

Candy Boo now displays a generated lavender bottle image instead of the packaging photo, as specifically annotated. The original packaging JPEG remains intact. Oeno Water, Classico and Nude Vanilla retain their supplied images; all original photo bytes and the first ten product records are retained. The generated presentation is identified as a concept in product details. Final bottle designs and scent information require confirmation.

Product photographs and names are keyboard-accessible buttons that open a native modal with an entrance animation, larger image, description, size and Add to bag control. Size selection and cart feedback stay synchronized between the card and modal. Navigation closes the modal. Native dialog behavior handles Escape and focus containment; clicking the close control or outside the dialog also closes it. Motion is disabled for reduced-motion preferences.

Add to bag controls now have filled charcoal button styling and 44 px minimum height. The marked video control has been removed from the hero. A plain pause/play/retry item in the navigation menu retains access to motion controls and existing playback recovery. The menu item is only shown on Home.

The existing route splash now shows ULKA and BEYOND FASHION. It keeps its timing, cleanup and reduced-motion behavior and does not block clicks or scrolling.

Validation: portable production build, existing route/catalogue/media/intro checks, original-asset integrity, and new checks exercising all 14 product modals, cart feedback, size synchronization, generated image resolution and route cleanup. The generated images were visually reviewed individually. Browser layout/playback inspection remains unverified: Chrome failed to launch, Edge navigation to loopback timed out, and the in-app browser disallowed local-file navigation.

Earlier publication attempts were blocked because the hosting Git address could not be resolved. Those attempts left the hosted URL on the previous version. No GitHub push was attempted.

## 11 December follow-up

Rechecked the annotated requests against the implementation. Product details now opens the same animated modal as the product image and name, instead of expanding an inline accordion. Tapping non-interactive product-card content opens the modal too; size, favorite and Add to bag controls retain their own actions. Volume and concentration stay visible on the card and in the modal. The ULKA / BEYOND FASHION text now sits inside the splash's clipped panel, so it disappears with the splash instead of remaining over the next page during its exit. Existing product images and records are unchanged by this follow-up.

Regression checks now cover all popup entry points, favorite isolation, and placement of the brand text within the splash panel. The initial follow-up publishing attempt failed because the hosting Git hostname could not be resolved, leaving version 4 live at that point.

## Updated annotations

Removed the marked design-preview announcement bar from Home. The hero's standalone play/pause button remains removed; the accessible motion option remains in the navigation menu. Candy Boo uses its generated bottle image; supplied Oeno Water, Classico and Nude Vanilla images are retained. The four additional generated bottle concepts, proper Add to bag buttons, animated product previews and branded splash remain in the build. Hero lettering and supporting copy use light text so they are readable against the dark supplied video. Hosting source access succeeded after network access became available; publication follows production checks.
