# Hospitality art direction and concierge release

Baseline source revision is `318293f`. The React router, Django client, protected image endpoints, reservation submission contract and private account routes remain in use.

## Design benchmarks

- Aman keeps reservation access close to destination discovery. The Elparaiso masthead links directly to each of the two properties as well as the reservation entry point. [Aman](https://www.aman.com/)
- Four Seasons distinguishes rate search from trip management. This release gives reservation requests an itinerary and quote alongside the form, with guest account access in the receipt. [Four Seasons](https://www.fourseasons.com/)
- One&Only tells the accommodation story through its setting. Elparaiso’s room catalogue and Caanan’s private-stay collection use their own editorial photography and copy. [One&Only](https://www.oneandonlyresorts.com/)
- Six Senses puts destination and dates at the front of availability. Properties and rooms selected while browsing carry through to the relevant existing reservation flow. [Six Senses](https://www.sixsenses.com/en/)
- Belmond uses pictures and captions to establish a sense of place. The portfolio leads with specific rooms, the gazebo and dining interiors. [Belmond](https://www.belmond.com/en)
- Rosewood gives different experiences their own editorial rhythm. Here, garden, dining and conference sections use different compositions and direct calls to action. [Rosewood](https://www.rosewoodhotels.com/en/default)

## Photographic inventory

| Source | Ownership and subject | Full and thumbnail pixels | Art direction |
| --- | --- | --- | --- |
| `hotel-room.jpg` and six derived WebP files | Hotel guest bed | Original 2048 × 1365. Landscape 640–1800w and portrait 480–800w | Warm canopy and bedding. Use the originals’ larger landscape editions for the shared hero and the existing optical portrait crop for narrow screens. |
| `restaurant-dining.jpg` and five derived WebP files | Hotel dining table | Original 1280 × 853. Landscape 640–1200w and portrait 480–800w | Warm artificial lighting, foreground place settings. Suitable for food-led editorial and restaurant hero. |
| Gallery 10 | Hotel guest room | 1920 × 1440, 640 × 480 | Low interior light and strong canopy lines. Center the bed in the hotel landing hero and discovery card. |
| Gallery 2 | Hotel restaurant and lounge | 1920 × 1440, 640 × 480 | Mixed interior lighting and a busy frame. Give it room in the restaurant atmosphere feature and keep the table photo as the primary dining lead. |
| Gallery 8 | Caanan garden gazebo | 1920 × 1440, 640 × 480 | Bright daylight, lawn, walkway and roof. Keep the stepping stones and garden in the center-right of wide or portrait crops. Best resort exterior image currently published. |
| Gallery 3 | Caanan private-stay kitchen | 1920 × 1440, 640 × 480 | Mixed interior lighting, busy composition. Use for the property introduction and portfolio, at an editorial card scale. |
| Gallery 16 | Caanan Dove private stay | 1440 × 1920, 480 × 640 | Blue seating provides a focal point in vertical composition. Favor lower-center framing for previews. |
| Gallery 17 | Caanan Eagle private stay | 1920 × 1080, 640 × 360 | Wide room overview. Keep the bed in the discovery and accommodation crops. |
| Gallery 18 | Caanan Eagle private stay | 1080 × 1920, 360 × 640 | Narrow interior view. Use in portrait portfolio tiles and in the detail gallery. |
| Gallery 19 | Caanan Eagle private stay | 1920 × 1080, 640 × 360 | Alternate interior angle. Use for the resort’s final invitation and full gallery. |
| Room-type endpoints 1, 2, 3, 4 | Hotel Deluxe Standard, Standard, Executive and Ensuite | 1280 × 853, 1920 × 1920, 1920 × 1280, 1280 × 853 | Catalogue-owned room photos. Varying exposure and staging. Keep them attached to their room types and use the photo viewer for uncropped inspection. |
| Hotel logo originals and derivative, Caanan social PNG | Brand files | Logo original and 320w WebP, Caanan sharing graphic | Use for brand identity or social metadata. The resort social graphic is a wordmark. |

The Git asset history had the same underlying hotel-room and dining photographs plus logo and social files. The editorial files and originals were preserved. This phase uses crop, focal position and late image selection rather than digitally altering room contents or colors. Remote images use the public Django variants, with their actual unequal landscape and portrait widths. Small catalogue and portfolio cards request thumbnails where the backend provides them. The full resolution viewer uses the full endpoint, with no direct media-storage URLs or published copies of the gallery.

### Photography to commission

1. **Hotel arrival and rooms**. A horizontal exterior with room for a headline, plus each category in daylight with one window-to-room composition, one bed-facing composition and one truthful close-up. Match colors and straighten verticals. The current room sources vary widely in angle, lighting and staging.
2. **Conference facilities at both properties**. Photograph each actual venue empty and in its approved meeting configuration, with one wide room view and one setup detail. Verify the room and package names on upload. Legacy Elparaiso package references previously returned 404.
3. **Hotel dining, bar and lounge**. Photograph the restaurant in natural light and in evening service, a plate from the current menu, and dedicated bar and lounge wide views. The combined restaurant photograph is the only published interior for those services.
4. **Caanan family, restaurant and private stays**. Photograph the kids zone and resort restaurant specifically. Use approved consent for any identifiable guests. Add an alternate garden angle and the entrance. Publish a verified Flamingo image set and obtain additional even-light landscape photographs for Dove and Eagle.
5. Deliver native files and a crop sheet with horizontal, portrait and social-safe framing. Publish with the correct property, room and facility associations through the existing editorial workflow.

## Implementation and safety

The redesigned home uses a linked photographic pairing, then a destination discovery section, room choices, separate dining and meeting features, and property-specific gallery and directions links. Accommodation cards share the same rate and amenity treatment and expose owned photos in the existing accessible lightbox. Detail pages use the same card system with a larger photo sequence and links to other inventory at the selected property.

The stay wizard uses a compact photo introduction, a property-specific progress and form area, and an itinerary/quote panel at a 60/40 desktop split. On mobile, the itinerary collapses above the active step. Room availability, idempotent retries, CSRF, authentication and actual backend response handling are implemented by the existing clients. The receipt uses “request received” and the real returned reference. It provides property directions and an account link. Personal form data stays out of analytics.

## Live image delivery, SEO and performance

The public gallery returned a paginated `results` array with a numeric `facility`, a `category`, `image_url` and `thumbnail_url`. Chrome read the production API under the production frontend origin while running the local build. All eight published photos decoded at both sizes, and the Hotel and Caanan full-size gallery views displayed the original WebP responses. The four room-type images also decoded. Encoded-date availability reads returned HTTP 200 for each property. The earlier API URL and query compatibility work remains in place.

The production build checks 23 canonical pages, 41 prerendered route documents and 92 build assets, including lazy chunks. The sitemap, existing property and venue structured data, canonical redirects and booking/account noindex behavior remain covered. The new property and service descriptions use supported offerings and the hotel restaurant shares its existing dining image. Caanan retains its branded social preview.

One unthrottled Chromium lab pass used local frontend bytes, production public image reads and intercepted analytics writes. Measurements are single navigations within that context, and they should not be read as field percentiles.

| Page | LCP | CLS |
| --- | ---: | ---: |
| Shared homepage, desktop | 3.14 s | 0.001 |
| Hotel homepage, desktop | 0.43 s | 0.001 |
| Caanan homepage, desktop | 1.46 s | 0.001 |
| Hotel reservation, desktop | 0.83 s | 0.000 |
| Caanan reservation, desktop | 1.79 s | 0.000 |
| Shared homepage, mobile | 0.23 s | 0.026 |
| Caanan reservation, mobile | 1.40 s | <0.001 |

The largest layout shift observed among the sampled pages was 0.026. Early runs showed larger shifts as the footer entered view before route chunks loaded. Reserving route space and matching the restaurant’s deferred image frame removed those jumps. The summary toggle registered 16 ms in the sampled mobile interaction. That is an interaction sample. Field INP and field percentiles still need traffic data. The shared desktop hero exceeded the 2.5 s LCP target in this pass while fetching the published resort image. Earlier lab runs showed substantial variation on that public image path.

The screenshot package includes baseline captures, real public media captures of the redesign and separate reservation-stage captures with synthetic guest data and mocked writes. Both the product and archived live captures were reviewed at desktop and mobile sizes.

## Functional acceptance

The baseline and final project command sets passed lint, unit tests, build, SEO and asset verification. The final Chrome release suite passed at 320, 375, 390, 430, 768, 1024, 1280, 1440 and 1920 pixels. The selected page, menu and dialog audits returned zero axe violations across 26 checks. Conference contrast findings from the baseline were fixed.

The booking run covered property switching, both map links, room detail handoff, invalid dates, the selected room quote, private-stay unavailability, guest details, review, secure submit, identical-request idempotency and a returned reference. It checked registration, login, recovery, sign-out, linked bookings, invoices and expired sessions. Write responses were controlled fixtures, including deliberate connection failures. Real production reservation submission and authenticated production accounts remain untested.

## Deployment and rollback

The release awaits approval. Build with the existing production API origin, publish the complete Vercel artifact and run the live SEO and public media smoke checks. Run booking and account write tests against mocks or staging. Roll back by promoting the previous approved Vercel deployment or rebuilding its complete artifact from the approved revision. This phase requires no database migration, protected storage change or backend rollout.

## Changed source files

- `docs/HOSPITALITY-ART-DIRECTION.md`
- `scripts/check-browser-release.mjs`
- `scripts/release-preview-file.mjs`
- `scripts/serve-release.mjs`
- `src/App.jsx`
- `src/components/HospitalityImage.jsx`
- `src/hospitality/Accommodation.jsx`
- `src/hospitality/AccommodationCard.jsx`
- `src/hospitality/CinematicHero.jsx`
- `src/hospitality/Frame.jsx`
- `src/hospitality/Gateway.jsx`
- `src/hospitality/Photography.jsx`
- `src/hospitality/PrivateAccommodation.jsx`
- `src/hospitality/PropertyOverview.jsx`
- `src/hospitality/PropertyServices.jsx`
- `src/hospitality/ReservationPresentation.jsx`
- `src/hospitality/accommodation-card.css`
- `src/hospitality/accommodationPhotos.js`
- `src/hospitality/cinematic.css`
- `src/hospitality/cinematicScenes.js`
- `src/hospitality/hospitality.css`
- `src/hospitality/properties.js`
- `src/pages/StayBooking.jsx`
- `src/styles/reservation.css`
- `tests/gallery.test.mjs`
- `tests/hospitality.test.mjs`
