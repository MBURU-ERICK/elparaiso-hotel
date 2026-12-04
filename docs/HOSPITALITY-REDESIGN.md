# Elparaiso Hospitality frontend release review

## Original frontend audit

- The public gallery introduced in `4f73b7f` retrieved Django’s published collection directly. The journal in `362a7b9` added a usable photo viewer with keyboard and touch controls. The original homepage and booking bar in `5ad0a87` and `9f3049e` paired photography with rates, dates and clear booking actions.
- The homepage before `2bddeb9` offered a useful editorial introduction, live rooms, dining, conferences and directions. It also described gardens and private stays under the hotel’s name. The current release keeps the editorial hierarchy and functional date handoff with separate property ownership.
- `2bddeb9` added separate property routes and a centralized API client. It also gated photos behind the booking catalogue, enlarged some editorial sections, and used a rotating hero with slide-dependent actions. Chrome on the live site showed a text-only resort hero, an empty resort gallery, unavailable room inventory and missing conference catalogue controls.
- Retained the routing, prerendering, public gallery authorization, customer session and account components, form validation, idempotency and existing quote/request flows. Rebuilt the hero, destination and accommodation layouts, and gallery presentation. Removed automatic hero rotation and the repeated property choice inside scoped booking widgets. Restored mobile account navigation and sign-out, which an inherited style hid at widths of 900px and below.

## Production image failure

The public Django list returns a paginated object with `count`, `next`, `previous` and `results`. A published result has a numeric `facility`, a `category`, `image_url` and `thumbnail_url`. Production currently identifies Elparaiso Hotel as facility 1 and Caanan Resort as facility 2. Gallery reads accept numeric IDs. The booking catalogue and availability endpoints expect facility codes.

The gallery serializer builds absolute HTTPS URLs to Django’s full and thumbnail views. Those views look up the gallery record, enforce publication and facility/unit access, and serve WebP bytes through the backend. The public list returned eight photographs. All eight thumbnail requests returned 200 WebP. Six full responses completed under the initial ten-second limit, and the remaining two completed with a longer timeout. No database or storage access was required for verification.

The production browser reported `ERR_FAILED` for scoped catalogue reads. The raw response was HTTP 400 with the MagnaHost CGI error body and no CORS headers. The deployed frontend's API host and CSP allowlist matched the production API. The cause is the CGI gateway’s `PCHAR` string ending in `/-`. Interpolating it into the query character class immediately before `?` turns the hyphen into a range operator. Literal hyphens in property codes and ISO dates were rejected before Django. Property pages then skipped their gallery queries when the catalogue had no facility result.

The frontend now percent-encodes literal query hyphens for the production API origin. A read-only production probe returned 200 for the Caanan scoped catalogue (including private-stay details), Elparaiso room availability and Caanan private-stay availability with the encoded URLs. Gallery lookups separately use the verified numeric facility IDs. The proposed backend fix and regression test are in [magnahost-query-hyphen.patch](magnahost-query-hyphen.patch). It can be reviewed and tested in the backend repository without a database migration.

### Catalogue image records that require review

- Two legacy private-stay thumbnail references and two package full-image references returned 404. An Eagle legacy cover referred to a photograph published by Elparaiso Hotel. The public unit serializer prepends stored legacy URL strings to its published unit attachments. Unit cards skip the legacy gallery thumbnail references because they have no unit ownership information and use published full attachments or existing static sources. A unit without a working published photograph displays an unavailable state.
- Conference cards use an image only when it matches the package’s image ID in the property’s public conference gallery. Both Elparaiso package photos referenced by the current catalogue are unavailable. The current public gallery also has no published conference, dedicated bar/lounge, resort restaurant or kids-zone image. Publish or correct the associated records through the existing editorial workflow after confirming the relevant property and permissions. The redesign has no substitute stock.
- Caanan’s existing wordmark treatment is used in the absence of a verified standalone logo asset. The gallery continues to reflect production publication and access immediately, including after records change.

## Design and image architecture

The shared Playfair Display and DM Sans fonts are self-hosted. Hotel pages use warm ivory, charcoal and antique gold. Resort surfaces use cream, forest and sage. The landing pages use a split photographic masthead with persistent calls to action, followed by property cards, alternating editorial sections and a photo journal. The accommodation layouts use verified rates and occupancy from Django. Both directions links use the owner-provided map pins.

`src/config/imageUrl.js` is the central resolver. It retains named static asset paths, uses the configured API origin for relative API references, preserves HTTPS URLs and query strings, and rebases recognized delivery routes on known stale application hosts. `HospitalityImage` handles priority, dimensions, focal position, secondary sources and error feedback. The gallery opens its full-size endpoint in the existing native dialog, with Escape and focus return.

## Review evidence

The before-and-after captures are in `release-screenshots/hospitality-redesign/`. They include the shared and property homepages, room listing and detail, restaurant, conference, both galleries, reservations and the mobile menu. The “after” captures served the local build in Chrome under the production frontend origin and retained real public API and media reads. Website analytics writes were intercepted. The production baseline detail route loaded its shell while the catalogue request failed.

Chrome decoded all 16 published gallery variants with positive intrinsic dimensions. It also opened the full-size lightbox files from both properties. The production availability checks were read-only and used valid future dates. The isolated browser suite intercepts all backend requests for booking, session, invoice and account tests. It exercises the user interface and frontend contract. Production writes and authenticated production sessions remain unverified.

The frontend passed lint, the existing unit suite with added regression cases, the production build, SEO and asset checks. Chrome passed the release suite at 320, 375, 390, 430, 768, 1024, 1280, 1440 and 1920 pixels. The audited pages, mobile menu and gallery dialog produced no axe violations in the configured WCAG checks. The mocked interactions covered property switching, map links, hotel booking retries and idempotency, private-stay unavailability, registration, login, logout, recovery, booking history, invoices and session expiry. The build prerendered 41 route documents and verified 96 asset files. The separate gateway patch passed the six gateway unit cases in a temporary copy of the backend.

## Deployment and rollback

No deployment, production writes, production reservation submissions or emails were performed. The build is available for review and requires approval before release. On approval, build with the production API origin and publish the entire `dist` artifact through the existing Vercel project. Verify the live route and asset checks, then repeat the gallery and availability reads on the approved deployment. Use staging or mocks for write tests.

To roll back, promote the previous approved Vercel deployment or redeploy the complete artifact from the previous approved source revision. Rolling back to `2bddeb9` also restores its known image and catalogue regression. No database rollback is needed. If the separate CGI patch is later deployed, use the backend repository’s MagnaHost rollback procedure for that release.

## Modified files

- `docs/HOSPITALITY-REDESIGN.md`
- `docs/magnahost-query-hyphen.patch`
- `scripts/check-browser-release.mjs`
- `src/components/GalleryLightbox.jsx`
- `src/components/HospitalityImage.jsx`
- `src/config/api.js`
- `src/config/apiOrigin.js`
- `src/config/imageUrl.js`
- `src/hooks/useGallery.js`
- `src/hospitality/Accommodation.jsx`
- `src/hospitality/BookingWidget.jsx`
- `src/hospitality/CinematicHero.jsx`
- `src/hospitality/Frame.jsx`
- `src/hospitality/Gateway.jsx`
- `src/hospitality/Photography.jsx`
- `src/hospitality/PrivateAccommodation.jsx`
- `src/hospitality/PropertyOverview.jsx`
- `src/hospitality/PropertyServices.jsx`
- `src/hospitality/ResortGardenPhoto.jsx`
- `src/hospitality/cinematic.css`
- `src/hospitality/cinematicScenes.js`
- `src/hospitality/hospitality.css`
- `src/hospitality/properties.js`
- `src/hospitality/property-story.css`
- `src/hospitality/useHotelCatalogue.js`
- `src/pages/GuestBooking.jsx`
- `src/pages/StayBooking.jsx`
- `src/styles/hospitality.css`
- `src/utils/unitPhotos.js`
- `tests/release.test.mjs`
