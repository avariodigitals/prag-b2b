# Item 6 — backlink lead, security indicators and dependencies

Date: 23 December 2026. State: **evidence reviewed; historical backlink destination is not identified**.

## Historical backlink and redirect handling

The owner-supplied PDF describes an unrelated dating-related backlink to an old PRAG URL, labels it an unverified lead, and says the exact URLs were not retained. The user later supplied a copied Ahrefs row: the referring page is `https://adventureflow.us/european-dating-app/`, its visible anchor/context includes the PRAG homepage, and its target URL is `https://prag.global/browse-dating-sites-without-signing-up/`. This establishes the reported target path but does not establish how it was created, whether it was ever served with content, or that the site was compromised. The Ahrefs live checker itself could not be opened in the available web/browser connection.

The existing public redirect baseline includes the PDF's generic legacy examples: `/inverter/` and `/stabilizers/` each returned one 301 to the relevant product category and then HTTP 200. It also tests the static legacy product routes under `/shop/` (both trailing-slash forms). Across that dated public manifest check, 320/320 legacy variants reached their expected HTTP 200 destination in one hop, and 24/24 then-configured retired variants returned HTTP 410. The Ahrefs target was not in that baseline. The exact target is now added locally to `RETIRED_URLS`, returning 410 for both slash forms and query variants in a middleware regression test. The current public response could not be fetched from this environment, so production status remains unverified until release and GET retest.

**Recommended durable policy:** keep exact, relevant 301 rules for confirmed historical PRAG paths; preserve query strings, including recognised campaign parameters, when they lead to the intended destination; return 410 for confirmed retired or unrelated injected paths with no equivalent PRAG content; leave other unrecognised paths at their normal not-found response. Do not redirect every unknown path to the homepage, shop, or a paid landing page. A catch-all could create irrelevant destinations and alter campaign journeys.

The exact reported target now has a local 410 rule; no catch-all or redirect to an ad/product page was added. This is appropriate because the slug is unrelated to PRAG products and has no equivalent destination. The local middleware test confirms 410 in both slash forms with/without query parameters. The public GET attempt failed at network transport, so verify after an approved release that the exact URL returns 410 (not a redirect), has no indexable page, and does not affect `/inverter/`, `/stabilizers/`, or current paid destinations. Ahrefs may continue to list the source link until it refreshes; the immediate correction benchmark is the target's 410 response, then deindexing/recrawl, not a claim that the referring page has removed the link.

## Build diagnostic logging

During a local shop build, an existing WooCommerce performance warning printed a full request URL, which can include authentication query parameters. Parameter values are intentionally omitted here. The shop logger now records only the request pathname (or a fixed invalid-URL marker), duration and status. `scripts/woocommerce-log-security.test.mjs` passes, and the shop production build after this change passed with Next.js 16.4.6 using the Webpack builder. The default Turbopack build still stops when its CSS worker cannot bind a local port in this environment (`Operation not permitted`). No credentials were opened, copied into this record, edited, or rotated. The authorised credential owner should assess normal rotation and build-log retention for prior outputs.

## Dependency audit

Local production dependency audits before maintenance reported 7 advisory matches for the corporate and shop lockfiles and 20 for Admin. Next.js and matching ESLint config are now pinned to 16.4.6; PostCSS is pinned to 8.5.35. Compatible `npm audit fix` updates were applied without forced major downgrades.

Saved post-maintenance production audit summaries report 0 for the corporate site, 0 for the shop, and 10 for Admin (2 low, 5 moderate, 3 high, 0 critical). Admin's remaining packages are `archiver`, `archiver-utils`, `exceljs`, `glob`, `nodemailer`, `quill`, `react-quill-new`, `unzipper`, `uuid`, and `zip-stream`. These are local lockfile matches; they do not establish live exposure or exploitation. Nodemailer major-version compatibility remains unverified.

An earlier request to check current Nodemailer version metadata was blocked before execution because automatic approval review could not complete under a usage limit. No workaround was used and no Nodemailer upgrade is claimed.

## Other security checks

The owner PDF reports no current Google Search Console Security Issues or Manual Actions on its stated check date. That dated report is not a complete security review. Source review found Turnstile and per-IP limits wired to the listed public forms; configuration values were not read, so production enforcement is not verified. Production security headers, platform logs, backup restoration, uptime history and current deployed dependency versions remain unverified.
