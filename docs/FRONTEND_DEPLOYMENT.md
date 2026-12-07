# Frontend deployment and rollback

Vercel serves the React application at `https://www.elparaisohotelltd.com`. Its GitHub integration builds the configured production branch of `MBURU-ERICK/elparaiso-hotel`. MagnaHost DirectAdmin hosts Django and MariaDB separately at `https://api.elparaisohotelltd.com`. Frontend releases go through GitHub and Vercel.

## Candidate build

Use Node 24 and the repository lockfile. Vercel uses the Vite framework, runs `npm run build` in production and `npm run build:staging` for Preview, and serves `dist/`. The Vercel configuration has the redirects and SPA fallbacks for resource detail URLs, public paths, accounts and staff.

```sh
nvm use
npm ci
npm run lint
npm test
npm run build
npm run check:seo
npm run check:assets
```

| Variable | Setting |
| --- | --- |
| `VITE_API_URL` | Use `https://api.elparaisohotelltd.com` in Production. Use the approved staging API in Preview. |
| `VITE_INDEXING_ENABLED` | Set `true` in Production and `false` in Preview. |
| `VITE_WEBSITE_ANALYTICS_ENABLED` | Set `false` for Preview and integration tests. |
| `VITE_GOOGLE_SITE_VERIFICATION`, `VITE_BING_SITE_VERIFICATION` | Optional public site verification values. |

Vite exposes these values in the client build. Keep credentials and tokens in the private backend environment. Use `npm run build:staging` to generate a local staging build with the staging API origin and closed indexing.

## Preview and production

1. Verify the configured production branch in Vercel Project Settings. Push the release branch to GitHub once non-production publishing is authorized. Verify that Vercel creates a Preview deployment from the pinned commit.
2. Restrict the preview and use the staging API. Configure only the actual preview origin in the staging backend's CORS and CSRF lists. Test reservations, sign-in, PDF URLs, media delivery, property boundaries and direct route refreshes.
3. Complete the verified Django release first. Confirm API readiness and compatibility with the live React deployment.
4. After explicit release approval, merge the verified commit into the Vercel production branch. Monitor the GitHub-triggered build and confirm the production alias targets the expected commit. Run `npm run check:seo:live` and the production smoke tests.

## Rollback

Record the previous verified Vercel deployment and Git commit before releasing. Restore the previous Vercel production deployment or revert the release commit. Confirm that both property homepages, deep links, cookies and the API origin work again. Roll back Django using its verified application release and migration compatibility procedure. Retain the current database and reconcile any later writes before considering data recovery.
