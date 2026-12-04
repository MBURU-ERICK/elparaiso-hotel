# Elparaiso Hospitality design system

## Direction

The gateway opens on an approved Elparaiso guest-room photograph with a compact introduction and two actions. The horizontal edge carries through to the destination chapters, travel-date widget, dining feature and reservation invitation. Elparaiso pairs warm ivory with forest green. Caanan uses olive and an architectural wordmark until its approved logo and photography are available. A separately branded Caanan sharing image uses typography.

White Desert informed the sequence from place to accommodation to enquiry. Aman informed the restrained typography and reservation access. Six Senses informed the destination-first booking controls. One&Only informed the separation of stay, dining and editorial chapters. Four Seasons informed the distinct account and reservation access. Reference review used the publicly accessible page and navigation content. [White Desert](https://white-desert.com/) · [Aman](https://www.aman.com/) · [Six Senses](https://www.sixsenses.com/) · [One&Only](https://www.oneandonlyresorts.com/) · [Four Seasons](https://www.fourseasons.com/)

## System

| Element | Implementation |
| --- | --- |
| Colors | `--hr-ivory`, `--hr-sand`, `--hr-forest`, `--hr-deep`, `--hr-gold`, `--hr-ink`, `--hr-muted`, `--hr-line` and `--hr-white` in `src/hospitality/hospitality.css`. |
| Type | Local subset WOFF2 faces under `public/fonts/`, with serif display and contemporary sans-serif text. Headings use fluid sizes and compact line height. |
| Layout | `--hr-edge`, `--hr-space`, `--hr-content-width`, square corners and restrained borders. Public breakpoints in the same stylesheet include compact navigation at 1210px and mobile editorial stacking at 760px. |
| Motion | `--hr-fast`, `--hr-entrance`, `--hr-ease-out`. Hero entrances, a gallery reveal and small hover translations. Reduced motion suppresses those transitions. |
| Controls | The `Action` component provides shared light, solid and outlined treatments. Navigation uses Lucide icons, named native modal controls, and a 44px target token. |
| Layering | `--hr-layer-header` controls the sticky header. Dialogs use the browser top layer. The reservation form uses square surfaces and locally scoped progress styling. |
| Photography | `EditorialImage` sets dimensions, responsive source candidates and eager hero priority. Approved gallery images resolve at the API origin and retain publication and facility checks. |

Use `Frame.jsx` for page framing and `properties.js` for property identity, supported services and navigation. The two property landing pages compose shared primitives and independent chapter lists. Live catalogues, rates, menus, packages and gallery entries come from the API. The legacy URLs are retained.

Photography gaps and the ownership review process are recorded in [Cinematic photography](CINEMATIC_PHOTOGRAPHY.md).

## RC3 refinement

At 520px and below, reservation progress wraps into three compact columns so visitors can see the full sequence without horizontal scrolling. Progress controls retain visible focus, and the active panel heading scrolls clear of the sticky header. The adjustment uses the existing property palette, editorial heading system and reservation layout.

## Property stories

Elparaiso uses warm charcoal, champagne and ivory with edge-to-edge interiors, reversed dining composition and a deep-green lounge section. Caanan uses forest, sand and warm ivory with a garden interlude, offset family imagery and a legible text treatment when approved media is unavailable. Both use the existing self-hosted display serif and supporting sans-serif.

The editorial sections use `PropertyOverview.jsx` and `property-story.css`. The route and catalogue adapters still own property selection, inventory and booking links. Gallery previews use the existing property-scoped API and shared lightbox. Images are lazy below the fold, and the hero keeps its responsive opening image, manual controls and reduced-motion behavior.

The owner-supplied pins and resolved coordinates live in `src/config/propertyLocations.js`. Use `Directions.jsx` for secure external direction links and `properties.js` for property routing, branding and contact details. The homepage location panels show the verified coordinates and open Google Maps in a new tab.
