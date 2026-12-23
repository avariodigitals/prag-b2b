# PRAG independent website review and action plan

Review date: 20 December 2026. Scope: main website source, public sitemap crawl and limited shop source inspection. This is a preliminary technical assessment, not a completed security or analytics audit. No production deployment, campaign changes, account changes, real enquiries or purchases were performed.

## Current evidence

The read-only crawl captured at 22:02 UTC is saved in `website-review-baseline-2026-12-20.json`. Run `python3 scripts/public-site-review.py --output /tmp/prag-public-review.json` to repeat it. The script uses no credentials and strips query strings and fragments from recorded URLs.

| Check | Observation | Limit |
| --- | --- | --- |
| Main and shop homepages | HTTP 200 in direct public requests | Availability at the time of testing only; not historical uptime |
| Main robots.txt | HTTP 200, public crawl allowed, sitemap declared, compare and API disallowed | Does not establish Google indexing status |
| Main sitemap | 137 unique URLs; all 137 returned HTTP 200 | One crawl; redirects followed by the HTTP client |
| Sitemap canonicals | Exactly one per page, matching the requested URL after trailing slash normalisation | Google-selected canonicals still need Search Console |
| Sitemap index directives | No noindex directives found in the captured page metadata | Does not establish actual indexing |
| Additional internal anchor destinations | 12 additional same-origin destinations; none returned 404/410/5xx; no transport failures | No JavaScript-generated, authenticated or external link crawl |
| Metadata | Four duplicate-title groups, three duplicate-description groups | Shared titles alone do not prove products should be merged |
| Article titles | Two articles return literal `%%title%%` | Confirmed rendered metadata; source selection is in `resolveKcArticleSeo` |
| Server-rendered structured data | JSON parsed in captured schema blocks; no JSON parsing failures identified | Not a Google rich-result eligibility check or a check of every field |
| Cache observations | 22 HIT, 114 MISS, 1 STALE among sitemap requests | Mixed static/dynamic routes; these counts do not prove cache configuration is inappropriate |
| Public request timings | Initial homepage request reached headers in 1.174 seconds from this review environment | Includes DNS, TLS and network latency; not isolated origin processing or a mobile benchmark |
| Mobile Core Web Vitals | Follow-up PageSpeed web report confirms origin-level assessment Failed: LCP 3.5 s, INP 139 ms, CLS 0 | Origin-level rolling data; see `WEBSITE_BASELINE_AND_TARGETS.md` and saved screenshot |
| Mobile lab performance | PageSpeed Performance 89, Accessibility 97, Best Practices 92, SEO 92 | One initial homepage run; repeat medians and after results pending |
| Homepage console diagnostics | Five records per device in the completed Lighthouse report: four CSP/fetch diagnostics for two Meta-initiated destinations, one script-insertion exception | All captured entries reviewed; interactive full-site coverage remains pending |
| Security | Code includes Turnstile checks and process-local route rate limiting | Production configuration, historical URLs, logs and incident status not verified |
| Tracking | Source includes lead, telephone and WhatsApp events; shop includes confirmed-purchase handling and cross-domain product canonicals | Does not prove event delivery, deduplication, account configuration or attribution |

Google distinguishes lab diagnostics from real-user data, which uses the previous 28 days: [PageSpeed documentation](https://developers.google.com/speed/docs/insights/v5/about). Targets at the 75th percentile are LCP ≤2.5 seconds, INP ≤200 milliseconds and CLS ≤0.1: [Web Vitals](https://web.dev/articles/vitals). These are acceptance targets, not observed PRAG results.

Follow-up evidence: [before / target / after register](WEBSITE_BASELINE_AND_TARGETS.md). The public PageSpeed web interface completed successfully despite the API quota response. That register supersedes the initial unavailable-score status and documents exact scope, console findings and remaining coverage.

## Local implementation

These changes require review and deployment before live results can be measured.

| Change | Evidence and intended result | Verification |
| --- | --- | --- |
| Hero uses one picture with mobile source and Next Image fallback | Existing component preloaded two CSS-hidden image variants; browser now selects the applicable source | Render regression checks one image, mobile source, eager loading and high fetch priority; live network/visual comparison pending |
| Solution text darkened | Existing #787878 gives 4.23:1 on #fafafa and 4.42:1 on white; #666666 gives 5.50:1 and 5.74:1 respectively | WCAG luminance formula calculation; full-page accessibility audit pending |
| Calculator text and button labels | Unit text contrast increases from 2.56:1 to 7.73:1 on white; result labels now use white; quantity buttons include appliance names | Source inspection and contrast calculation; keyboard/screen-reader checks pending |
| Article metadata fallback | Unresolved CMS template strings now fall through to valid editorial metadata or article text | Regression checks placeholder fallback and valid override precedence |
| Twelve static page descriptions | Routes with no local description inherited the homepage summary | Added route-specific summaries without changing URLs or canonical policy |
| Structured-data serialisation | Literal less-than characters are escaped when writing JSON into HTML | Regression checks text round-trip and one intact script element; no claim of an observed exploit |

Product pairs requiring a catalogue decision before consolidation: the 3KW/24V hybrid inverter, 10KVA relay stabilizer (95–270V), and 15KVA relay stabilizer (45–280V), each with a second `-2` URL. Compare SKU, specifications, pricing, availability and orders before choosing whether to distinguish or consolidate them. If consolidated, use an approved permanent redirect and update links and the sitemap; preserve order history.

Other repeated product summaries: two solar panels share the same description, and the two 10KVA product entries share a description containing encoded nonbreaking spaces. Review against the actual product records, then publish accurate distinguishing summaries. Do not invent specifications.

## Local validation results

- Production build passed, including TypeScript and generation of 55 static pages. The build reports the framework's middleware-to-proxy deprecation notice; schedule the migration separately with redirect regression coverage.
- All four regression tests passed: template fallback, valid metadata precedence, JSON-LD text preservation, and one-image hero rendering. Run `node --test scripts/website-review.test.mjs`.
- ESLint on the changed source and test files reports no errors and one unused-variable warning in the contact page.
- Repository-wide `npm run lint` remains blocked by nine findings in untouched files: state updates inside effects in `CategoryProductsGrid` and `CountUp`, two missing list keys in `CompareView`, and five explicit `any` annotations in `lib/redirects.ts`. These are additional maintenance tasks; do not describe the repository-wide lint check as passing.
- `git diff --check` passed. Browser visual checks, real network asset selection, production after-metrics, form delivery and conversion-platform verification remain pending.

## Full work programme

Day numbers below are relative to the agreed start. The initial review is due within five working days; implementation targets are within 30 calendar days where feasible. Assign named owners at kickoff. The website developer owns code work; platform owners provide access; the Meta specialist validates campaign measurement.

| Workstream | Action and evidence required | Target | Acceptance evidence / dependency |
| --- | --- | --- | --- |
| Mobile loading and failed CWV report | Obtain dated URL-level and origin-level mobile reports; run three comparable lab tests per representative template and key landing page; retain median and individual runs | Working days 1–5 baseline; days 6–20 tuning | Same URLs, devices, throttling, regions and consent states; report LCP, CLS, lab TBT and field INP separately |
| Server response | Measure cold/warm request TTFB across regions, cache headers and upstream durations; inspect hosting/backend logs | Days 1–10 investigation; 11–20 changes | Evidence identifies network, edge, application and upstream contribution; preserve ISR and revalidation |
| Caching, unused JS and blocking resources | Capture bundle/coverage and network traces; verify hero requests, resource sizes, fonts, consent and third-party cost | Days 6–20 | Reduced unnecessary transfers with equivalent UI; no indiscriminate removal or delay of campaign tags |
| Historical URLs and redirects | Re-run curated manifest including patterns, slash variants and host normalisation; record each hop and final canonical status | Days 1–10 | Approved destinations, no loops, unnecessary chains or broken final targets; current sitemap crawl does not close this item |
| Sitemaps, indexing and links | Compare sitemap against live inventory; inspect Search Console coverage, selected canonicals and crawl status; audit external and dynamically generated links | Working days 1–5; follow-up days 6–20 | All sitemap entries indexable and canonical; document intentionally excluded pages and Google processing dependencies |
| Product metadata and structured data | Resolve duplicate record decisions; verify price/currency/stock/SKU against source; run representative Product/Offer rich-result checks | Days 6–20 | Accurate visible and structured values; validated rendered schema; no fabricated reviews or ratings |
| Main/shop duplication | Compare matching product/category content and cross-domain canonicals; check shop sitemap and Search Console selected canonical | Days 1–10 | Consistent canonical destinations; preserve checkout and product usability. Canonicals are signals, not a guarantee of Google's choice |
| Browser diagnostics and functionality | Capture reproducible console and failed-network diagnostics on mobile/desktop, with consent accepted/rejected and key user journeys | Days 1–10; fixes by day 20 | Diagnose each affected URL and stack; distinguish application, extension and third-party messages; retest forms with controlled test destinations |
| Accessibility | Automated scan plus keyboard, focus, screen reader, zoom, link purpose and contrast checks on templates/forms | Days 6–20 | Document applicable WCAG criteria and manual evidence; targeted contrast changes do not establish whole-site conformance |
| Historical suspicious URLs and security | Obtain exact URLs/dates; examine Search Console Security Issues/Manual Actions, CMS users/plugins, hosting logs, updates, backups and restore checks | Triage days 1–5; verified actions by day 20; urgent confirmed risks prioritised | Establish present/historical behaviour before drawing conclusions; no present compromise or absence of compromise inferred from URL names |
| Form protection and rate limiting | Verify production protection configuration without copying values; review trusted proxy handling and multi-instance deployment; evaluate shared rate-limit storage | Days 6–15 | Current limiter is process-local; assess distributed enforcement using deployment evidence; avoid changing availability policy without validation |
| GA4 and GTM | Inventory tag ownership, production feature mode, direct-vs-GTM delivery and consent; validate events in debug tools and destination reports | Days 1–10 map; days 11–20 agreed changes | Account access and Meta specialist coordination; one intentional event per action, no personal form data in events |
| Enquiries and assessments | Test accepted submission, rejected/failed submission, retry and double-click paths using test delivery endpoints | Days 11–20 | Leads only on accepted submissions; distinguish form types and assessment requests; no unintended real enquiry mail |
| WhatsApp and telephone | Exercise header, footer, widgets, calculator and landing pages; verify destination receipt and event counts | Days 11–20 | Count initiation as a click, not a completed call/chat; confirm legacy production mode delivers intended events |
| Online transactions | Use payment test mode to cover confirmed purchase, failure/cancellation, refresh, deduplication and transaction values; verify cross-domain attribution | Days 11–25 | Shop and analytics access, controlled test orders and Meta specialist; one purchase per confirmed order with correct currency/value |
| Campaign protection | Record active landing pages, IDs privately, events, UTM/click-ID handling, consent and attribution; stage changes and agree rollback | Before any tracking/landing deployment | Specialist comparison before/after; keep secrets and customer data out of reports |
| Deployment and after metrics | Deploy reviewed changes with rollback; repeat baseline and complete journey checks | Days 21–30 | Code completion, deployment, verification and field-data observation recorded separately |
| Monthly reporting and uptime | Establish monitoring scope, external probes/alerts, report period and recipients; record outages and maintenance | First template now; first report after agreed period | Report uptime only from actual monitoring coverage; separate third-party incidents and excluded maintenance |

## Completion rules

- Do not mark an item resolved solely because its code exists. Record deployment and verification separately.
- Live baseline collection does not run JavaScript and cannot close browser diagnostics, conversion tracking, security-history or accessibility workstreams.
- Original audit examples and platform access are outstanding. Use invitations or approved access channels; never request credentials in chat or email.
- Maintain a change log and rollback reference for each release. No campaign configuration changes have been made during this review.
- Final field evidence can extend beyond day 30 because CrUX uses a rolling window; report available lab and technical improvements within the implementation window.

Google's canonical guidance: [Consolidating duplicate URLs](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls).
