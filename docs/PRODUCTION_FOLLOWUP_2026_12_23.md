# Production follow-up — 23 December 2026

The owner confirms promotion to production. Earlier preview measurements excluded production marketing tags and cannot establish production performance or conversion delivery.

## Captured baseline

Owner Lighthouse 13.5.0 mobile report: Performance 67, Accessibility 100, Best Practices 96, SEO 100; FCP 1.5 s, LCP 2.7 s, TBT 2,820 ms, CLS 0, Speed Index 1.8 s. IndexedDB warning is present. The report's expanded script table was inspected in Chrome: Google tags total 2,745 ms CPU, first-party resources 2,140 ms CPU, Meta 705 ms CPU, Intercom 484 ms CPU. These are CPU totals, not additive TBT contributions.

An independent fresh-profile Lighthouse 12.8.2 audit gives a distinct result: Performance 59, Accessibility 100, Best Practices 75, SEO 100; FCP 1.5 s, LCP 2.9 s, TBT 1,200 ms, CLS 0.137, Speed Index 7.0 s. Its layout-shift audit identifies the promotional dialog. It also finds Factors 429 responses, Meta form-transport CSP blocks and a LinkedIn image CSP block. Sanitized metrics are in `evidence/2026-12-23-production/clean-profile-baseline.json`. Different Lighthouse versions and sessions must not be combined into an improvement claim.

## Concrete changes in this patch

- Permit the observed Meta `/tr/` form transport, Meta diagnostic images, and LinkedIn `/px/` images in their matching CSP directives. This does not disable CSP or allow arbitrary form destinations.
- Include Vercel's documented toolbar CSP origins for Vercel production builds as well as previews; the staff extension can inject the toolbar on the production hostname.
- Keep the promotional dialog hidden until the image dimensions are known, then reveal it with its final aspect ratio in one update. Load its image eagerly when the dialog mounts. The independent audit attributed a layout shift to this dialog resizing after image load. Image failure reveals the existing close control instead of trapping a hidden dialog.

## GTM work still required

The public container downloaded from the production homepage declares version 183, 112 tags, and one `gtm.js` startup rule adding 45 tags. This verifies a large startup fan-out; it does not establish which tags are necessary for PRAG's campaigns. The downloaded public configuration identifies Factors tag 56, Fastbase tag 70, and OpenAI measurement tag 164 in that startup rule.

| Finding | Required corrective action | Status |
| --- | --- | --- |
| Factors 429 from visitor-property endpoint | Inspect tag 56, duplicate SDK initialization, property-call volume, response body/Retry-After and Factors project limits. Pause the optional integration if its owner confirms it is unused; otherwise correct call volume or service configuration | GTM workspace / service account inspection pending; CSP cannot change this response |
| Fastbase script CORB | Inspect tag 70 and the script response content type/body/redirect chain. Replace an invalid vendor script URL or pause the unused tag | Vendor/tag configuration pending; do not bypass browser response protections |
| OpenAI event CORB | Inspect tag 164's configured data source and provider response; reconcile required consent and event transport with the provider's official SDK | Provider/tag configuration pending |
| Large startup script workload | Reconcile the 45 startup tags with campaign owners; retain intended Google/Meta conversion tags, scope optional tools to relevant routes and consent, remove confirmed duplicates | GTM workspace inspection pending |
| Lazy-image issue naming only `img` | Inspect the exact element in Issues/Elements. Corporate fill images reserve their parent dimensions; the independent `unsized-images` audit passed. Do not guess that a particular first-party image is responsible | Exact affected DOM element still needed |

Code edits do not resolve external service responses. No request interception, fake 200 response, console suppression or global tracker shutdown is used in this patch. Targets remain mobile LCP at most 2.5 s, TBT at most 200 ms, CLS at most 0.1, and zero reproducible application console errors. Fresh deployed verification and actual conversion receipt are required before closing the complaint.

## Avario browser and new PageSpeed report

The PRAG account opened in Avario Chrome exposes container `GTM-NLDVQM8` with 14 tags, including older Universal Analytics click events and Google Ads tags. The production HTML instead loads `GTM-PTHFJ68`; it contains 112 tags and the failing Factors/Fastbase integrations. The owner cannot identify who owns the loaded container. This mismatch is confirmed; it does not establish misconduct or that the intended campaign configuration can be replaced safely with the older PRAG workspace. No GTM workspace changes have been made.

A fresh [PageSpeed Insights report](https://pagespeed.web.dev/analysis/https-www-prag-global/3podwosruqnpd3jf18yr5a?form_factor=mobile), captured on 23 December at 22:53 WAT, gives mobile **79/100/96/100**, FCP **1.1 s**, LCP **2.9 s**, TBT **610 ms**, CLS **0.005**, Speed Index **2.8 s**. Desktop gives **83/100/96/100**, FCP **0.3 s**, LCP **0.5 s**, TBT **400 ms**, CLS **0**, Speed Index **0.5 s**. These are separate Lighthouse 13.9.0 measurements, not a matched comparison to the earlier owner audit. The field assessment still fails with origin mobile LCP **3.5 s**, INP **140 ms**, CLS **0**, TTFB **1.8 s** across the latest 28 days.

The report identifies the exact unsized element as the **Promotional flyer**. The next patch replaces its fill-only image declaration with explicit width and height while retaining the reserved parent ratio. Both device reports show three Factors 429 responses and a Fastbase `Unexpected token '<'` exception. A separate direct script request returned HTTP 403; this may vary by requesting client and does not establish the body delivered to Google's browser. Current production response headers contain the Meta form and LinkedIn image sources from the previous patch. Sanitized report metrics are saved in `evidence/2026-12-23-production/pagespeed-current.json`.
