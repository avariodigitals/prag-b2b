# Item 4 — technical SEO, canonicals and redirects

Date: 21 December 2026. State: **public before evidence captured; corrective code local and undeployed**.

## Historical redirect coverage

The live public check exercised **160 static manifest redirects**, both with and without a trailing slash: **320/320** returned one redirect to the expected final HTTP 200 URL. The **12 intentionally retired URLs**, with the same variants, returned **24/24 HTTP 410** responses. No loops or transport failures occurred in these checks.

Four additional synthetic campaign-query probes were made. `/contact-us` retained the test UTM parameter. `/checkout`, `/cart` and `/my-account` reached the intended shop destination but did not retain it. These GETs did not run tracking JavaScript, create enquiries or submit transactions.

Local corrective code now preserves recognised campaign/click/linker parameters when redirecting to the HTTPS PRAG shop, and continues preserving queries for same-origin redirects. Explicit destination parameters take precedence. Unrelated incoming parameters are not forwarded to other origins. The matcher architecture, manifest destinations, redirect status codes and 410 policy are preserved.

Five regression tests exercise the actual middleware and URL helper, including every static rule, slash variants, retirement policy, query values and destination precedence. This is local after proof; the live probe results remain unchanged until a release.

Evidence: `evidence/2026-12-21-seo/legacy-redirect-before.json`. Reproduce with `node scripts/export-redirect-manifest.mjs > /tmp/prag-static-redirect-manifest.json` then `python3 scripts/legacy-redirect-review.py /tmp/prag-static-redirect-manifest.json /tmp/prag-redirect-check.json`.

Coverage is the current static manifest, not every historical URL or all dynamic Admin rules. HTTP/host variants and published dynamic rules remain separate checks. The exact dating-related target supplied later was not included in this historical baseline; its local rule is covered separately below.

Owner-supplied PDF examples were checked against this baseline: `/inverter/` redirects once to `/products/inverters` (HTTP 200), and `/stabilizers/` redirects once to `/products/voltage-stabilizers` (HTTP 200). The baseline includes known `/shop/<product>` legacy entries, tested with slash variants. The pasted Ahrefs row identifies `/browse-dating-sites-without-signing-up/` as the unrelated target. A precise local 410 rule and middleware regression check now cover that target, slash/no-slash and query variants. Its live response remains unverified because the public GET attempt could not connect. Do not use a wildcard-to-homepage or wildcard-to-shop rule; see Item 6 for the release acceptance checks.

## Main and shop product canonicals

The source comparison showed that the main site uses a fixed, order-independent approved category policy; the shop previously selected the first returned product category. The public comparison requested **49** shop versions of main-sitemap product paths. Initially **40 returned HTTP 200**: **33 matched** the captured main canonical and **7 differed**. The other **9 timed out**, so they are not labelled broken URLs or canonical mismatches. A separate retry artifact records their follow-up without changing the first record.

The shop now uses a mirror of the main taxonomy for metadata. A cross-repository contract check requires the mirror to match the main source. Tests exercise the actual page metadata with reordered categories. Known category aliases point directly at their main destination. A shop product/category with no main catalogue equivalent keeps a shop self-canonical and `noindex,follow`, rather than advertising an unsupported main destination. Product and checkout usability are preserved; no catalogue records are merged or removed.

Evidence: `cross-domain-before.json` and `cross-domain-before-retries.json` under the same evidence directory. This checks rendered declarations, not Google's selected canonical or whether all pages are indexed.

## Metadata and product structured data

Previously prepared changes provide article placeholder fallback, twelve distinct static descriptions and safe JSON-LD serialisation. Additional product-schema validation now emits an Offer only for a finite positive decimal source price. Known source stock states map to their schema values; an unknown state is omitted rather than asserted as in stock. No ratings, reviews, specifications or prices are invented.

Seven SEO contract tests cover category-policy parity, actual shop metadata, unsupported-category treatment, valid pricing, invalid/unpriced cases and stock mapping. Full product record accuracy and Google rich-result acceptance still require visible-value/source comparisons and representative validator evidence.

The duplicate product pairs and shared descriptions listed in the action plan still require a catalogue decision. Shared titles or a `-2` suffix alone do not justify merging products. No product, SKU, order history or redirect for those pairs was changed.

## Indexing and sitemap status

The canonical www Search Console property reports **140 indexed**, **1,095 excluded** and a successful sitemap with **137 discovered pages**. The public baseline independently checked **137/137 sitemap URLs at HTTP 200** with matching canonicals. Search Console exclusions include redirects, noindex pages, proper alternate canonicals and retired URLs; these categories are not all corrective actions.

Individual exclusion examples, Google-selected canonicals, shop Search Console evidence and sitemap inventory completeness remain open. The non-www prefix's zero-indexed count is not the canonical main site's indexing count.

## Acceptance targets

- Preserve all 160 expected legacy destinations, one-hop status and all 12 intended retirements.
- Retain synthetic campaign parameters on the intended shop handoffs after deployment.
- For approved products, direct shop canonical equals the corresponding final main canonical independent of category ordering.
- Resolve or document transport failures after retry; do not classify a timeout as a 404.
- No unresolved metadata placeholders; accurate product data and successful representative rich-result validation.
- Record intended exclusions and Google's processing separately from code completion.

No release or live canonical/redirect setting has been changed. Production after evidence remains pending.
