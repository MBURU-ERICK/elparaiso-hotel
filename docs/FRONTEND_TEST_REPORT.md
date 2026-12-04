# Frontend release test report

Run locally using Node 24.22.3. All request fixtures used synthetic data.

| Check | Result |
| --- | --- |
| Lint and whitespace | `npm run lint` and `git diff --check` passed. |
| JavaScript tests | 84 passed across the gallery, customer, reservation, date, SEO, hosting, property and optimization suites. The combined command reports five file-level results in addition to the 54 gallery-file tests. Each of those five files was run directly to obtain exact individual counts. |
| Transfer checks | Two Python unittest cases passed. |
| Production build | Vite built successfully. 41 route documents and a separate 404 were rendered. The asset checker verified 43 HTML documents and 93 assets. |
| Offline SEO | 23 canonical pages, three legacy aliases, indexable sitemap, metadata, image alt, structured data, link targets and private noindex checks passed. |
| Staging | Build succeeded. Verified compiled staging API origin, noindex head, closed robots file and absence of sitemap. |
| Taste skill | Direct gateway copy lint found zero failures and warnings. The automated finish gate returned `GATE: ERROR` after a child-process EPERM and unavailable browser reports. |
| Browser, screenshots and accessibility | Chromium failed during launch with `Operation not permitted`. Playwright is absent locally. The fixture browser runner is syntax-checked and awaits a browser-enabled run. No screenshots or WCAG conformance result were produced. |
| Live endpoints | Read-only live SEO checks returned 33 fetch failures in the workspace. Production and staging API health URLs were also unreachable here. No conclusion about public uptime or provider integration follows from these results. |
| Audit and type check | npm advisory lookup failed because the registry could not resolve. The JS repository has no typecheck script or configured static type-check command. |

The production entry and its static dependencies total 336,608 bytes of JavaScript and 185,037 bytes of CSS before transfer compression. Individual-file gzip totals are 109,019 and 35,567 bytes respectively. The hotel hero derivatives are approximately 20 KiB, 48 KiB and 84 KiB for the 640, 1200 and 1800 widths. These are artifact measurements. LCP, INP, CLS and Lighthouse scores remain unmeasured.

## Browser reproduction

In a browser-enabled isolated checkout, use the production build and run the synthetic browser suite. This script limits the preview URL to loopback and intercepts application API traffic.

```sh
npm install --no-save --package-lock=false playwright@1.65.0
npx playwright install chromium
npm run preview -- --host localhost --port 4173
# In a second shell from the same directory.
node scripts/check-browser-release.mjs
```

The script checks public route rendering and overflow at 320, 375, 390, 430, 768, 1024, 1280, 1440 and 1920px, property catalogue separation, site menu and lightbox Escape/focus behavior, resort reservation scoping and the 404 document. It saves desktop and mobile captures to `release-screenshots/`. Review captures manually and verify real deep-link behavior, session and CSRF handling, keyboard traversal and assistive technology separately on a protected staging host.

## Final release candidate RC2

The final archive is `elparaiso-frontend-rc2.tar.gz` and includes the production `dist/` output plus the optional LiteSpeed configuration. Its SHA-256 sidecar verified.

| Check | RC2 result |
| --- | --- |
| Frontend tests and lint | 85 JavaScript tests, two Python tests, and ESLint passed. The six JavaScript test files contain 55 gallery-led tests and 30 other tests. |
| Build and document validation | 41 prerendered routes, 43 HTML documents including the application and 404 shells, 23 canonical SEO pages, and 90 verified build assets. The gateway copy check reported zero warnings or failures. |
| Byte measurements | Entry JavaScript including static imports is 336,396 bytes raw and 107,334 bytes gzip. Entry CSS is 186,202 bytes raw and 35,828 bytes gzip. |
| Actual Django route checks | Local Django resolved 16 frontend-facing or payment-related paths. The real CSRF bootstrap returned a token and cookie. Anonymous account identity, reservations, invoice download and staff payment reconciliation returned 401 or 403 as configured. These checks used Django's in-process test client and performed no writes. |
| Live API and browser | Both public production hostnames failed local DNS resolution. The sandbox rejected a loopback Vite listener and Chromium startup. The browser runner could not import Playwright. Desktop, tablet and mobile captures, runtime Core Web Vitals, interactive accessibility and live authenticated acceptance remain pending. |

### Contract checks and remaining coverage

| Workflow | Frontend and backend contract |
| --- | --- |
| Hotel | `GET /api/rooms/availability/` uses date bounds and the hotel facility code. The public reservation POST uses the facility's current room selection and a stable submission key for an identical retry. |
| Private stays | `GET /api/shortstays/availability/` takes the resort code, selected unit and dates. The booking wizard checks before collecting guest details and rechecks before a first submission. An identical retry after an uncertain response preserves the original submission key for backend replay. |
| Conferences and events | Live facility options and packages feed `POST /api/customers/guest-reservations/`. The API returns its own reference and quote. |
| Contacts and services | Property contact forms submit to `/api/properties/<code>/enquiries/general/`. Published menus, hours and services come from `/api/properties/<code>/services/`. |
| Accounts and invoices | Existing Django registration, login, profile, reservation history, requests, and verified-customer invoice routes remain authoritative. The dashboard now pages through linked reservations and displays backend property names and statuses. |
| Payments and receipts | The exposed payment endpoints are the provider callback and staff reconciliation. The service layer includes sandbox STK logic. The inspected URL configuration does not expose customer payment initiation, status polling, or receipt download. Preserve the existing staff flow and confirm any future customer payment contract before exposing it. The downloadable invoice is the existing backend HTML document. |
| Notifications | Django queues acknowledgements as part of the reservation and property enquiry transactions. Delivery depends on the production dispatcher and SMTP. Live delivery was not exercised. |

RC2 visual refinement focuses on the reservation steps, guest dashboard, property contact forms and invoice presentation. Caanan uses its own garden-toned surfaces and its invoice page displays the issuer returned by the API. Approved Caanan branding and imagery remain an asset gap. The installed Taste Skill uses qualitative design controls. The requested numeric values informed the relative emphasis on editorial variety, restrained motion and low visual density.

Automation includes a synthetic private-stay availability rejection and captures at 390px, 768px and 1440px when run in a browser-enabled environment. Browser review and staging acceptance with approved test identities remain prerequisites for promotion.

## RC3 acceptance

RC2 archive SHA-256 was rechecked successfully: `880f09f836375a715856d779209b0a195deea6dec776942fbf9b14e304e27680`. The repository HEAD at intake was `90225b678ae8383e47d16526c33970bc302f0450`. The frontend already contained working-tree changes, so this records its base revision. The archive checksum identifies the exact RC2 binary artifact.

### Results and scope

- RC3 adds a retry regression for identical and changed reservation payloads. It also revalidates the customer session after a protected account read returns 401 or 403. The identity endpoint controls whether the interface redirects to sign-in.
- Node 24.22.3 ran the build and tests. The shell default was Node 20.19.2 with npm 9.2.0. Chrome 158.0.8127.107 was installed and the executable's shared libraries resolved. Playwright and axe-core were absent.
- Both public hosts failed DNS resolution locally. TLS certificates, live responses, CORS, cookies and production session behavior remain unverified. A read-only escalated diagnostic was automatically rejected by the managed sandbox approval policy.
- Loopback preview failed with EPERM and Chrome failed at a Crashpad socket operation while using its normal security settings. The Taste Skill gateway copy check ran separately. Browser screenshots, second-pass visual inspection, axe findings, screen-reader behavior, browser compatibility and runtime performance remain unverified. The asset-weight figures in the release manifest measure bundle bytes only.
- Actual local Django resolved the same 16 routes. Its test client verified CSRF bootstrap and four anonymous restrictions covering account identity, reservations, invoices and staff reconciliation. No live records or payment requests were created. The exposed payment contract remains provider callback and staff reconciliation.
- Static production verification covers 23 canonical pages, 41 prerendered routes, 90 build assets and 43 HTML documents. Automated checks report 86 JavaScript tests and two Python tests.

### Browser and accessibility commands

Run on a browser-enabled workstation or approved runner with working loopback and package registry access. The fixture suite intercepts API calls, supplies synthetic account and invoice data, and captures public and authenticated states at the six requested sizes. Keep Chromium's sandbox enabled.

```sh
npm install --no-save --package-lock=false playwright@1.65.0 axe-core
npx playwright install chromium firefox webkit
node scripts/serve-release.mjs
# In a separate terminal
node scripts/check-browser-release.mjs
FRONTEND_BROWSER=firefox node scripts/check-browser-release.mjs
FRONTEND_BROWSER=webkit node scripts/check-browser-release.mjs
```

Inspect the generated PNGs and axe JSON under `release-screenshots/`, then run manual keyboard and screen-reader walkthroughs. For Lighthouse, use Chrome DevTools on the local preview for both property pages and on the protected staging deployment for transport and real-data performance. Record weights, viewport, throttling and lab metrics. Report real-user INP only when field data is available.

RC3 packages 2,929,496 bytes of static build files in a 1,603,264-byte archive. Entry assets total 143,290 gzip bytes (about 140 KiB). The verified archive SHA-256 is `6329e560dd864e4ce6e8bab6a64d8b8a2e45dce073aef6824c7ac1d06866d3d1`.

## Final acceptance follow-up

The application on port 4173 returned HTTP 200 but served a different gateway document than the checksum-verified RC3 archive. It also returned 200 for an unknown route. The verified archive ran on port 4174 in an isolated directory. The corrected build ran on port 4175 with the LiteSpeed Content Security Policy applied by the local harness. The RC3 archive checksum still matches its sidecar.

Chromium captured 122 full-page public and sign-in views per pass across 320 × 720, 390 × 844, 768 × 1024, 1024 × 768, 1440 × 900 and 1920 × 1080. The corrected pass found zero horizontal overflows. The five-pixel Caanan header overflow, low contrast on the Caanan header and the gateway conference heading, and the nested invoice route collision were reproduced in Chromium. Static HTML generation now resolves lazy routes before emitting HTML that works with the existing CSP. The gateway property link uses the visible resort name for its accessible label.

### Lighthouse mobile lab

Lighthouse 13.7 used its default mobile profile and simulated throttling on loopback. The corrected scores below were captured after the header, contrast and prerender fixes and before the subsequent route and accessible-name corrections.

| Page | RC3 performance / accessibility / SEO | RC3 LCP / CLS | Corrected performance / accessibility / SEO | Corrected LCP / CLS |
| --- | --- | --- | --- | --- |
| Gateway | 57 / 96 / 100 | 5.13 s / 0.653 | 97 / 100 / 100 | 1.82 s / 0.022 |
| Elparaiso Hotel | 98 / 100 / 100 | 2.18 s / 0.001 | 95 / 100 / 100 | 2.12 s / 0.000 |
| Caanan Resort | 60 / 96 / 100 | 4.76 s / 0.563 | 94 / 100 / 100 | 1.81 s / 0.011 |

These measurements describe local lab runs. Production transport and field INP remain unmeasured.

### Live API and payment acceptance

On 2026-12-04 EAT the production frontend returned 200. The API origin, CSRF bootstrap, account identity, hotel booking options, Caanan gallery, hotel availability and login CORS preflight all returned HTTP/2 502 from Cloudflare. No application CORS or cookie behavior could be inferred from those responses. Use the commands below after the API owner restores service.

```sh
api=https://api.elparaisohotelltd.com
origin=https://www.elparaisohotelltd.com
check_in=2027-04-20
check_out=2027-04-22
for facility in elparaiso-hotel caanan-resort; do
  curl -sS -i -H "Origin: $origin" "$api/api/customers/booking-options/?facility=$facility"
  curl -sS -i -H "Origin: $origin" "$api/api/gallery/images/?facility=$facility"
done
curl -sS -i -H "Origin: $origin" "$api/api/rooms/availability/?facility=elparaiso-hotel&check_in=$check_in&check_out=$check_out"
read -r -p 'Approved Caanan unit ID: ' unit_id
curl -sS -i -H "Origin: $origin" "$api/api/shortstays/availability/?facility=caanan-resort&unit_id=$unit_id&check_in=$check_in&check_out=$check_out"
curl -sS -i -H "Origin: $origin" "$api/api/customers/auth/csrf/"
curl -sS -i -H "Origin: $origin" "$api/api/customers/auth/me/"
curl -sS -i -X OPTIONS -H "Origin: $origin" \
  -H 'Access-Control-Request-Method: POST' \
  -H 'Access-Control-Request-Headers: content-type,x-csrftoken' \
  "$api/api/customers/auth/login/"
```

Expect scoped catalogue, gallery and availability JSON with HTTP 200. Confirm each returned record against the selected facility. Fetch a returned gallery image URL with curl and expect HTTP 200 and an image MIME type. Expect CSRF JSON and the CSRF cookie, 401 or 403 for anonymous identity, and a successful preflight that permits the exact frontend origin, credentials, POST and both requested headers. Keep token and cookie values out of shared logs. Repeat the preflight with `https://example.invalid` and expect no matching allow-origin header.

On an approved environment with isolated fixtures, sign in through the browser, refresh the session, inspect both properties' reservation histories and invoice issuers, then log out and refresh a deep link. Expect a return to sign-in. Test a second approved account against another account's invoice and expect access to be denied. Complete a keyboard-only and screen-reader walkthrough covering visible focus, dialogs, field errors, announcements and the account and invoice landmarks. Use isolated submission records only where notification delivery and real payments are disabled.

M-Pesa provider callbacks and staff reconciliation constitute the supported payment workflow. Guest initiation, guest status polling and payment-receipt download have no exposed contract. The guest invoice HTML download remains available on its separate invoice endpoint. No production reservation, notification or payment was initiated during acceptance.

The final Chromium fixture suite exited successfully. It saved 57 full-page captures and reported zero axe violations across 20 states, including menus, lightbox, account and invoice views. It exercised keyboard opening and Escape focus restoration, browser date constraints, negative availability, reservation retry keys, invoice access and expired-session return, and the local HTTP 404. Records and writes in this suite were intercepted fixtures. Manual screen-reader operation and live authenticated checks remain open. The second visual review used the corrected public captures and the final account and invoice captures.

Additional corrections matched visible labels to accessible names, improved contrast in the reservation quote and customer navigation, and made the invoice table horizontally scrollable by keyboard. The complete regression run passed 86 JavaScript tests, two transfer tests, lint, offline SEO, and a production build with 41 prerendered routes and 90 verified assets. The entry and its static dependencies total about 139 KiB when compressed individually with gzip level 9.

Later, the Caanan booking-options URL and the sampled gallery thumbnail returned HTML 404s. The current production frontend also returned HTML 404 for the Caanan private-stays deep link and for the deliberately unknown route. Candidate hosting acceptance requires the actual MagnaHost LiteSpeed vhost. The checksum-verified RC3 archive contains its expected LiteSpeed configuration and no environment files, keys, source directories, source maps or test fixtures in its archive entries.

Taste Skill finish gate returned `GATE: ERROR`. Its runner invoked Node 20, which lacks the WebSocket support its two browser checks require, and the copy check did not find rendered content. Independent Chromium screenshots, axe and Lighthouse provide the browser evidence in this report.

### Final corrected build Lighthouse results

| Page | Performance | Accessibility | SEO | LCP | CLS |
| --- | ---: | ---: | ---: | ---: | ---: |
| Gateway | 98 | 100 | 100 | 1.80 s | 0.021 |
| Elparaiso Hotel | 97 | 100 | 100 | 2.19 s | 0.001 |
| Caanan Resort | 97 | 100 | 100 | 1.82 s | 0.011 |

Reproduce with Node 24 and Chrome on the approved local production preview. Each command writes a JSON measurement. Expect LCP at or below 2.5 s, CLS at or below 0.1, performance at least 90, and accessibility and SEO at least 95 under the same lab settings.

```sh
for page in gateway elparaiso-hotel caanan-resort; do
  route="$page"
  if [ "$page" = gateway ]; then route=''; fi
  npx --yes lighthouse@13.7.0 "http://localhost:4173/$route" \
    --only-categories=performance,accessibility,seo --chrome-flags='--headless' \
    --output=json --output-path="lighthouse-$page.json"
done
```

The operator's reply `1+` was interpreted as selection of the first option accepting the staff/provider payment scope. Promotion remains on hold for live API and target hosting acceptance.

## Immersive hospitality redesign

The source changes cover the hospitality gateway, both property overviews, room previews, shared actions, and the photo collection. Elparaiso opens on its verified room photograph. The restaurant is the second local scene. Published conference and bar or lounge photography can extend the hotel sequence to four scenes. Caanan uses its own approved gallery and a text-led hero whenever its photographs are unavailable. No placeholder photographs represent either property.

| Check | Result |
| --- | --- |
| Lint, regression tests and whitespace | `npm run lint`, `npm test` and `git diff --check` passed. The combined test command reports 55 tests in its first invocation and five passing test files in its second. |
| Build, assets and offline SEO | `npm run build`, `npm run check:seo` and `npm run check:assets` passed. The build prerendered 41 routes plus the 404, verified 91 referenced assets and 43 HTML documents, and retained 23 canonical pages and three aliases. |
| Responsive visual checks | Chrome loaded the gateway, both property overviews and the hotel gallery at 320, 390, 768, 1024, 1440 and 1920px. All 24 route and viewport combinations passed the overflow check. The hotel hero's slide buttons passed the 44px size and hit testing checks at every width. |
| Hero and gallery behavior | Chrome verified automatic and manual slide changes, pause, keyboard activation, reduced motion, gallery filtering, arrow-key lightbox navigation, Escape and focus restoration. It also verified hotel and resort reservation navigation and mobile property switching. The targeted pass recorded no JavaScript exceptions. |
| Browser acceptance and accessibility | The Chromium fixture suite passed, including responsive public routes, account and invoice access, mobile menu focus, lightbox focus, blocked private-stay availability, reservation retry and submission keys, and the 404. Axe reported zero violations across 20 route and interaction states using its WCAG 2.0–2.2 A/AA rules. |
| Taste Skill finish gate | `GATE: OPEN 39` after three rounds, down from 49 in the first round. No waivers. Open findings cover button variants, layout and section rhythm, phone numbers, missing visuals, motion-kit conventions, overlay and focus checks. See the [complete findings](../release-screenshots/redesign/taste-gate.log). |
| Live backend | No Django process accepted connections at the configured local endpoint on port 8000. The production-preview browser checks used intercepted test fixtures and simulated unavailable requests. Real submissions, authentication, email delivery and the live gallery contents remain unverified. |

### Performance

No motion dependency or video was added. HTML gives the opening image high fetch priority. Later hero frames load when selected, and gallery and card photography stays lazy below the fold.

| Viewport | First hero image body in Chrome |
| --- | ---: |
| 320 and 390px | 19,256 bytes, portrait crop |
| 768 and 1024px | 45,964 bytes |
| 1440 and 1920px | 83,878 bytes |

The prior 390px opening used a 19,058-byte landscape derivative, so the higher effective portrait resolution increased the initial image payload by 198 bytes. The 1440px image body stayed at 83,878 bytes. The built entry and static dependencies total 344,394 bytes JavaScript and 190,604 bytes CSS, or 111,224 and 37,050 bytes when gzip-compressed per file. In a single unthrottled loopback Chrome load per viewport, initial LCP was 428 ms at 390px and 576 ms at 1440px. Observed startup layout-shift totals were 0.0007 and 0.0021 respectively. These samples do not represent production traffic. Field LCP, INP and CLS were not measured.

### Screenshot evidence

- Hotel at 1440px [before](../release-screenshots/redesign/before-1440.png) and [after](../release-screenshots/redesign/after-elparaiso-hotel-1440.png)
- Hotel at 390px [before](../release-screenshots/redesign/before-390.png) and [after](../release-screenshots/redesign/after-elparaiso-hotel-390.png)
- Full-page [gateway](../release-screenshots/redesign/full-gateway-1440.png), [hotel](../release-screenshots/redesign/full-elparaiso-hotel-1440.png), [Caanan](../release-screenshots/redesign/full-caanan-resort-1440.png) and [gallery](../release-screenshots/redesign/full-gallery-1440.png)

### Coverage boundaries

The browser checks cover the main reservation, exploration, property-switch and gallery journeys. A separate mobile click-through verified 27 distinct internal destinations from the redesigned gateway and property overviews. The public route audit checks all canonical and property routes at the mobile and desktop audit widths. External call and WhatsApp recipients, every individual CTA across the complete site, cross-browser rendering, assistive technologies and real backend workflows were outside the completed browser coverage.

## Complete creative redesign

This run covers the new hotel and resort stories, destination photo previews, directions and local preview routing. It was run against the built frontend without deploying.

| Check | Result |
| --- | --- |
| Required commands | `npm run lint`, `npm test`, `npm run build`, `npm run check:seo`, `npm run check:assets` and `git diff --check` passed. The build produced 41 prerendered routes plus the 404, verified 95 referenced assets and 43 HTML documents. SEO verified 23 canonical routes and three aliases. |
| Responsive Chrome | Both property homepages passed overflow checks at 320, 390, 430, 768, 1024, 1440 and 1920px. The targeted pass checked hero hit areas, reduced motion, autoplay and pause, photo viewer keyboard navigation and focus restoration, and clicked 19 distinct internal CTA destinations. It recorded zero JavaScript exceptions on the prerendered release server. |
| Browser acceptance and axe | The existing Chromium suite passed on the release server with synthetic API fixtures, including booking retries, idempotency, property separation, mobile navigation, account access and HTTP 404. Axe reported zero violations across 20 audited states. |
| Google Maps | Both short links resolved with HTTP 200 to their corresponding property listings. The coordinate panel uses the listing pin coordinates from those redirects. Both homepages and contact pages link to the supplied URLs. A Chrome click-through verified that each property opens the correct external destination. |
| Live data | The public gallery endpoint returned an HTML 404 in the direct check. The production booking-options response did not return JSON. Browser acceptance intercepted API requests and exercised synthetic data and connection failures. The local resort capture consequently shows the text fallback. A Caanan logo or photography was unavailable in the checked-in property assets. |
| Performance samples | In single unthrottled loopback Chrome loads, Elparaiso measured 216 ms LCP and 0.0006 startup CLS at 390px, and 308 ms and 0.0072 at 1440px. Caanan's text-led fallback measured 288 ms and 0.0009 at 390px, and 168 ms and 0.0116 at 1440px. These are startup samples, not field metrics. Field INP and performance with live resort imagery were not measured. |

### Property captures

- Elparaiso desktop [before](../release-screenshots/creative/before-elparaiso-hotel-1440.png) and [after](../release-screenshots/creative/after-elparaiso-hotel-1440.png)
- Elparaiso mobile [before](../release-screenshots/creative/before-elparaiso-hotel-390.png) and [after](../release-screenshots/creative/after-elparaiso-hotel-390.png)
- Caanan desktop [before](../release-screenshots/creative/before-caanan-resort-1440.png) and [after](../release-screenshots/creative/after-caanan-resort-1440.png)
- Caanan mobile [before](../release-screenshots/creative/before-caanan-resort-390.png) and [after](../release-screenshots/creative/after-caanan-resort-390.png)
