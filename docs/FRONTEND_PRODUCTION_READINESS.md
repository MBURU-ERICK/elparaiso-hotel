# Frontend production readiness

The source and static release archive are available for controlled staging. Browser and hosting acceptance are open.

## Implemented

- Refined gateway actions, typography, property wordmark treatment, property menus, property-aware footer and contact routes, and booking layouts. Kept the existing React Router and Vite architecture.
- Booking options scope requests by the backend facility code. Property switches carry dates and guest counts while clearing the previous unit and facility identifiers. Conference and event requests continue through the existing enquiry flow. Estimates remain labelled as estimates and server replies determine actual quotes and acceptance.
- Published gallery assets are filtered by facility and use secure API media URLs. Existing category filters, captions, native dialog, zoom, arrows and touch handling remain in place.
- Existing customer authentication, secure profile, requests, invoices, reviews and staff reconciliation continue through the current endpoints. The guest reservation flow requests availability and a quotation. Payment collection and settlement remain subject to the backend workflow.
- Central API URL, cancellation and timeouts preserve Django credential and CSRF behavior. Automatic retries are absent. The production static configuration includes a CSP, private-route indexing restrictions and no-store policies where supported.
- Prerendered public HTML, canonical www URLs, property-specific JSON-LD, separate Caanan social artwork, sitemap, and protected staging build mode.

## Release checklist

- [x] Build, lint, offline frontend tests, transfer tests, prerendered SEO and static asset checks.
- [x] Verify staging API selection and indexing suppression in the static build.
- [ ] Run the browser suite and inspect the desktop and mobile captures. Verify layout across all nine widths and repeat with large text, reduced motion, keyboard-only navigation and a screen reader.
- [ ] Check real staging account permissions and cookie behavior with synthetic identities across logout, expiry, account return paths, invoice access and review links.
- [ ] Verify production-equivalent booking options and availability at both properties. Use an isolated fixture or approved sandbox to exercise submission, confirmation and failure. Keep live payment and delivery disabled during testing.
- [ ] Verify a known nested route and a truthful HTTP 404 on the target host. Test cache headers, CSP, static MIME types, TLS and the apex-to-www redirect before routing changes.
- [ ] Run Lighthouse and real-device performance checks. Record LCP, CLS, and INP from the appropriate lab or field source.
- [ ] Obtain Caanan's approved logo, property photos, direct contact and directions. Confirm published restaurant hours and menus, conference capacity and rate details with the property teams. Obtain approved privacy, booking, cancellation and terms copy.
- [ ] Verify the full dependency audit, provider API access and a rollback rehearsal. Pin and retain both frontend and backend approved versions.

See [test report](FRONTEND_TEST_REPORT.md) and [deployment runbook](FRONTEND_DEPLOYMENT.md).

## RC3 gate status

RC3 retains the RC2 route map and payment contract. The archive carries a release manifest with source provenance, checksums, build weights, test results and known limitations. Production promotion remains gated on successful browser and visual acceptance, serious and critical accessibility remediation, and live HTTPS/API checks including an approved test identity. The managed workspace blocked loopback, Chromium launch, package lookup, and DNS. The automated permission review rejected the escalation. Use an approved runner to complete the [RC3 acceptance procedures](FRONTEND_TEST_REPORT.md#rc3-acceptance). Payment endpoints remain staff/provider-facing.

## Final acceptance verdict

Hold v1.0.0. The production API returned Cloudflare HTTP 502 across the read-only checks. Live sessions, property filtering, inventory, media and approved-account isolation still require acceptance after service is restored. Browser acceptance identified and corrected narrow-screen overflow, contrast, layout shift and invoice deep-link routing. The local lab results and operator procedures are in the [test report](FRONTEND_TEST_REPORT.md#final-acceptance-follow-up). MagnaHost provider-level acceptance is still open. The checksum-verified RC3 archive and its embedded manifest remain the record of RC3. No final archive, final checksum, production deployment or DNS change was made.
