# Item 3 — mobile performance and cache diagnostics

Date: 21 December 2026. State: **baseline and resource ownership documented; hero improvement local; remaining tuning and post-release proof open**.

The fixed before/target/after register remains [WEBSITE_BASELINE_AND_TARGETS.md](WEBSITE_BASELINE_AND_TARGETS.md): mobile Performance **89**, desktop **100**, origin mobile real-user LCP **3.5 seconds**, TTFB **1.8 seconds**, and failed field Core Web Vitals. No new production release has occurred. The samples below are additional investigation, not after measurements.

## What the archived mobile audit attributes

| Finding | Resource attribution in the captured run | Corrective path |
| --- | --- | --- |
| Estimated unused JS: approximately 230 KiB | Approximately **180.5 KiB third-party**, **49.1 KiB first-party** across the listed resources | Reconcile tag ownership, then measure equivalent journeys and bundle/coverage before removing or delaying work |
| Estimated cache-lifetime savings: approximately 308 KiB | Every listed resource is third-party: Meta scripts/configuration/beacon and TermsFeed loader/code | PRAG response headers cannot change these vendors' cache headers. Preserve consent functionality; evaluate loading/ownership and measure again |
| Render-blocking estimate: 80 ms | One first-party generated CSS file, approximately 19 KB transfer | Retain required first-paint styling. Investigate critical CSS/bundle scope with a comparable trace; do not remove stylesheet to chase the audit |
| Seven long tasks | Four attributed to Google/Meta scripts and three to first-party homepage/application code in the archived list | Prioritise measured script work and duplicated ownership; preserve intentional conversion capture |
| Hero image requests | Source previously emitted two image variants; local change emits one picture with a responsive source | Render regression passes. Browser selected-asset, visual and deployed LCP comparison remain pending |

Source: the immutable archived mobile Lighthouse artifact under `evidence/2026-12-20-pagespeed/`. These savings are audit estimates for its initial-load scenario, not bytes proven unnecessary for every later interaction. Moving script execution can move work rather than eliminate it.

## Additional public response samples

Three independent GETs were made for each public homepage, without cookies or authentication. All six returned HTTP 200 with no redirects.

| Homepage | Median time to first byte | Median response wait after connection/TLS setup | Edge-cache observations |
| --- | --- | --- | --- |
| Main | **0.741 s** | **0.388 s** | HIT, HIT, HIT |
| Shop | **0.722 s** | **0.408 s** | STALE, STALE, HIT |

The main samples range from **0.706 to 2.692 seconds** TTFB. This variability matters: a three-sample workstation median cannot establish the mobile real-user p75, isolate origin execution or demonstrate that the 1.8-second field baseline is resolved. The shop's STALE responses served HTTP 200; this is an observed cache state, not automatically a cache defect.

Both frontends already set the image-optimizer minimum cache lifetime to one day. Main content uses cached/ISR reads. Preserve those behaviours. Root-layout dynamic rendering and blanket public API caching are not proposed changes.

Evidence: `evidence/2026-12-21-performance/public-response-timings.json`. Reproduce with `python3 scripts/public-response-timings.py`; this performs read-only public GETs and records selected non-secret headers only.

## Next acceptance work

1. Verify the actual referenced tag/container ownership before activating the repaired snippets or migrated tracking.
2. Obtain the correct frontend hosting projects and inspect cache misses, regional timings and upstream durations. An authenticated CMS dashboard is not the frontend hosting project.
3. Complete local responsive browser checks and compare the production bundle, chat functionality, consent and conversion journeys before accepting script scheduling changes.
4. After a separately authorised release, run three comparable mobile and desktop PageSpeed tests. Target mobile median ≥90, TBT ≤200 ms and LCP ≤2.5 seconds; preserve the desktop result.
5. Track sufficient post-release real-user field data separately. Target origin p75 LCP ≤2.5 seconds and TTFB ≤0.8 seconds, while retaining INP ≤200 ms and CLS ≤0.1.

No vendor scripts were removed, no consent service was replaced, and no CSP connection destinations were added during this investigation. Browser and hosting evidence remain necessary before closing the performance complaint.
