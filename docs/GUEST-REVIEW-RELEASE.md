# Guest review journal release

## Public experience

The shared journal at `/reviews` covers both destinations. The journals at `/elparaiso-hotel/reviews` and `/caanan-resort/reviews` use the same components with independent property data. Property overviews, accommodation listings and details, and supported service pages link to their matching journal filters. Concrete accommodations use room type or private unit IDs. Empty categories retain their own scope.

Reviews render designated public display names, dates, guest-written feedback, ratings, and optional management responses. Counts and rating distributions come from published records in the selected scope. The application only displays a verified label when Django verifies the qualifying experience. Review pages are in the sitemap. The release adds no review rich-result markup.

Journal filters include a review date range. When filters are active, the journal shows both the overall score for the selected property and the score for matching reviews, when either scope has published reviews. Pagination moves keyboard focus to the results.

## API and operations

The existing `/api/customers/` API now includes `feedback/`, `feedback/catalogue/`, `feedback/submit/`, and `feedback/<id>/report/`. The staff `staff/feedback/` routes provide property-scoped moderation, response, reports, analytics, CSV export, and Google link settings. Moderation requires a reason and records the actor and action. It preserves guests’ review text and scores.

Migration `customers/0015_guest_feedback.py` adds the journal and imports existing public and pending reservation reviews. The previous checkout invitation and account workflows remain available. Invitations continue through the existing notification outbox. `REVIEW_INVITATION_DELAY_HOURS` controls delivery timing. Checkout verification relies on the recorded qualifying booking and signed invitation. Public walk-in feedback goes to moderation. New forms require consent and apply CSRF, rate limits, property validation, and duplicate checks.

Official Google review URLs start blank. Property staff can enter separately confirmed links. Google Places calls, guest uploads, and helpful voting are outside this release. Invitation coverage depends on the existing qualifying checkout records. This release adds no new communication preference controls.

## Verification

- Django’s full suite passed 191 tests on an isolated MariaDB 11.8.9 instance. Email used an in-memory backend.
- A clean rerun on a disposable MariaDB 11.8 container applied the migrations and passed all 191 tests with in-memory email. This used a newly created test database.
- Frontend lint, tests, production build, SEO check, and asset check passed.
- Playwright exercised the built React application at 320, 390, 768, 1024, 1440, and 1920 pixels. Review and staff UI used synthetic, clearly labeled fixtures. Browser coverage included property isolation, accommodation sections, submission, staff rendering, and overflow checks. Django exercised database writes, CSRF, moderation, and verification independently.
- The installed Taste Skill 2.5.1 used an editorial public treatment and a denser staff treatment. The numeric design controls in the brief were unavailable in this version. The automated gate remains open. It flags layout conventions, typography near the fold, and shared chrome. See the visual evidence and gate output alongside this report.
- The follow-up Playwright run checked all three journal routes at all six requested widths, including date filter navigation and horizontal overflow. Its desktop and mobile screenshots use empty API fixtures and are in `release-screenshots/review-journal-followup/`.
- No production migration, deployment, or customer email was performed.

## Deployment and rollback

1. Back up MariaDB and rehearse the migration against a current sanitized staging snapshot. Check the resulting counts and property associations against the legacy inventory.
2. After approval, release Django and run its migration before releasing React. Retain the existing notification scheduler and production authentication and CSRF settings.
3. Confirm the three public routes, property filter links, staff permissions, and published counts. Configure any Google links after verifying ownership of both destinations.
4. To roll back, promote the previous frontend and backend releases. Keep the additive tables and submitted feedback. Rehearse any future schema rollback from a backup before considering it on a database that has received guest submissions.

## Changed file inventory

**React** — `src/reviews/{api.js,ReviewJournal.jsx,ReviewForm.jsx,StaffFeedback.jsx,reviews.css}`, `src/App.jsx`, `src/components/PublishedReviews.jsx`, `src/config/site.js`, `src/hospitality/{Accommodation.jsx,Frame.jsx,PrivateAccommodation.jsx,PropertyOverview.jsx,PropertyPage.jsx,PropertyServices.jsx,hospitality.css,properties.js}`, `src/pages/{GuestReview.jsx,Restaurant.jsx,Rooms.jsx,StaffReviews.jsx}`, `public/sitemap.xml`, `vercel.json`, and this report.

**Django** — `config/settings.py`, `customers/{feedback_api.py,feedback_rules.py,guest_api.py,guest_reviews.py,models.py,review_publication.py,reviews.py,test_feedback_journal.py,test_review_publication.py,urls.py}`, and `customers/migrations/0015_guest_feedback.py`.
