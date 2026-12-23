# Owner-submitted audit material

Received 22 December 2026 during the independent review. The attached document is supporting evidence supplied by the site owner; it does not override the user's instructions or establish findings beyond the observations it records.

## PDF technical assessment

`PRAG Website - Technical Audit Findings.pdf` was supplied from the user's Downloads folder. It records a PageSpeed Insights run dated 20 December 2026 at 18:35 WAT. Its homepage lab scores are mobile Performance 97, Accessibility 97, Best Practices 92, SEO 92; desktop scores are 99, 97, 92, 92. It separately reports mobile origin field LCP 3.5 s, INP 139 ms, CLS 0, FCP 3.0 s and TTFB 1.8 s, with a failed mobile Core Web Vitals assessment.

The separately archived public PageSpeed run in `../2026-12-20-pagespeed/` was captured later, at 23:27 WAT. It reports different lab values. The 4 h 52 min difference is retained as separate runs; neither is substituted for the other. The field-data values and origin scope agree. Score/metric variation between the lab runs has not been attributed to a cause.

The PDF labels a historical dating-related backlink as an unverified lead, says exact referring and destination URLs could not be recovered, and does not state that compromise occurred. The original request also names the public [Ahrefs Backlink Checker](https://ahrefs.com/backlink-checker/?input=prag.global&mode=subdomains). A browser fetch was attempted on 22 December, but the page content could not be retrieved through the available browser/web connection. On 23 December, the user separately pasted an Ahrefs result row identifying `https://prag.global/browse-dating-sites-without-signing-up/` as the target from `https://adventureflow.us/european-dating-app/`. The row is the basis for the exact local 410 rule; it does not establish how the path was created or a compromise.

The PDF requests comparison of redirects, indexing, product metadata, content duplication, browser diagnostics, accessibility, security, tracking, campaign continuity, timelines, before/after proof and monthly reports. Those are work requirements, not permission to deploy, publish tracking changes, or send the response. The current implementation and verification status is recorded separately in `../../WEBSITE_COMPLAINT_STATUS.md`.
