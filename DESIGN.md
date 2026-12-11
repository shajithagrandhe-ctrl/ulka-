---
name: ULKA Atelier
description: A restrained fragrance campaign and colour-driven catalogue.
colors:
  paper: "#f3f0eb"
  ink: "#181818"
  muted: "#625f5a"
  catalogue: "#e8e3db"
  white: "#ffffff"
  campaign: "#d9c5b1"
  copy: "#36332f"
  button-hover: "#3c3935"
  filter: "#e7e1d9"
  grid-line: "#d5cfc6"
  focus: "#756451"
typography:
  display:
    fontFamily: "Cormorant Garamond, Georgia, serif"
    fontSize: "clamp(60px,6.4vw,96px)"
    fontWeight: 400
    lineHeight: 0.94
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "Cormorant Garamond, Georgia, serif"
    fontSize: "clamp(38px,4.3vw,60px)"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "-0.025em"
  body:
    fontFamily: "Manrope, Arial, sans-serif"
    fontSize: "16px"
  product-title:
    fontFamily: "Manrope, Arial, sans-serif"
    fontSize: "16px"
    fontWeight: 500
    lineHeight: 1.45
  label:
    fontFamily: "Manrope, Arial, sans-serif"
    fontSize: "14px"
rounded:
  square: "0"
  dialog: "12px"
  circle: "50%"
spacing:
  frame: "clamp(20px,5vw,80px)"
  featured-gap: "28px"
  grid-gap: "1px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.white}"
    rounded: "{rounded.square}"
    padding: "15px 24px"
    typography: "{typography.label}"
  button-primary-hover:
    backgroundColor: "{colors.button-hover}"
  filter:
    backgroundColor: "{colors.filter}"
    textColor: "{colors.ink}"
    rounded: "{rounded.square}"
    padding: "12px 18px"
  filter-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.white}"
  catalogue-card:
    backgroundColor: "{colors.catalogue}"
    rounded: "{rounded.square}"
    padding: "20px 18px 28px"
---

# Design System: ULKA Atelier

## Overview

ULKA Atelier presents perfume through campaign photography, quiet product grids and a colour-driven editorial showcase. The bottle glass, varied silhouettes and ULKA signature carry the identity; interface chrome stays restrained. The brand line is Beyond Fashion.

This is a client-review storefront demo. New catalogue records, proposed scent notes and prices are concepts; documentation must not imply confirmed inventory, authentication, orders or payment processing. Preserve supplied product identities and photographs.

**Key Characteristics:**

- Warm paper, dark ink and photographic colour.
- Cormorant Garamond display type with Manrope controls.
- Square-cornered media, minimal product cards and detail dialogs.
- ColourWash sweeps as the signature editorial motion.

## Colors

The neutral interface gives staged fragrance photography and its coordinated gradients room to lead.

- **Paper** is the page, footer and dialog surface.
- **Ink** is the primary text, campaign action and selected-filter fill.
- **Muted** supports descriptions and catalogue metadata.
- **Catalogue** is the product field; **grid-line** forms its fine dividers.
- **Campaign** is the warm hero fallback; **copy** is campaign paragraph ink.
- **Filter** is the unselected filter fill. **Focus** outlines keyboard targets.

The eight ColourWash slides each use their own implemented 135-degree tonal gradient and contrasting ink. These are scoped editorial backgrounds, not a global accent system. Exact slide values remain in `src/storefront.js`.

## Typography

**Display:** Cormorant Garamond, Georgia, serif. **Body and controls:** Manrope, Arial, sans-serif.

The hero uses the frontmatter display role; section headings use headline. The collection title is `clamp(42px,5vw,72px)` with line-height 1. Product names use the product-title role, prices and controls use 14px, and paragraphs use 16px. Campaign copy has line-height 1.65. Prices use tabular numerals.

At 1150px and below, the hero heading becomes `clamp(58px,7.2vw,84px)`; at 820px it becomes 64px and at 500px it becomes 56px. Product names become 15px at 820px, then 14px in the mobile catalogue; mobile catalogue prices are 13px. Avoid introducing extra typographic families or decorative tracking into product metadata.

## Layout

Use the shared frame spacing for page edges. Desktop Home order is: static generated three-bottle campaign; three featured products (IDs 7, 8 and 9: Oeno Water, Candy Boo and Classico); supplied Women/Men image links; eight staged ingredient photographs in ColourWash; footer. Home does not show the full catalogue.

The hero is `clamp(600px,83svh,900px)` tall. Its copy occupies 40% of the image width, up to 560px, over the photograph's reserved left field. At 820px and below, the image and copy stack after a 150px navigation area. The photograph uses a 4:3 box on that layout.

Featured products use three columns and a 28px gap, reduced to 16px at 820px. At 500px they become one column with a 32px gap and square image boxes. The two category links sit side by side, cropping the supplied woman's half on the left and man's half on the right; they stack at 500px.

The collection holds 30 unique ULKA products. Its Amouage-style minimal grid uses four columns above 1150px, three at 1150px and below, and two at 820px and below. A 1px background gap divides cells. Desktop cell padding is 20px 18px 28px, reduced to 14px 12px 24px at 820px. Product media are generally 4:5; mobile catalogue media become 3:4 at 500px. Square media refers to corner geometry, not a universal aspect ratio.

ColourWash is 90svh tall, with a 720px minimum and 1000px maximum; its minimum becomes 650px at 820px. At 500px it is 92svh with a 680px minimum and no maximum. Its inner photograph remains 4:5.

## Elevation & Depth

Catalogue cards are flat: fields, photographic light and thin dividers convey depth. The supplied ColourWash photograph wrapper retains a `0 50px 90px -40px rgba(0,0,0,0.55)` shadow. Native dialogs use `0 20px 80px #0004` and a `#13121075` backdrop with 6px blur. Do not transfer dialog or showcase shadows onto collection cells.

## Shapes

Campaign actions, filter buttons and catalogue media have square corners. Favorite controls and carousel arrows are circular. Native dialogs retain 12px corners. The supplied ColourWash wrapper has 14px corners while its image is explicitly reset to zero radius; preserve that scoped implementation rather than treating all surfaces alike.

## Components

### Campaign action and text links

The campaign action uses ink on white text, at least 48px high. Hover uses button-hover; pressing scales it to .98. Text links use 14px text with underlines offset 5px. Global keyboard focus uses a 2px focus outline offset 5px.

### Product cards and detail dialog

Cards expose image, name, price and favorite only. The image and name open the native product dialog; size selection and Add to bag live there. Images scale to 1.035 on hover over .7s. A circular favorite sits 12px from the top and right, reducing to 6px on mobile. Its pressed state uses the inherited muted red treatment. Do not restore inline size selectors or purchase controls to the grid.

### Filters and fields

Collection filters are rectangular, wrap naturally, and use `aria-pressed` for selection. Their minimum height is 44px. At 500px padding becomes 10px 14px. Dialog size selection uses a native select, preserving keyboard operation and visible focus.

### Navigation

Retain the existing symbol navigation and utility behavior. Desktop navigation is 112px high; at 820px it becomes a 150px two-row arrangement with symbol labels hidden. The logo uses Cormorant Garamond at 35px desktop and 31px in the compact layout. Do not change the loading intro, route-splash behavior or their media; these must remain byte-identical.

### ColourWash

Eight slides represent Saffron Dune, Citrus Muse, Rose Eclipse, Azure Coast, Pearl Iris, Obsidian, Honey Ember and Jardin Vert. Each pairs a staged ingredient photograph, tonal gradient, oversized word, title and scent-note caption. Discover fragrance opens the corresponding product dialog.

Autoplay waits five seconds; transitions take 1.1 seconds with `cubic-bezier(0.76,0,0.24,1)`. Previous/next, pause/play, arrow keys while focused and horizontal swipes provide control. Focus inside the carousel pauses autoplay; offscreen and hidden-page states pause the countdown. Reduced motion disables automatic progression and movement; manual navigation remains available. Catalogue entrance and hover motion are also disabled under reduced motion.

## Do's and Don'ts

- **Do** preserve the approved Home sequence and the 30-product catalogue.
- **Do** keep supplied products distinct from generated concept products in detail copy.
- **Do** coordinate each of the eight staged photographs with its own tonal gradient.
- **Do** retain visible focus, native dialog behavior and carousel controls.
- **Don't** replace the static campaign with an autoplaying hero or substitute bottle identities.
- **Don't** expose size or Add to bag controls in collection cells.
- **Don't** add card shadows or rounded catalogue media.
- **Don't** edit the immutable intro or route splash while extending this system.
