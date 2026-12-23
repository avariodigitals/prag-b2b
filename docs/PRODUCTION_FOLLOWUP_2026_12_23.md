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
