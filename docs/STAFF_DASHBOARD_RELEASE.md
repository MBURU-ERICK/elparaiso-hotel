# Staff dashboard release

The frontend candidate is on `release/consolidated-hospitality`, based on `736ec9d`. The API contract was audited against the checked-out Django release `23bc343`. This candidate uses the existing DRF endpoints, Django session cookies and CSRF tokens. It requires no new backend migration or permission changes.

## Corrective staff release

The production bundle inspected before this change registered the old staff dashboard and omitted the staff resource route. The release branch already had a mounted Resource Library, but resource creation and editing lived in local component state. GitHub recorded a failed Vercel deployment for the prior release commit, `563d7d6`.

The current staff layout has one collapsible desktop sidebar and a keyboard-operable mobile drawer. Workspace selection is session-scoped. The Resource Library opens at `/staff/resources`, with separate creation, detail and edit routes at `/staff/resources/new`, `/staff/resources/:id` and `/staff/resources/:id/edit`. The detail route accepts `?panel=qr` for the print and download workspace and `?panel=history` for revision events. Django owns both the stable public destination and the published revision. The staff list date describes the latest revision. It uses Django's `date` field, which is the revision creation timestamp.

The real-browser lifecycle test is `node --test tests/staff-resources-live.mjs`. Use a fresh loopback Django database and private temporary storage. Configure `STAFF_TEST_ORIGIN`, `STAFF_TEST_API`, `STAFF_TEST_MANAGER`, `STAFF_TEST_RESTRICTED`, `STAFF_TEST_PASSWORD`, `STAFF_TEST_PDF`, `STAFF_TEST_REPLACEMENT_PDF` and `STAFF_TEST_SCREENSHOTS`. The manager needs both properties and the restricted manager needs only Caanan Resort. Both PDF fixtures must be distinct static PDFs. Set `PLAYWRIGHT_MODULE` and `AXE_SCRIPT` as described below when using externally installed tooling. The test exercises authenticated navigation and refresh, draft isolation, menu publication and repricing, generated PDF download, identical QR bytes after publication, standalone PDF upload and replacement, archive behavior, authorization and responsive widths.

## Previous candidate verification

The sections below record the preceding candidate and the existing API inventory.

## Workspace and access

- The ivory workspace groups reservations, operations, finance, content and administration in one responsive navigation tree. Staff can collapse the desktop sidebar or open the same links from a mobile menu. The header property selector comes from the authenticated staff profile.
- The overview shows active booking requests, confirmed guest reservations, scheduled guest arrivals and departures for a Nairobi date, upcoming conferences, pending feedback and published resources. Hotel inventory and booked hotel accommodation value come from the hotel summary. Invoice counts and values follow finance scope. Booked value describes reservation value, while outstanding invoices describe unpaid amounts.
- The booking inbox and existing hotel and private-stay workflows retain room allocation, quotes, payment verification, confirmation, check-in, checkout, correspondence and audit records wherever the deployed API supports them. Conference packages, gallery, event content, reconciliation and administrator routes retain their existing write permissions.
- DRF authorizes records and mutations by facility assignment and action. The workspace selection narrows records the session is already authorized to retrieve. Resources and modern feedback take a server-side property code. Queue, gallery and legacy APIs without a facility selector use their returned facility ID or legacy facility name. The frontend resolves the property codes using existing Django facility names because the deployed staff profile omits codes. A facility rename requires exposing its stable code in the profile or updating that compatibility mapping.
- The Django tests exercise cross-property denial and finance-specific reads. Chromium fixtures exercise the header selector, navigation restrictions, and scoped records. A fixture account with a single hotel assignment cannot open the private-stay route.

## API inventory

| Feature | Existing routes used |
| --- | --- |
| Staff session | `/api/staff/csrf/`, `/api/staff/login/`, `/api/staff/me/`, `/api/staff/logout/` |
| Reservations and inventory | `/api/reservations/dashboard/`, `/api/staff/reservations/`, `/api/staff/rooms/`, `/api/shortstays/staff/bookings/`, `/api/customers/staff/guest-reservations/`, `/api/customers/staff/properties/`, `/api/customers/staff/units/`, `/api/customers/staff/packages/` |
| Quotes and finance | Unified guest-reservation actions and invoice history, `/api/customers/staff/invoices/`, `/api/payments/facilities/<id>/reconciliation/` |
| Resource Library | `/api/staff/resources/` with list, create, detail and PUT. Registered actions include `catalogue/`, `spreadsheet/`, `storage_usage/`, `<id>/history/`, `<id>/preview/`, `<id>/publish/`, `<id>/archive/` and `<id>/qr/`. The published website uses `/api/resources/`, `/api/resources/<property>/<slug>/` and its `pdf/` action. |
| Guest reviews | `/api/customers/staff/feedback/`, `analytics/`, `export/`, `links/`, `<id>/moderate/`, and the previous `staff/stay-reviews/` and `staff/reviews/` paths. Public feedback and legacy publication routes remain in use. |
| Media and content | `/api/gallery/staff/images/`, protected gallery file URLs, existing staff event, contact and inventory administration APIs |

## Resources and guest reviews

The resource table shows property, service, document type, status and latest revision. Drafts support editable rows, CSV/XLSX import, generated PDF or a validated PDF upload with progress. The browser validates PDF size and type, and Django validates content. The published revision serves the guest page and PDF. The QR PNG points at the permanent public property-and-slug URL, and draft edits retain the previously published revision until publication. Staff can preview the current draft, download saved or published PDFs, inspect history, archive and republish earlier revisions. The backend sheet schema accepts item text, prices, ordering and availability. Per-item photos require a backend field and public/PDF rendering support.

Modern feedback includes filters, verified-stay indicators, rating distribution, analytics, CSV export, reports, moderation reasons and management responses. Only staff with Django's property manage action can moderate. Legacy review tabs remain available for historical data. Verification status remains server-owned.

## Verification

- ESLint, JavaScript tests, the production build, static SEO checks and the build asset manifest passed under Node 24.22.3. The project has no configured type checker.
- A local Chromium run used intercepted API fixtures for login, property switching, booking visibility, the resource draft and publish workflow, PDF download, permanent URL, moderation, failed-request recovery, duplicate submissions and mobile navigation. The resource editor fit at 320, 390, 768, 1024, 1440 and 1920 px. Axe found zero WCAG A/AA violations on the tested mobile review screen.
- Eighty Django tests passed against disposable SQLite and temporary storage. Coverage included resource publication and draft isolation, QR preservation, PDF upload and generation, property permissions, guest feedback, bookings, gallery and facilities. A wider SQLite run also identified five booking concurrency and database-constraint tests that require the supported production-class database.
- The Taste Skill public-site gate remains open. The first pass flagged small dashboard links, muted text and active navigation, which were adjusted. It also requires a full-screen hero, single-section screens, promotional visuals and a closing call to action. The dashboard keeps its compact navigation and operational panels.

Run the browser test against a local Vite server with `npm run test:staff:browser`. Install Playwright and Chromium in the test environment or set `PLAYWRIGHT_MODULE` to an installed Playwright module path. The default URL is `http://127.0.0.1:5190`. Set `STAFF_TEST_ORIGIN` to test another local port. Set `AXE_SCRIPT` to an installed axe-core script to include accessibility assertions. The browser test intercepts all API calls.

## Known release limits

- The available aggregate APIs omit total private-stay occupancy, date-range revenue and a cross-module staff audit timeline. The overview therefore provides dated booking activity, existing hotel totals and approved invoice totals. Staff notifications and audit-history modules need dedicated API support.
- Some legacy list endpoints paginate before the selected-property filter. The frontend reads their authorized pages to preserve projected counts. Server-side filters and aggregate endpoints would reduce latency and transferred data at higher record volumes.
- The production API probe from this workspace timed out before an HTTP response. Live CORS, staff cookies, live gallery images and Vercel Preview connectivity still need browser verification. The disposable backend uses SQLite for feature tests. Venue uniqueness constraints and concurrent inventory locking need a MariaDB or PostgreSQL rehearsal.
- Normal production builds resolve the API to `https://api.elparaisohotelltd.com` unless the Vercel project supplies a public build-time override.

## GitHub-triggered Vercel Preview

1. In Vercel, open the project for `MBURU-ERICK/elparaiso-hotel`. Under project settings, verify the production branch. Push the candidate to a separate preview branch if the consolidated release branch is configured for production.
2. Assign a protected, same-site preview domain such as `staff-preview.elparaisohotelltd.com` to the preview branch. Configure its DNS with the values Vercel provides. The Django release uses `SameSite=Lax` cookies, so use HTTPS sibling subdomains under `elparaisohotelltd.com` for authenticated browser testing.
3. In Vercel environment variables, scope `VITE_API_URL=https://staging-api.elparaisohotelltd.com`, `VITE_INDEXING_ENABLED=false` and `VITE_WEBSITE_ANALYTICS_ENABLED=false` to Preview or to that branch. The staging backend must run release `23bc343` with disposable fixtures. Add only the exact protected preview origin to the staging API's CORS and CSRF trusted-origin settings.
4. Push the approved browser-tested commit to the preview branch. For a separate branch, run `git push origin HEAD:refs/heads/preview/staff-dashboard`. Confirm the deployment's source SHA and environment in Vercel. The existing project builds with `npm run build` and serves `dist`.
5. At the protected preview URL, verify staff login and logout, direct-route refresh, single-property and manager permissions, resource draft isolation, publishing and PDF/QR links, guest moderation, booking workflow, image delivery and network recovery. Perform mutations only against staging. Check that guest-facing production still builds with the production HTTPS API.
6. Promote only after the preview and release gates pass, including critical accessibility findings and authenticated production API connectivity. See [frontend deployment and rollback](FRONTEND_DEPLOYMENT.md).

Vercel references. [Git deployments](https://vercel.com/docs/git) · [Assign a domain to a Git branch](https://vercel.com/docs/domains/working-with-domains/assign-domain-to-a-git-branch)
