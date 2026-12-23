# Item 3 — mobile performance and cache diagnostics

Date: 21 December 2026. State: **baseline and resource ownership documented; hero improvement local; remaining tuning and post-release proof open**.

## Additional preview measurements supplied on 23 December 2026

The user reported local mobile LCP of **4.37 s** on the main site, with the first hero heading line (`span.block.text-center.md:text-left.mb-1.md:mb-2`) as the LCP element, and **3.49 s** on the shop. These are useful before readings for the reported preview sessions. The browser/device, cache, network throttle, consent state, deployment URL and repeat count were not recorded, so these values are kept separate from the archived Lighthouse run and are not treated as comparable lab or field data.

| Surface | Before: user-reported local mobile LCP | Engineering aim | After |
| --- | ---: | ---: | --- |
| Main preview | **4.37 s**, hero heading span | ≤2.5 s in repeatable mobile lab runs; report the median of three runs | Pending fresh browser measurements |
| Shop preview | **3.49 s**, element not supplied | ≤2.5 s in repeatable mobile lab runs; report the median of three runs | Pending fresh browser measurements |

The initially supplied preview address was identical for both labels, so it could not identify each project at that stage. The owner later supplied a distinct shop preview URL and screenshot (see follow-up below). Direct browser access to the preview is unavailable in this session, so the new console result and LCP are owner-reported measurements.

### Shop preview Lighthouse follow-up (owner screenshot)

The owner subsequently supplied the distinct shop URL `prag-8t3ss0qtg-avario-digitals.vercel.app`, reported no console errors, and shared a Lighthouse screenshot captured 23 December 2026 at 20:44 WAT. The screenshot shows Performance **98**, Accessibility **96**, Best Practices **96**, and SEO **69**. The owner reports LCP **0.4 s** for this run. Record the console and LCP as owner-reported; the LCP is a single preview reading, with no comparable run setup or repeat median provided.

The visible failing SEO audit is “Page is blocked from indexing.” Vercel documents that it adds `X-Robots-Tag: noindex` to preview deployment responses by default. The shop source has no root noindex directive: `app/robots.ts` allows `/`, and `app/layout.tsx` sets the canonical to `https://shop.prag.global`. This makes the Lighthouse flag specific to the generated preview host. Keep the preview excluded from indexing; assess public-site indexing on `https://shop.prag.global` instead. This preview SEO score does not establish the production custom domain's indexing status.

Source: [Vercel deployment indexing guidance](https://vercel.com/docs/deployments/environments). Production response-header and Search Console verification remain separate checks.

### Main preview Lighthouse and console follow-up (owner screenshots and paste)

The owner supplied a main preview Lighthouse screen showing Performance **57**, Accessibility **94**, Best Practices **73**, and SEO **69**. A separate local metrics view reports LCP **0.79 s** on the hero background image, CLS **0**, and no INP value because no interaction was measured. The score view does not include FCP, Speed Index or TBT, so the available evidence does not isolate the metric driving the Performance score. The local LCP trace is good; it does not by itself establish the Lighthouse performance result.

The console paste shows duplicate `style-src`, `img-src`, `font-src`, `connect-src`, and `frame-src` directives in the generated CSP; blocked script requests from existing GTM tags; blocked Google Ads and Meta reporting connections; a blocked WhatsApp icon image; and fetch rejections following blocked requests. It also includes unused-preload warnings. The source policy has been consolidated to one entry per directive. Specific observed script, image, Google Ads, and Meta destinations have been added, including the currently configured Intercom requirements. No broad Cloud Run wildcard was added. Build output confirms one CSP header with 11 unique directives.

The owner then supplied a console paste from deployment `6f6c01f` and a Lighthouse score of Performance **59**, Accessibility **94**, Best Practices **73**, SEO **69**. The console records blocked requests to the Intercom realtime websocket, Factors API, Fastbase loader, and Whoisvisiting image endpoint. These four observed destinations were added to the matching CSP directives in commit `0716eb4`.

The owner supplied a later console paste from the preview. Its policy text includes the four destinations from `0716eb4`; the newly visible blocks are the Meta CAPI client bundle requested from jsDelivr and unpkg by GTM, plus the OpenAI Ads Measurement Pixel configuration and event requests. CSP now allows the Meta package paths only and adds the exact OpenAI hosts in the directives listed by [OpenAI's Measurement Pixel CSP guidance](https://developers.openai.com/ads/measurement-pixel#configure-a-content-security-policy). The OpenAI requests are part of a currently loaded GTM pixel; this change enables its existing browser tracking requests. No pixel IDs or request values are recorded here.

Lighthouse displays an IndexedDB stored-data warning during the Performance 59 run. The owner also reports local LCP **0.79 s** and CLS **0**, with INP unmeasured. The available screenshot does not include FCP, Speed Index, or TBT, so it does not identify which scored metric is limiting Performance. A clean incognito run and a fresh deployed console check are still required to verify the new CSP and compare scores. No post-change console clearance or improved Performance score is claimed.

### Preview tracking and hero follow-up

The owner then supplied a live-metrics capture from the `pixelright` Vercel preview: local LCP **4.34 s** on the homepage hero image, CLS **0.00**, and INP **80 ms**. Its console paste contains a Factors API **429** for the visitor-properties request and Meta Pixel messages stating that preview traffic is not permitted for the configured pixels. These are responses from third-party tags; they are not CSP blocks. Their capture does not establish why Factors returned 429 or whether the same response occurs on the production domain.

Preview-only marketing integrations and admin-injected scripts are now disabled by default to prevent Vercel preview traffic from reaching production marketing destinations. An explicit `NEXT_PUBLIC_MARKETING_PREVIEW_ENABLED=true` opt-in is available for controlled preview tracking. The production path is unchanged. The homepage now emits separate desktop/mobile hero image preloads with matching media conditions and responsive image candidates. These source changes require a deployment and a repeat browser measurement before any LCP or console improvement is reported.

The owner later supplied a mobile Lighthouse report from a separate preview URL: Performance **89**, Accessibility **94**, Best Practices **77**, SEO **69**; FCP **2.3 s**, LCP **3.3 s**, TBT **20 ms**, CLS **0**, Speed Index **2.4 s**. The LCP remains above the **2.5 s** good threshold. Lighthouse lists unused preconnects to the content origin and Google Tag Manager, a **919 ms** stylesheet request in a **1,374 ms** maximum critical path, an estimated **68 KiB** cache saving for the TermsFeed consent script, **12 KiB** legacy JavaScript and **50 KiB** unused JavaScript. These results do not isolate whether the hero image transfer or stylesheet latency dominates the LCP. The preview-only preconnect hints are now removed. The homepage is wrapped in a main landmark, and the closed mobile menu is inert while hidden. A matched rerun is required to verify those changes and diagnose the remaining LCP delay.

### Changes prepared for the next preview measurement

- Both frontend CSPs now add Vercel Toolbar and feedback origins only for `VERCEL_ENV=preview`; production policies retain their existing sources. The full preview-only sources match the documented Vercel Toolbar CSP requirements.
- The shop hero product images use Next Image quality 75 instead of 85 to reduce transfer size while preserving responsive optimization. This is a source-level change, not a proven LCP reduction.
- Signed-out wishlist reads now return `{items: [], authenticated: false}` with HTTP 200. The browser's normal empty-wishlist check no longer receives an expected 401; POST writes still require authentication.

Both updated branches built successfully with Webpack. Preview deployment status is successful. Browser-console, response-header, visual and matched before/after LCP measurements remain pending direct access to the correct, separate preview URLs.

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
