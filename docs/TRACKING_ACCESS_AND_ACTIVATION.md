# Tracking implementation, access and activation

Updated: 21 December 2026. No tracking rollout, GTM publication, campaign change, live form submission or real payment has been performed during this work.

## Is the Meta specialist required?

The specialist is **not required to implement the website code**, SEO, accessibility, performance improvements or GA4 tracking. The required dependency is access to PRAG's account configuration and confirmation of existing campaign conversion definitions. An authorised PRAG account owner can provide that evidence or grant appropriate access; the specialist can also assist if she controls it.

For changes affecting published GTM tags, Meta conversion definitions or campaign landing pages, honour the original request to coordinate with the campaign owner. Do not describe the specialist as a mandatory engineering dependency. Do not assume coordination is unnecessary until the published tag inventory and campaign mappings have been reviewed. No direct message to the specialist has been sent.

## What is already captured in code?

| Requested action | Existing website event / trigger | Work initiated now | Production proof still required |
| --- | --- | --- | --- |
| Website enquiries | `generate_lead` after accepted contact submission; Meta `Lead` | Added stable `form_id=contact`, `lead_type=enquiry` on corporate and shop helpers | One accepted submission → one intended event per destination; failed submissions → zero |
| Power assessment requests | `generate_lead` after accepted Free Power Assessment submission | Added `form_id=free_power_assessment`, `lead_type=power_assessment`; retains one existing lead event | Assessment identifiable in GA4; verify destination receipt after accepted submission |
| WhatsApp clicks | `whatsapp_click` for anchors and custom widget/calculator actions; Meta `Contact` | Verified source coverage and added isolated routing/consent tests | Exercise header/footer/widget/calculator/landing-page variants; verify one click event and no duplicate lead |
| Telephone clicks | `phone_click` from delegated `tel:` anchor listener; Meta `Contact` | Added isolated routing/consent tests | Exercise relevant links on both devices; verify received event; a click is not a completed call |
| Online transactions | Shop `purchase` with transaction ID, currency, value and items; Meta `Purchase` | Aligned authoritative paid-order detection with WC read-only payment-date fields; tested persistence, pending and mismatch paths | Sandbox order → correct received purchase once; refresh/retry/failed-payment checks; value/currency and cross-domain attribution verification |
| Related shop funnel | `view_item`, `add_to_cart`, `begin_checkout` already implemented | Retained existing implementation | Browser and destination receipt still to be verified |
| Other forms | Distributor, support and careers already call `generate_lead` | Added `form_id` and `lead_type` classification; retained existing content labels | Agree whether these count as advertising conversions or only reporting events |

Power assessments use the existing lead event with a distinguishing parameter, rather than an additional event that would double-count the same submission. Register the required event-scoped reporting dimensions in GA4 and use agreed conversion filters. Existing event names are retained to preserve compatibility; this does not prove existing campaign mappings are correct.

The shop helper now preserves the form dimensions in non-ecommerce Meta lead payloads. Raw form records, email addresses, telephone numbers and customer names are excluded by the lead-payload builder. Click payloads omit contact numbers and message text. No credentials are included in tracking reports.

## Technical evidence for the purchase change

The previous readback guards checked `set_paid` in GET order responses. WooCommerce documents `set_paid` as **write-only** and `date_paid` / `date_paid_gmt` as read-only payment dates. The new shared predicate requires a valid persisted payment date plus `processing` or `completed` status. The verify endpoint continues to write `set_paid: true` only after verifying payment amount, currency and reference; it then checks the persisted paid state. Failed persistence and unpaid readback remain pending, not successful confirmations.

This aligns the code with the published API contract. It does not establish that historical transactions were or were not received in analytics, and it does not replace a staging payment test. [WooCommerce order properties](https://woocommerce.github.io/woocommerce-rest-api-docs/#order-properties).

## Live rollout observations

On 21 December, both public `/api/marketing-config` endpoints returned HTTP 200, `migrated=true`, and enabled Direct settings for GA4, GTM and Meta. Provider identifiers are omitted from the saved evidence.

The live corporate HTML still includes its **legacy GA and Meta script IDs**. In the reviewed source, those IDs render when the new frontend rollout flag is disabled. This is evidence that saved central configuration and deployed frontend activation are separate steps. It is not proof of received conversions or of the shop's runtime mode.

Do not enable the new loader on top of unknown duplicate custom-script or GTM tags. First inspect published tags and custom-script inventory, select one owner per provider, then deploy the matching rollout setting and verify consent and event receipt. If the provider is Direct, GTM must not publish a duplicate of it. Existing account settings were not edited here.

## Access required

| System | Minimum useful access | Purpose | Is it already available here? |
| --- | --- | --- | --- |
| Website code: corporate, shop and Admin | Current repository read/write | Implement and test changes | Yes: local source available |
| Corporate/shop hosting projects | Inspect deployments, runtime logs and rollout configuration; deploy reviewed releases | Activate matched frontend code/settings, diagnose response times and record release evidence | No authenticated deployment session verified |
| Prag-Admin Marketing Integrations and script settings | Inspect current configuration; edit only approved tracking changes | Compare legacy/custom tags with intended delivery ownership | Live authenticated Corporate/Shop Integrations and Corporate Custom Scripts inspected; no saves made |
| GA4 properties for both sites | Inspect DebugView/Realtime and reports; configure reporting dimensions and agreed key-event definitions | Prove enquiries, assessment, click and transaction receipt | Corporate property and matching stream inspected; requested canonical events absent from its recent-events list; shop and effective edit permissions not yet verified |
| Published GTM containers | Read tag/trigger/variable/consent inventory and preview; publish only an agreed reviewed change | Identify duplicate provider tags, verify consent and conversion mapping | PRAG account and 14-tag workspace inspected; visible container differs from live configured/legacy references, so actual referenced container access still needed |
| Relevant Meta dataset/pixel | View diagnostics, Test Events and relevant conversion definitions; authorised configuration access only if changes are needed | Verify receipt and assess currently blocked destinations | Not verified; specialist is optional if an authorised owner provides access |
| Search Console property | Inspect indexing, selected canonicals, Core Web Vitals and security reports | Complete original SEO/security review | Canonical www property inspected: 140 indexed pages; Security Issues and Manual Actions each display No issues detected; deeper coverage and URL checks pending |
| Staging WooCommerce and payment sandbox | Read and create test orders in staging; sandbox payment configuration via secure environment | Validate successful, failed, pending, refresh and retry purchase paths | Not verified; no production purchases needed |
| CMS / hosting / CDN security records | Inspect relevant access/maintenance logs, historical URL examples and existing protection settings | Resolve historical URL investigation, protection and caching findings | PRAG WordPress dashboard authenticated; pending updates and failed-mail notice recorded; logs, backups, hosting/CDN details not yet inspected |

Use account invitations or existing authorised connected sessions. Do not paste passwords, API keys, payment secrets or private logs into chat/email. General Meta billing access and unrestricted campaign-edit access are not needed for the website implementation. Additional access should be scoped to an evidenced change.

## Next sequence

1. Review the local changes and test evidence; all requested event categories have source implementations.
2. Obtain GA4, GTM, Meta dataset and hosting access, or have an authorised owner provide the relevant configuration/verification evidence. Collect Search Console and historical URL evidence for the remaining original review in parallel.
3. Inventory published and pasted tags; record one delivery owner per provider and the current frontend rollout mode. Confirm consent requirements and campaign conversion definitions with the account owner.
4. In staging, exercise each requested action and verify exactly-once intended delivery in Tag Assistant, GA4 and Meta's event tools. Test purchase with sandbox orders; never use a real payment as a substitute.
5. Configure reporting dimensions/key events and GTM mappings where needed, deploy the reviewed frontend/configuration cutover, then repeat live non-payment checks and before/after measurements.

## Verification

The isolated tests cover the corporate and shop direct event routing for lead/WhatsApp/telephone/purchase; no dispatch under denied consent; GTM-managed delivery without direct duplicate calls; form classification without raw personal data; authoritative paid state; paid-order retry; failed persistence; and amount/currency/reference mismatches. These tests use stubs only and do not establish live platform receipt. Run `node --test scripts/tracking-readiness.test.mjs scripts/website-review.test.mjs` from `prag-b2b`.

Results: **20 tests passed** (16 tracking/payment tests and the four earlier website review regressions). Both production builds passed, including TypeScript and static generation (55 corporate routes, 75 shop routes). Focused lint checks on the changed tracking/payment source passed. Repository-wide lint is not represented as passing. Neither live event receipt nor a staging payment was exercised.

The identifier-free live configuration snapshot is saved in `evidence/2026-12-21-tracking/public-configuration.json`.
