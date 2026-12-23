# PRAG complaint: implementation and verification status

Status reviewed: 23 December 2026. The owner-supplied audit is dated 21 December and cites a 20 December 18:35 WAT PageSpeed run; the separately archived public report was captured at 23:27 WAT. See the comparison and scope notes in [the before/target/after register](WEBSITE_BASELINE_AND_TARGETS.md#supplemental-owner-supplied-pagespeed-run). This status describes work performed in this session, not an independently verified inventory of releases made by others.

The complaint is **partially addressed**, with several improvements implemented locally. The user confirmed that none of these changes has been deployed and instructed that work proceed one item at a time. **Do not deploy or publish tracking/campaign changes during this work.** Production after measurements remain pending. No complaint category is closed end to end.

Item 1: [script embed handling](ITEM_01_SCRIPT_LOADING.md) is implemented on both frontends and verified with regression tests, both production builds and an isolated browser before/after fixture. Live console clearance and the separate CSP connection messages remain open.

Item 2: [tracking delivery and saved consent](ITEM_02_TRACKING_DELIVERY.md) is implemented locally with 54 passing regression tests. Production activation and platform receipt are still pending. The shop stream is now verified and displays inactive collection over the last 48 hours; this is separate from the corporate property findings.

Further serial records: [performance diagnostics](ITEM_03_PERFORMANCE_DIAGNOSTICS.md), [SEO and redirects](ITEM_04_SEO_AND_REDIRECTS.md), [accessibility](ITEM_05_ACCESSIBILITY.md), and [security/backlink/dependency review](ITEM_06_SECURITY_AND_DEPENDENCIES.md).

Final local validation on 23 December: the 67 corporate regression tests pass; the shop's query-redaction regression test passes; Admin's production build passes. The shop production build passes with `npm run build -- --webpack`; the default Turbopack build cannot bind its CSS worker port in this environment. Changes remain undeployed.

Tracking follow-up on 21 December: [access and activation record](TRACKING_ACCESS_AND_ACTIVATION.md). Form classification and the shop's persisted paid-state handling are now implemented locally with additional tests. Public central provider settings are enabled, while corporate HTML still renders legacy loaders. Account receipt and rollout verification remain pending. The Meta specialist is not required for code implementation; account access and campaign-owner confirmation can be supplied by any authorised PRAG owner.

| Requested item | Work completed / evidence | Current status and remaining work |
| --- | --- | --- |
| Real-world mobile loading | Owner PDF records Performance 97 and lab LCP 2.4 s at 18:35 WAT; later archived report records 89 and lab LCP 2.0 s at 23:27 WAT. Both report origin field LCP 3.5 s | The two lab runs are retained separately and their variance is unexplained. Responsive hero source change is local; browser asset/visual checks, deployment and comparable after measurements pending |
| Failed mobile Core Web Vitals | Confirmed origin assessment Failed; INP 139 ms, CLS 0. Recorded before/target/after register | Measured, not resolved; field LCP target ≤2.5 s and post-change field verification pending |
| Server response | Recorded origin real-user TTFB 1.8 s; target ≤0.8 s | Investigation open; hosting/upstream timing analysis and measured corrective work pending |
| Caching | Attributed all listed cache-lifetime findings to third-party resources; fresh public requests show edge HIT/STALE states | Ownership documented; vendor loading and representative hosting/cache-miss checks remain open |
| Unused JavaScript / blocking resources | Owner PDF: 232 KiB mobile/230 KiB desktop unused-JS estimate, 90 ms mobile TBT, 160 ms render-blocking estimate, four long tasks. Later archived run has distinct measurements; see baseline register | Estimates are run-specific and are not combined. Local code and dependency changes are not a measured after result; bundle/third-party investigation and campaign-safe optimisation remain open |
| Historical URLs / redirects | Live manifest check: 320/320 redirect variants one hop to expected HTTP 200; 24/24 retired variants HTTP 410. The PDF's `/inverter/` and `/stabilizers/` examples each resolve in one hop to relevant product pages. The pasted Ahrefs target `/browse-dating-sites-without-signing-up/` now has a precise local 410 rule | Middleware test passes both slash forms and query variants. No catch-all added. Live response, dynamic/history/host coverage and deployed after check pending |
| Sitemaps / broken links | All 137 sitemap URLs returned HTTP 200; 12 additional internal destinations had no broken final response in the crawl | Verified within crawl scope; external/JS-generated links and inventory completeness still pending |
| Indexing | www Search Console shows 140 indexed and 1,095 excluded; exclusion categories recorded in account review | Category evidence captured; individual URLs and Google-selected canonicals still need reconciliation |
| Canonical URLs | Current sitemap pages each had one matching canonical after slash normalisation | Verified for captured pages; Search Console and remaining cross-domain examples pending |
| Metadata | Implemented template-placeholder fallback for article SEO and distinct descriptions for twelve static routes; documented duplicate groups | Partial local implementation; deployment, rendered after crawl and product record decisions pending |
| Product structured data | Reviewed generation and captured parseable JSON; implemented safe less-than escaping in JSON-LD serialisation | Partial local implementation; product field accuracy and rich-result validation pending |
| Main website / shop duplication | Compared all 49 paths: 33 matching and 16 differing canonicals; the first 9 transport timeouts were retried and all 9 then returned HTTP 200 with differing canonicals | Local category-policy alignment tested; deployed comparison, Google-selected canonicals and catalogue decisions pending |
| Browser console | Script embed handling fixed locally on both sites; isolated browser fixture reproduces the before exception and passes the new path. The newly supplied shop console has one Vercel preview-feedback CSP block and two signed-out wishlist 401 responses | Preview-only Vercel CSP allowances and an empty signed-out wishlist response are now committed to the `pixelright` branches. The preview deployments report success; the user-supplied URL is identical for shop and main, so the correct deployment mapping and live console recheck remain pending. No production push |
| Colour contrast | Local text colours updated in Problems, Solutions and Knowledge Center to cover the fifteen recorded homepage elements; calculator accessibility improved separately | Implemented locally for the recorded elements; deployed scan and manual/browser retesting pending |
| Link descriptions | Generic solution labels now include their solution names in visible text; descriptive editorial labels retained | Implemented locally for the three generic links; deployed verification pending; footer calculator label aligned locally |
| Historical suspicious URLs / security concerns | User-provided Ahrefs row identifies the source page and dating-related target URL. The target is now marked retired locally with HTTP 410 semantics | See Item 6. Production response and later index/backlink refresh remain to be verified. No broad redirect or compromise conclusion is made |
| GA4 / conversion implementation | Both streams identified; bounded readiness queues and saved category consent implemented and tested locally | Production activation, actual receipt, reporting dimensions and ownership reconciliation pending |
| Enquiry / power assessment events | Existing accepted-submission hooks classified and tested as one segmented lead event | Implemented locally; controlled browser journeys and platform receipt pending |
| WhatsApp / telephone events | Source hooks reviewed | Open; browser click coverage and destination event counts pending |
| Online transaction events | Persisted paid-state checks and payment mismatch/pending cases tested; ready-destination check added before browser deduplication | Implemented locally; test-mode browser checkout, refresh, attribution and platform receipt pending |
| Meta specialist coordination | No campaign configuration changes made; actual asset references compared privately | Named specialist not required; authorised PRAG owner can confirm asset access and campaign mapping |
| Before-and-after proof | Saved mobile/desktop baseline data, screenshot, checksums, settings and targets. User supplied new local preview LCP readings: main 4.37 s (hero heading span), shop 3.49 s | New before readings documented separately; changes are on preview branches. Comparable three-run mobile after medians and console screenshots remain pending direct access to the correct preview deployments |
| Monthly maintenance report | Created report template and measurement fields | Template ready; recurring reporting, uptime monitoring and first measured reporting period not established |

## Six local improvements and their checks

1. Responsive hero image selection: render regression checks one Next Image with a mobile source, eager loading and high fetch priority. No claimed live speed gain yet.
2. Solutions text contrast: #666666 replaces #787878, calculated at 5.50:1 on #fafafa and 5.74:1 on white. Browser after verification pending.
3. Calculator accessibility: stronger unit/result text contrast and appliance-specific quantity-button names. Manual keyboard/screen-reader verification pending.
4. Article SEO fallback: unresolved CMS placeholders fall through to valid metadata/article text; valid override precedence retained in tests.
5. Twelve static descriptions: added route-specific descriptions instead of inheriting the homepage summary. Production rendered verification pending.
6. JSON-LD serialisation: literal less-than characters escaped; regression verifies preserved text and an intact script element. This is not a fix for the separately captured script-insertion exception.

The latest 67-test corporate regression suite passes, as does the shop query-redaction test. Admin and main-site production builds pass. The shop build passes using Webpack; its default Turbopack builder is blocked by a local worker port permission error. Earlier repository-wide lint found nine findings in untouched files. These checks do not close live browser, tracking, production URL or field-performance workstreams.

## Next completion sequence

Finish browser reproduction and remaining accessible text/link work; identify the configured snippet behind the script exception; validate Meta endpoint ownership and campaign mapping with an authorised owner before any release affecting existing measurement; investigate run-specific TBT/TTFB and resource cost; finish the Ahrefs/history and product/cross-domain checks; validate controlled conversion journeys; then deploy only reviewed changes and repeat comparable measurements. Obtain platform evidence and catalogue decisions in parallel with code work. Do not request or copy credentials into these records.

Evidence and targets: [WEBSITE_BASELINE_AND_TARGETS.md](WEBSITE_BASELINE_AND_TARGETS.md). Detailed work programme: [WEBSITE_REVIEW_AND_ACTION_PLAN.md](WEBSITE_REVIEW_AND_ACTION_PLAN.md).
