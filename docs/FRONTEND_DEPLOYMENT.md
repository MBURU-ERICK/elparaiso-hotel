# Frontend deployment and rollback

## Build

Use Node 24 and the repository lockfile. Keep the current public release in place through approval.

```sh
nvm use
npm ci
npm run lint
npm test
python3 -m unittest discover -s tests -p 'test_*.py'
VITE_API_URL=https://api.elparaisohotelltd.com VITE_INDEXING_ENABLED=true npm run build
npm run check:seo
npm run check:assets
```

Production serves the full `dist/` directory. The production archive also contains the optional LiteSpeed `.htaccess`. Verify its SHA-256 sidecar before extracting.

| Variable | Setting |
| --- | --- |
| `VITE_API_URL` | Required HTTPS API origin for the production build. Local development defaults to loopback when there is no override. |
| `VITE_INDEXING_ENABLED` | `true` on the approved production build. Use `false` for previews. |
| `VITE_WEBSITE_ANALYTICS_ENABLED` | Set `false` for fixture and staging tests. |
| `VITE_GOOGLE_SITE_VERIFICATION`, `VITE_BING_SITE_VERIFICATION` | Optional public site verification values. |

Use `VITE_WEBSITE_ANALYTICS_ENABLED=false npm run build:staging` for staging. It targets `https://staging-api.elparaisohotelltd.com` and emits noindex documents and a closed robots file without a sitemap. Restrict staging through hosting access controls and permit the exact staging frontend origin in Django's CORS and CSRF settings. The production backend must permit the exact www origin. Environment examples contain only public values and placeholders.

## Vercel

From an authenticated workspace with explicit deployment authorization, deploy a preview from the pinned frontend revision with the configured project. Set the public variables for the Vercel Preview and Production scopes before building. Configure the apex redirect to www in Vercel Domains. The checked-in Vercel rules govern redirects from the deployment hostname and legacy path aliases.

```sh
vercel deploy
# After approval and successful target validation, promote the verified deployment.
vercel promote "<verified-deployment-url>"
npm run check:seo:live
```

The preview intended for promotion must have been built with the production origin and indexing configuration. Use a separate protected staging build for integration tests.

## MagnaHost LiteSpeed

Use a dedicated static frontend vhost. Keep Django on the API vhost. Extract the complete archive into a new empty release directory. Test the checked-in `deploy/litespeed/.htaccess` with the provider's rewrite and header modules.

```sh
sha256sum -c elparaiso-frontend-rc3.tar.gz.sha256
mkdir /path/to/static-releases/RELEASE_ID
tar -xzf elparaiso-frontend-rc3.tar.gz -C /path/to/static-releases/RELEASE_ID
```

After authorization, point the frontend document root to that directory using the provider's deployment controls. Verify iframe policy, JS/CSS content types, compression, HTML revalidation, immutable hashed assets, account no-store, unknown route HTTP 404, nesting, old links and canonical redirects. For a proxied vhost, verify LiteSpeed's HTTPS detection before activating its redirect rule. Keep old hashed assets available during the rollback window where hosting deployment semantics do not preserve old paths automatically.

## Rollback

Record the current Vercel deployment identifier or LiteSpeed document root, release checksum, environment settings and redirects before the switch. If inspection fails, promote the previous verified Vercel deployment or restore the earlier LiteSpeed document root, headers and redirects. Verify routes and cookies again. Coordinate with the backend release owner if the reverted frontend requires a different API version. Frontend rollback changes the static release and routing only. Database and media recovery follow the backend runbook.

## RC3 artifact placement and approval

RC3 carries the static frontend, `.htaccess` for LiteSpeed and `release-manifest.json`. DirectAdmin's approved frontend document root should point at the extracted versioned directory. Point the API vhost at the separate Django Passenger application. Keep credentials, environment files and test data outside `public_html`. The Vercel path builds from the pinned source using the committed hosting rules and the documented production environment.

Before an authorized switch, record the existing DirectAdmin document root or Vercel deployment URL. If acceptance fails, restore that root or promote the previously verified Vercel deployment. Recheck the canonical redirect, deep links and the API origin following the switch or rollback. [RC3 browser and API gates](FRONTEND_TEST_REPORT.md#rc3-acceptance)

## MagnaHost acceptance commands

Use these on the approved LiteSpeed acceptance vhost before a production switch. Extract the authorized archive into a fresh versioned directory using the commands above, then configure that vhost's document root in DirectAdmin. Use the real TLS hostname of the acceptance vhost.

```sh
read -r -p 'LiteSpeed acceptance HTTPS origin: ' host
for path in / /elparaiso-hotel/restaurant/menu /caanan-resort/private-stays \
  /account/invoices/1 /staff/login /rc3-unregistered-route /api/rc3-unregistered-route \
  /.env /release-manifest.json; do
  curl -sS -o /dev/null -D - "$host$path"
done
asset=$(curl -fsS "$host/" | sed -n 's/.*src="\(\/assets\/index-[^"]*\.js\)".*/\1/p')
test -n "$asset" && curl -fsS -I --compressed "$host$asset"
css=$(curl -fsS "$host/" | sed -n 's/.*href="\(\/assets\/index-[^"]*\.css\)".*/\1/p')
test -n "$css" && curl -fsS -I --compressed "$host$css"
```

Expect HTTP 200 for public pages and authorized SPA shells, 404 for the unknown public/API paths, and 403 or 404 for `/.env`. Verify the public route heading with JavaScript disabled and use a browser refresh for the invoice deep link. Expect private no-store and noindex on account/staff shells, HTML revalidation, immutable hashed JS and CSS, their matching MIME types, and the configured CSP, frame, referrer and MIME-sniffing protections. Verify the apex-to-www and HTTP-to-HTTPS redirects when the candidate vhost has the production aliases configured. The release manifest contains artifact metadata. Keep customer fixtures and credentials outside the document root.

For rollback in DirectAdmin, restore the previously recorded frontend document root and its saved redirect/header configuration. Run the same route and asset probes against that restored root. Keep the previous document root and checksum available until the rollback window ends.
