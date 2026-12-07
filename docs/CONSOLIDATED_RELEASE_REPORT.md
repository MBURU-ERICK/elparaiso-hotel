# Consolidated hospitality release report

Production activation is blocked. Vercel serves the React frontend at `www.elparaisohotelltd.com` through its GitHub integration. MagnaHost DirectAdmin serves the Django API and MariaDB separately at `api.elparaisohotelltd.com`. The corrected [frontend deployment runbook](FRONTEND_DEPLOYMENT.md) documents the backend-first sequence and GitHub-triggered Vercel release.

## Database backup and rehearsal

The earlier `SOURCE.dump` was a zero-byte local file dated December 3. The historical runbook names that file as a PostgreSQL transfer artifact. No command or error log was available to establish why it was empty. Production discovery identified the application-selected MariaDB database `elparais_production`. The app account connected and had table read privileges. The provider client is `mariadb-dump`.

The new backup used a single transactional snapshot of the production database and a private temporary client option file. The dump process exited successfully. Gzip verification passed, and inspection found 53 table definitions, 35 data insert statements, 15 triggers and the completion marker. The compressed file is 31,058 bytes. The archive and SHA-256 sidecar are in the private account directory `~/backups/elparaiso/database/release-mariadb-96dvn8zh/`. The verified SHA-256 is `b66dbfa6f28533619e26f7e2973b52c974e97d39047df72679ffd4d30c87dce1`. The archive has mode 0600.

The archive was streamed over SSH into a disposable MariaDB 10.11.19 container with memory-backed storage, production collation and an isolated schema. The import stream omitted production-specific trigger definers so the isolated account could exercise the triggers. The source archive was preserved. Before migration and development testing, the clone was sanitized in place. Login identities were disabled, contact identifiers and free text were scrubbed, and local test configuration disabled outbound email and payment integrations. The container was then discarded.

Customer migration `0015_guest_feedback` and restaurant migration `0002` applied successfully. All existing business-table counts matched before sanitization, after sanitization and after migration. The compared inventories included customers, reservations, room and private-stay inventory, legacy reviews by property, menu and conference records, staff assignments, gallery references and payment records. The restored database had zero foreign-key orphans before and after, and all MariaDB integrity objects passed verification. Media binaries were outside this database rehearsal. The populated clone passed eight candidate API smoke checks covering booking options, conference packages, the review catalogue and both property feeds, property services, and resources. The application regression suite ran in its separate test schema on the same database instance.

## Security and email

Production Django reports DEBUG disabled, the exact API hostname in ALLOWED_HOSTS, secure session and CSRF cookies, and the exact Vercel custom domain in CORS and CSRF allowlists. The gateway uses the hosting CGI HTTPS indication to establish the WSGI scheme. Django has no forwarded-protocol trust setting. The live public API readiness path returned HTTPS 200 and plain HTTP redirected to the same HTTPS path with 301.

The live Django deployment check reported `security.W004` only. The Vercel website sends HSTS. The API currently has no HSTS header. A command scoped to the current release with `DJANGO_HSTS_SECONDS=300` reported no active issues. The two existing silences are for the intentional host-only policy. Activate the verified 300-second setting during the approved backend release and confirm the actual API response. Leave preload and subdomain coverage off.

Production SMTP uses port 587 with STARTTLS, authentication and a 30-second timeout. The configured notifications mailbox is the sender. The live STARTTLS and authentication handshake succeeded without sending mail. Inbox delivery requires an authorized recipient. Provider daily mail quota remains unverified. The existing notification cron runs every minute. The Django suite exercised notification and invitation behavior with isolated email.

## Hosting and storage

Production runs Python 3.11.18 and Django 5.2.19 behind the MagnaHost LiteSpeed CGI gateway and private Unix socket. MariaDB reports 10.11.19, InnoDB, read-committed isolation and `utf8mb4_general_ci`. The live integrity check passed. The database uses 2.70 MiB of table and index storage and reports a 128 MiB packet limit. Django reports a 10 MiB request-data limit and a 1 MiB in-memory file threshold. The measured account home is about 658 MiB. The host filesystem had about 165 GiB free and 20% of its inodes in use. Those filesystem numbers are host-wide.

The 30 GB plan allowance remains reported. DirectAdmin account quota, remaining account space and inode allowance have not been independently confirmed. The SSH shell reports 1,024 open files and no virtual-memory ceiling. Provider application memory, process ceilings, request timeout and LiteSpeed upload limits remain unverified. Local ReportLab PDF generation passed. On-host generation and private media delivery remain production smoke-test items.

## Deployment and rollback

The local GitHub release branch is `release/consolidated-hospitality`. The latest frontend commit is `9984ab7`, following the consolidated candidate commit `f802439`. The local Git remote points to `MBURU-ERICK/elparaiso-hotel`. Live response headers confirm Vercel. The GitHub connector confirmed that `main` is the repository default. Vercel project access and the configured production branch still need verification in project settings. Existing GitHub CLI credentials failed authentication. The branch has not been pushed and a Vercel Preview is unavailable. No Django production release or Vercel production deployment was started.

Before activation, obtain provider quota and runtime evidence, complete the design and preview gates, and verify delivery to the authorized SMTP mailbox. Record the previous Vercel production deployment and the active Django release before any change. For frontend rollback, restore the previous verified Vercel deployment or revert the release commit. For backend rollback, restore compatible application code and private configuration and retain the database. Reconcile any customer writes before considering point-in-time data recovery.

Optional menu-item photographs were deferred to protect the release scope. Google review links remain configurable and unpublished pending management confirmation.

## Design and regression verification

The design pass added a photographic resource introduction and a direct browse action, tightened shared footer heading hierarchy, standardized layout edges, and corrected utility link wrapping on mobile. The desktop and mobile screenshots were inspected at 1440 and 390 pixels. The central resource photograph is an existing photograph of Elparaiso Hotel. Caanan uses only its scoped gallery.

| Automated Taste Skill finish gate | Previous blockers | Latest audited build blockers | Latest warnings |
| --- | ---: | ---: | ---: |
| Review journal | 28 | 29 | 11 |
| Resource library | 24 | 27 | 7 |

The new wrappers let the checker run edge, split and fold rules that previously stopped at the missing-container finding. Blockers include section height and rhythm, grid alignment, sticky-header focus visibility, motion and composition. The publishable hotel phone link also triggers the skill's sample-site phone rule. It was retained as a functional contact. The audit used the production-configured local build, where new APIs are still unavailable on the live backend. Loading and error states affected the captured layouts. No findings were waived. The mobile footer utility wrapping was corrected after these screenshots and has passed build checks. The automated design gate remains open.

All 195 Django tests ran successfully in the production-version rehearsal environment, including MariaDB concurrency cases, resource publication and PDFs, review moderation and facility authorization. The frontend ran 58 individual checks and five Node test-suite entries, two Python release tests, lint, the production build, SEO and asset verification.

The Playwright fixture run passed at six viewport widths against an isolated Django and MariaDB server. It covered staff sign-in, draft isolation, publication, staff PDF previews, six guest PDF downloads, republishing at the same URL and QR download. An independent decoder verified the permanent HTTPS URL. All six PDFs had selectable KES text, including the two-page restaurant menus. The successful local run used explicit `SameSite=Lax` on its HTTP test server. The first local attempt inherited `SameSite=None` without the Secure flag, so Chromium dropped the CSRF cookie. Production already uses secure Lax cookies.

Read-only production baseline requests returned HTTP 200 for both property homepages, the tested service pages, reviews, staff sign-in, API readiness, a gallery thumbnail and the staff CSRF endpoint. The candidate-only web and API resource routes returned 404 on the current live release, as expected before deployment.

## MagnaHost support request draft

Please confirm the live DirectAdmin account’s total and remaining storage and inode quota, the Python application’s memory, CPU and concurrent process limits, and the CGI request timeout and upload size. Please also confirm the database connection limits, authenticated SMTP hourly and daily limits, and whether the account may run a one-minute notification cron with the documented 120-second bounded runtime. The SSH measurements in this report are operating observations. We need the limits applied to this account, including any provider-side overrides.

## Gate closure follow-up

The [remediation matrix](TASTE_SKILL_REMEDIATION.md) tracks each of the original 56 findings. Shared editorial wrappers now use the same horizontal edges as the navigation and footer, and review and resource introductions use the same responsive split. Review and resource pagination have focusable results headings. Search-only changes preserve position, keyboard focus is moved clear of the sticky header when necessary, and the mobile dialog focuses its close control and restores focus to its opener. The resource filter controls have explicit labels. The installed motion stylesheet is linked unchanged.

Playwright completed 36 route and viewport combinations across 320, 390, 768, 1024, 1440 and 1920 pixels. It also checked skip navigation, initial and restored modal focus, the review and library in-page actions, and Caanan's filter boundary. Desktop and mobile screenshots were captured and inspected with local fixture data. The earlier fixture run in this follow-up also passed staff publishing, draft isolation, previewing and six PDF downloads and a stable QR URL. These checks do not establish full WCAG 2.2 AA conformance.

The clean MariaDB 10.11.19 regression environment applied the existing candidate migrations. Database checks, integrity validation, migration consistency and all 195 Django tests passed, including direct concurrent room, private-stay and venue writes. The populated-data rehearsal remains applicable because the migration files and database implementation were unchanged in this follow-up. The verified backend candidate is commit `23bc343` on its local release branch. The HSTS change remains a 300-second host-only release setting. The live backend has not been changed.

HTTPS GitHub authentication is still invalid. Management can reauthenticate with `gh auth login --hostname github.com --git-protocol https --web` followed by `gh auth setup-git`. GitHub's default branch was verified as `main`. The Vercel production branch, connected project and scoped environments still need to be confirmed in the Vercel dashboard. No branch was pushed, no Preview was created, and neither production service was activated. SMTP inbox delivery is pending an authorized mailbox. The provider quota and runtime limits are pending the answers described in the support request draft.

The frontend candidate is commit `e91ccbf` on the local `release/consolidated-hospitality` branch. The release changes contain frontend source and the installed motion stylesheet. The final resource focus indicator uses forest on ivory, with a measured color contrast ratio of 10.75:1 against the light paper token. The latest local checks passed 58 individual frontend checks and five Node suite files, lint, production build, SEO and verification of 101 build assets. A fresh live deployment check again reported only `security.W004`. The temporary 300-second override passed the warning threshold, secure cookies were enabled, no forwarded protocol override was configured, and the live API returned HTTPS 200 without HSTS. Preload and subdomain coverage remain disabled.

Baseline screenshots are in `/tmp/elparaiso-final-review-desktop.png`, `/tmp/elparaiso-final-review-mobile.png`, `/tmp/elparaiso-final-resource-desktop.png` and `/tmp/elparaiso-final-resource-mobile.png`. The fixture-backed follow-up screenshots are in `/tmp/elparaiso-closure-accessibility-final/`. The baseline was captured against the production-configured frontend before the candidate API was deployed. The follow-up used the disposable candidate API, so loading and catalogue differences also affect the comparison. The screenshot files remain outside the release commits.

| Final Taste Skill run | Original blockers | Remaining blockers | Remaining warnings |
| --- | ---: | ---: | ---: |
| Review journal | 29 | 19 | 11 |
| Resource library | 27 | 16 | 6 |

The final contrast recheck cleared the Browse resources focus-ring finding. The remaining gate blockers include off-screen focus findings, viewport section sizing, hero placement, editorial motion composition and the published phone rule. One resource heading finding refers to synthetic fixture copy. No waiver was added. Production activation remains blocked by the design gate, authenticated branch and Preview access, SMTP inbox confirmation and outstanding provider limits.
