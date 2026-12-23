Subject: PRAG website — technical assessment and corrective actions

Hi [Name],

Thank you for the technical assessment PDF and the Ahrefs Backlink Checker link. I have reviewed the supplied evidence and compared it with a separately archived PageSpeed run and checks of the public website.

The PDF records a 20 December 2026, 18:35 WAT homepage PageSpeed run with mobile Performance 97 and lab LCP 2.4 seconds. It also records mobile origin-level field LCP 3.5 seconds and a failed Core Web Vitals assessment. A separate archived PageSpeed run at 23:27 WAT reports different lab scores and timings; the origin-level field values agree. I am retaining both as separate runs and will use comparable repeat runs for the release comparison rather than attributing the difference to a cause.

The public checks completed so far include the current static redirect manifest (320 slash/no-slash redirect cases and 24 retired URL cases), 137 sitemap URLs, and a 49-product main-site/shop canonical comparison. All 320 redirect cases reached their expected destination in one hop, all 24 intended retirements returned 410, and all 137 sitemap URLs returned 200. In the product comparison, all 49 pages returned 200 after retry; 33 rendered canonicals matched and 16 differed. Local code now applies the main site's approved category policy for supported products. Google-selected canonical status and catalogue decisions still need review.

Several changes are implemented in local code and covered by regression checks: responsive hero image selection, the recorded homepage contrast and solution-link labels, metadata and product-schema safeguards, redirect query handling, tracking consent/readiness handling, and paid-order state checks. None of these changes has been deployed. Live before/after performance, full-site browser console, and platform event-receipt checks therefore remain open. The original PageSpeed report records four CSP/fetch messages relating to two third-party endpoint requests and one script-insertion exception; the local script-handling change has a separate isolated browser fixture result. These observations do not establish the endpoints' ownership or a security incident.

The PDF describes a historical dating-related backlink as an unverified lead. The Ahrefs row supplied separately identifies its target as `/browse-dating-sites-without-signing-up/`; I have added an exact local 410 rule for that unrelated path and verified both slash forms and query variants in middleware tests. The live URL could not be fetched from this environment, so production verification remains pending. The PDF's generic `/inverter/` and `/stabilizers/` examples already reach relevant product pages through one-hop redirects in the saved public check. I do not recommend a blanket redirect for incoming URLs: unrelated paths should not be sent to a product or campaign landing page. Ahrefs may retain the referring link until it refreshes; production 410 and later deindexing are the appropriate checks.

The implementation work does not require a named Meta Ads specialist. Before release, an authorised PRAG account owner should confirm which tag container, pixels and campaign destinations are intended, so that changes can be checked against current landing pages and measurement. This coordination is limited to preserving the existing campaign setup; code changes and the technical review can proceed independently.

Proposed schedule, subject to the required platform evidence and release window:

- **By working day 5:** deliver the dated technical register, evidence scope, open dependencies, priorities and proposed owners. The current register distinguishes completed local work from production verification still needed.
- **By working day 20:** complete feasible code corrections and prepare a reviewed release candidate. Items requiring catalogue decisions, access to external providers, or extended field-data observation will be listed with their dependency and owner.
- **By working day 30:** release agreed changes and provide comparable before/after lab measurements where release access is available. Origin field Core Web Vitals will be followed over the subsequent rolling 28-day reporting window.

Monthly reporting can start with the first agreed reporting period and cover uptime, performance, indexing/crawl health, security indicators, maintenance, resolved items and outstanding work. Uptime monitoring and recurring delivery are not yet configured; the report template is ready for review.

Kind regards,
Rapheal

---

Preparation note — remove this section before sending:

- Draft only; no message has been sent.
- Replace `[Name]` and confirm the proposed schedule and recipient before sending.
- No credentials, private account identifiers or customer data are included.
- Source evidence and detailed statuses are in `WEBSITE_COMPLAINT_STATUS.md` and `WEBSITE_BASELINE_AND_TARGETS.md`.
