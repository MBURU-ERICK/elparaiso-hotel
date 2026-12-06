# Resource and guest review release

The resource publisher uses the existing Django restaurant application and facility assignments. The React staff workspace is at `/staff/resources`. Public libraries are at `/resources`, `/elparaiso-hotel/resources`, and `/caanan-resort/resources`. Service pages display matching published resources.

## Publishing workflow

Managers choose a property and service, assign a category and permanent slug, then save a sheet or PDF draft. CSV and XLSX imports show the source headers and require an explicit append after mapping and validation. Use `food-menu` for the canonical menu for a dining service. Existing structured menu items can be copied into the first draft. The existing web menu reads from the published canonical revision after publication.

Use the editable sheet or spreadsheet import for `food-menu`. Publish standalone PDF uploads under a separate category so they cannot replace the structured web menu. Generated PDFs for a published revision carry the date when its cached PDF was first generated for publication.

Room, private-stay, and conference sheets read the property’s existing rates and packages when a draft is saved. Update underlying booking prices in their existing staff workflows, then save and publish a new snapshot. Previously published documents retain the prices they were published with.

Draft previews require a staff session. Publishing switches the live document and PDF together. Save a new draft to revise a live resource. Use Revision history to republish an earlier snapshot. Archiving removes the guest-facing document and download while retaining past revisions. The permanent link and printed QR stay valid across publication updates. An archived document is unavailable until staff republish it.

## Storage

PDFs use the existing private gallery storage backend and are delivered through authorization-aware endpoints. Uploaded PDFs have an 8 MiB and 100-page limit. Files must parse successfully and be unencrypted. Files with annotations, links, forms, actions, or embedded files are rejected. Spreadsheet inputs have a 2 MiB compressed limit, 12 MiB expanded XLSX limit, and 500-row limit. Formula cells and XLSX workbook attachments and macros are rejected.

PDFs are keyed by revision and stored under a content digest. Guests download saved PDFs without triggering generation. The six fixture downloads occupy about 232 KiB on disk. Upload-heavy usage is the main variable. One thousand distinct revisions at the upload limit would consume about 7.8 GiB before other site media and backups. Staff can check the referenced PDF footprint in Resources. Existing historical PDFs are retained. Approve a retention policy and include referenced and unreferenced object totals in the hosting quota review before any cleanup.

## Verification and outstanding work

- Both the review and resource migrations ran on an isolated MariaDB 11.8 instance. Django system and database checks passed after the initial schema was applied. Migration consistency reported no pending model changes.
- The final Django run passed 195 tests under the local test configuration. Frontend verification passed 62 reported tests, lint, the production build, SEO, and asset checks.
- The available `SOURCE.dump` was empty. A rehearsal against sanitized existing customer, booking, review, menu, and pricing data is still outstanding. Use [the guest review release checklist](GUEST-REVIEW-RELEASE.md) to reconcile legacy review counts alongside resource verification.
- Chromium used the running React and Django application with synthetic records. It exercised all six viewport widths, six PDF downloads, staff draft creation, PDF preview, publication, draft isolation, and replacement at the same URL. An independent QR decoder read the permanent production URL from the fixture PNG. PDFs contain selectable text, KES prices, print headers, and page numbers. Both two-page menus repeat their table header. All eight sample pages were rendered for visual inspection.
- The local deployment check flags missing exact HTTPS CORS and CSRF origins, verified email transport settings, and shared-cache/rate-limit configuration. Those checks must pass in the target configuration.
- Taste Skill remains open. Full runs reported 25 resource-page and 30 review-page findings before the final typography, heading hierarchy, mobile hero, and floating-widget fixes. The review follow-up reported 24 findings. The resource follow-up timed out before all browser checks ran. Shared navigation and footer layout findings remain for release review.
- The PDF templates use a property palette, the existing hotel logo, and the resort wordmark. Template editing, guest-resource cover and item image attachment, branded QR posters, and download analytics are not implemented. Category labels are staff-configurable text, and row ordering controls determine the document section order. The publisher uses the existing property-level view/manage roles.

## Changed files

- Django `config/urls.py`, `requirements.txt`, `requirements.lock`, and `restaurant/{models.py,views.py,resource_views.py,resource_documents.py,test_resources.py,document_assets/,migrations/0002_resource_resourcerevision_resourceevent_and_more.py}`.
- React `src/resources/{api.js,ResourceLibrary.jsx,StaffResources.jsx,resources.css}`, `src/reviews/reviews.css`, `src/App.jsx`, `src/components/StaffLayout.jsx`, `src/config/site.js`, and `src/hospitality/{Accommodation.jsx,PrivateAccommodation.jsx,PropertyPage.jsx,PropertyServices.jsx,Frame.jsx,properties.js}`.
- Frontend verification and routing `tests/gallery.test.mjs`, `public/sitemap.xml`, `vercel.json`, and `deploy/litespeed/.htaccess`.

## Release sequence

1. Obtain a sanitized database snapshot, rehearse both migrations, verify legacy counts and property assignments, and have staff confirm the real resource catalogue.
2. Verify the target environment with Django’s deployment checks and confirm staff access, storage headroom, CORS, CSRF, and the existing notification scheduler.
3. After approval, back up MariaDB and the private object store, install the updated Python lockfile, deploy Django and apply the migrations. Deploy React and its permanent detail-route rewrites only after the API is ready.
4. Smoke-test both properties, one manager per property, the permanent QR URLs, draft access, published PDF content, and the review journals. To roll the application back, restore prior code and keep the new tables and stored revisions.

No production migration, deployment, upload, or customer email was performed.

## Consolidated release verification

The DirectAdmin account was reachable over the existing SSH configuration. The production application environment reports Python 3.11.18 and Django 5.2.19. The account has a live Unix socket for the deployed CGI gateway, and both the Vercel website and LiteSpeed API returned HTTP 200 with successful certificate verification. The notification cron entry runs every minute. A live deployment check at warning level failed on `security.W004`. Vercel sent an HSTS header on the www hostname. The LiteSpeed API did not send it on the tested response. SMTP is configured, and delivery in the new application is still unverified.

The live database reports MariaDB `10.11.19-MariaDB-cll-lve`, InnoDB, `utf8mb4_general_ci`, strict transactional SQL mode and read-committed isolation. The live integrity command found all expected objects. Production has customer migrations through `0014` and restaurant migrations through `0001`. The candidate adds customer migration `0015` and restaurant migration `0002`. The available transfer dump is zero bytes, so a populated upgrade and restore rehearsal remains outstanding.

The candidate applied all migrations on a disposable MariaDB 10.11.19 instance configured with the production collation. On the empty schema, the migration command used `--skip-checks` because the integrity checks require the objects installed by `core.0004`. After migration, `check_host_database`, `check --database default`, and `makemigrations --check --dry-run` passed. All 195 Django tests passed, including independent transactions racing on direct room, private-stay, venue, payment and verification writes, and concurrent staff acceptance. The direct room test uses a bulk insert so both writes reach the database trigger. Frontend verification passed 58 individual tests and five test-suite entries, lint, the production build, asset checks and SEO checks.

Read-only storage measurements found about 658 MiB under the account home, including 326 MiB in both Python environments, 20 MiB in the application tree, 8.9 MiB of collected Django static files and 6.5 MiB of private gallery files. The production virtual environment accounts for 167 MiB. Backups occupy 31 MiB, account logs 31 MiB, diagnostics 164 MiB and mailbox files about 0.5 MiB. MariaDB reports 2.70 MiB of table and index space. The candidate frontend build occupies 4 MiB locally. The shared filesystem reported 20% inode use. Account-specific quota and inode accounting, the provider upload and process limits, and the production footprint of future PDF revisions still need confirmation. Django reports a 10 MiB request data limit and a 1 MiB in-memory file threshold. MariaDB reports a 128 MiB packet limit.

The installed Taste Skill finish gate returned 28 failures for the central review journal and 24 for the central resource library. The issues include shared footer and navigation, section rhythm, focus visibility and the missing `.wrap` layout required by the checker. The standalone review and resource layout checks also reported the missing `.wrap` across five viewport sizes. The gate remains open. Menu-item photographs and a populated production-data rehearsal remain outstanding. Official Google review profiles have not been confirmed.
