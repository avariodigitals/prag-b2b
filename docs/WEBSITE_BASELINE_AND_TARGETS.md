# PRAG website: before measurements, targets and proof

Baseline captured on 20 December 2026 at 23:27 GMT+1 (22:27 UTC). These measurements describe the live homepage before deployment of this workspace's changes. They are not measurements of the historical website on the date of the original third-party assessment.

Public report: [Google PageSpeed, mobile](https://pagespeed.web.dev/analysis/https-www-prag-global/oeryn278qcie3v7d61uiil?form_factor=mobile), [desktop](https://pagespeed.web.dev/analysis/https-www-prag-global/oeryn278qcie3v7d61uiil?form_factor=desktop).

## Before / target / after register

Targets are proposed engineering acceptance goals, not achieved scores or guarantees. The immediate target is a mobile median of at least 90; 95 is a stretch goal. No deployed after measurements exist yet.

| Metric | Before: measured live | Aim | After deployment |
| --- | --- | --- | --- |
| Mobile Lighthouse Performance | **89/100** | ≥90 median of three comparable runs; stretch ≥95 | Pending |
| Desktop Lighthouse Performance | **100/100** | Maintain ≥95 median; avoid regression from this baseline | Pending |
| Accessibility, mobile and desktop | **97/100** | 100 for automated checks plus documented manual checks | Pending |
| Best Practices, mobile and desktop | **92/100** | 100; resolve captured console/DevTools findings | Pending |
| SEO, mobile and desktop | **92/100** | 100 for Lighthouse checks; wider SEO audit remains separate | Pending |
| Mobile lab FCP | **1,051 ms** (displayed 1.1 s) | ≤1,800 ms | Pending |
| Mobile lab LCP | **1,951 ms** (displayed 2.0 s) | ≤2,500 ms; stretch ≤2,000 ms | Pending |
| Mobile lab Total Blocking Time | **402 ms** (displayed 400 ms) | ≤200 ms | Pending |
| Mobile lab CLS | **0** | Maintain ≤0.1, preferably 0 | Pending |
| Mobile lab Speed Index | **1,670 ms** (displayed 1.7 s) | Maintain ≤3,400 ms | Pending |
| Mobile real-user Core Web Vitals | **Failed** | Pass with sufficient post-change field data | Pending: rolling field window |
| Mobile real-user LCP, origin p75 | **3.5 s** | ≤2.5 s | Pending |
| Mobile real-user INP, origin p75 | **139 ms** | Maintain ≤200 ms | Pending |
| Mobile real-user CLS, origin p75 | **0** | Maintain ≤0.1 | Pending |
| Mobile real-user FCP, origin p75 | **3.0 s** | ≤1.8 s | Pending |
| Mobile real-user TTFB, origin p75 | **1.8 s** | ≤0.8 s | Pending |
| Homepage browser console records in the audit | **5 per device load** | 0 unresolved errors on the tested journeys; track third-party findings explicitly | Pending |
| Homepage contrast elements flagged | **15 per device audit** | 0 failing elements in repeated automated and manual checks | Pending |
| Generic visible link descriptions | **3** (`Learn more`) | 0 generic links in this audit | Pending |
| Estimated unused JavaScript | **230 KiB** mobile | Reduce measured avoidable work; agree tag changes with campaign owner | Pending |
| Render-blocking estimate | **80 ms** mobile | Reduce critical-path delay where measured; no unstyled first render | Pending |
| Cache-lifetime estimated savings | **308 KiB** mobile | Address controllable resources; record third-party limitations | Pending |
| Long main-thread tasks | **7** mobile | Reduce long-task duration/count to meet TBT target | Pending |

## Supplemental owner-supplied PageSpeed run

On 22 December, the owner supplied `evidence/2026-12-22-owner-submitted/PRAG-Website-Technical-Audit-Findings.pdf`. It records a separate PageSpeed run from **20 December at 18:35 WAT**, while the archived public report above was captured at **23:27 WAT**. The owner-supplied run reports mobile/desktop Performance **97/99**, Accessibility **97/97**, Best Practices **92/92**, SEO **92/92**; mobile lab FCP **1.1 s**, LCP **2.4 s**, TBT **90 ms**, CLS **0**, Speed Index **2.8 s**; desktop FCP **0.3 s**, LCP **0.6 s**, TBT **120 ms**, CLS **0**, Speed Index **0.3 s**. Its origin-level field values match the archived field record: mobile LCP **3.5 s**, INP **139 ms**, CLS **0**, FCP **3.0 s**, TTFB **1.8 s**, assessment Failed; desktop LCP **2.1 s**, INP **48 ms**, CLS **0.01**, FCP **2.0 s**, TTFB **1.2 s**, assessment Passed.

These are distinct runs with the same reported field-data scope. Both are retained. The variance in lab Performance, LCP, TBT, Speed Index and the related diagnostics is not attributed to any site change or cause. Targets and the later-run baseline above remain unchanged; use a new comparable repeat set to establish a fresh release baseline and after result. The supplied PDF lists **232 KiB** estimated unused JavaScript on mobile and **230 KiB** on desktop, **160 ms** render-blocking estimate on mobile, and four long tasks. The later archived run has its own diagnostics; these should not be added together.

Google's thresholds and distinction between lab and field measurements: [PageSpeed documentation](https://developers.google.com/speed/docs/insights/v5/about). The stretch score and acceptance goals above are project targets; scores are not proof of full accessibility, security, indexing or correct conversion attribution.

## Browser console evidence

The completed PageSpeed report includes browser-captured console diagnostics from its initial homepage loads in HeadlessChromium. All **five entries in each of those two loads** were reviewed. This is not a claim that every console error on every website page, device, consent choice or user interaction has been checked. A separate interactive console sweep remains outstanding.

| Record | Captured observation | Interpretation boundary | Planned action / closure evidence |
| --- | --- | --- | --- |
| C1 | CSP `connect-src` blocked a request to `bded8a3c6ae-1-1053047382554.us-central1.run.app/events`, initiated from Meta's configuration script | Shows a blocked request; does not establish endpoint ownership or conversion loss | Meta specialist validates whether this endpoint is intended; then review narrowly scoped configuration and verify event receipt |
| C2 | CSP `connect-src` blocked a request to `mpc-pilot-3-s6uit34pua-ew.a.run.app/events`, initiated from the same provider script | Same boundary as C1 | Same validation; do not allow all Cloud Run hosts or disable CSP |
| C3 | Fetch API refusal for the endpoint in C1 | Additional diagnostic for the same blocked connection, not a separate root cause | Close with C1 and re-run the browser audit |
| C4 | Fetch API refusal for the endpoint in C2 | Additional diagnostic for the same blocked connection | Close with C2 and re-run the browser audit |
| C5 | `SyntaxError: Failed to execute 'appendChild' on 'Node': Unexpected token '<'`; stack includes the site's Next.js script loader chunk | A script-insertion exception is captured; the originating configured snippet has not yet been identified | Reproduce with interactive DevTools, inspect script configuration privately, identify the exact integration, correct handling and verify loading and campaign behaviour |

The audit also records two CSP issues in Chrome's Issues panel corresponding to C1/C2. Four console messages therefore concern two blocked destinations; five messages do not imply five distinct root causes. No security incident or attribution fault is inferred.

## Accessibility and link evidence

The 15 contrast elements are: five Power Issues copy elements, one Solutions introduction, three Solutions card copy elements, and six Knowledge Center preview elements (three read-time labels and three summaries). Lighthouse reports #787878 against white or #fafafa at approximately 4.41:1 or 4.22:1. The local Solutions change covers four of these elements; the remaining eleven need matching changes and browser retesting. The calculator work is a separate improvement and does not close these homepage items.

Implementation follow-up on 21 December: the remaining Problems and Knowledge Center text classes have now been changed to #666666 locally. All fifteen recorded elements are covered by the source changes; this does not replace a deployed after scan. The three generic solution links now use visible `Explore [name] Solutions` labels when their configured label is empty or `Learn more`. Other descriptive configured labels are preserved.

The three generic links lead to `/solutions/residential`, `/solutions/commercial` and `/solutions/industrial`. Their existing accessible names include context, but the SEO audit still flags their **visible** `Learn more` text. Use visible labels such as `Explore Residential Solutions`, retaining valid editorial overrides where descriptive.

An additional manual-review flag shows the same `Get a Free Power Assessment` text pointing to `/free-power-assessment` in the hero and `/power-calculator` in the footer. This audit has score 1 and is a manual-review item, not a failed accessibility score. Verify the intended visitor journey, then align the label with its destination.

## Coverage: what has and has not been tested

| Coverage | Console / performance evidence | Status |
| --- | --- | --- |
| Homepage, mobile initial load | Completed PageSpeed Lighthouse run and recorded console diagnostics | Captured: one run |
| Homepage, desktop initial load | Completed PageSpeed Lighthouse run and recorded console diagnostics | Captured: one run |
| Homepage, real-user mobile | Origin-level CrUX values shown by PageSpeed; URL-level control unavailable | Captured; not homepage-only data |
| Three-run median per device | Additional repeat runs not captured | Pending; single-run result must not be labelled a median |
| Interactive homepage console and navigation | Native automation was interrupted and browser attachment requires an app update | Pending |
| Consent accepted / rejected / later changed | Separate browser journeys not exercised | Pending |
| Product listing, category and detail | HTTP/SEO crawl exists; no interactive console sweep | Pending |
| Main form pages and assessment flows | Source review only; no submitted test enquiries | Pending |
| Power calculator / WhatsApp widget / mobile menus | Source review only; no complete interactive browser evidence | Pending |
| Shop, cart, checkout and confirmed/failed order | Limited source review; no browser test-order journey | Pending |
| Other sitemap pages and campaign landing pages | HTTP crawl does not prove console behaviour | Pending |

## Reproduction and evidence files

- `evidence/2026-12-20-pagespeed/mobile-lighthouse.json`: archived scores, exact metrics, run configuration, environment and selected audit findings.
- `evidence/2026-12-20-pagespeed/desktop-lighthouse.json`: matching desktop evidence.
- `evidence/2026-12-20-pagespeed/mobile-pagespeed.jpg`: screenshot of the public report, including origin field metrics and mobile category scores.
- `evidence/2026-12-20-pagespeed/mobile-page.jpg` and `desktop-page.jpg`: page screenshots generated by Lighthouse.
- `evidence/2026-12-20-pagespeed/field-mobile.json`: transcribed values from the visible public report, with scope and provenance.
- `evidence/2026-12-20-pagespeed/SHA256SUMS`: integrity checksums of the baseline artifacts. These detect subsequent file changes; they are not independent certification.

The archive is produced from the completed public report's embedded data using `scripts/archive-pagespeed-report.py`. URL query strings/fragments and public pixel identifiers are omitted. Private browser state, cookies, customer information and credentials are not archived.

Mobile configuration: Lighthouse **13.8.0**, emulated **Moto G Power**, viewport **412×823**, simulated Slow 4G, CPU multiplier **1.2**, initial single-page load. Preserve the archived configuration rather than assuming future PageSpeed defaults match. The lab collection's consent/storage configuration is not treated as a verified accepted/rejected-consent test. Host hardware/network and third-party execution can vary.

For after measurements, record deployment reference, UTC timestamp, identical URL/settings, consent state, three runs per device and the median. Keep this baseline unchanged, create a separate dated after directory, and compare both all-run values and the median. Evaluate real-user origin data separately over the rolling 28-day window; do not label lab TBT as field INP or lab server-response time as real-user TTFB.
