# Item 2 — tracking delivery and saved consent

Date: 21 December 2026. State: **implemented and tested locally; not deployed or activated**.

## Before evidence

Source review identifies a startup sequence in which an event can be attempted before a provider's bootstrap/configuration can accept it. Optional SDK calls have no application queue in that sequence. This is a reproducible timing case, not evidence that a particular historical lead or sale was lost.

The consent bridge previously restored both categories from the generic answered cookie, while preferences distinguish analytics and advertising. TermsFeed's documented saved state includes a separate `tracking` and `targeting` boolean. The local change reads those saved categories, including on reload, and does not broaden them from an older local-storage snapshot. It reads cookies created by the consent component; no actual visitor cookies were extracted for this review.

Authenticated account evidence is separate:

- Corporate GA4: collection active in the inspected web stream; the 13-event recent list for its displayed 28-day window does not include the four canonical conversion names below. Historical key-event entries remain intact.
- Shop GA4: the displayed shop web stream matches the configured destination and source fallback. It reports **No data received in past 48 hours** and inactive collection. This is a dated account observation, not a claim about all historical orders or other properties.
- Both central configurations report enabled Direct GA4 and Meta. The production feature-mode and legacy snippets must be reconciled before activation; saved settings alone do not prove a loader is active.
- The accessible Tag Manager container does not match the privately compared configured references. No container or advertising changes were published.

## Local changes

Both frontends now use bounded, memory-only queues, with a maximum of 100 pending events per provider and 100 before configuration. GA dispatch waits until its configuration callback; other supported provider paths wait until their bootstrap can accept calls. An SDK queue accepting a call does **not** prove successful network delivery or platform receipt.

Queued events retain the allowed categories and destination from capture. Delivery checks current consent, current enabled/delivery settings and the same destination again. Withdrawal discards pending events so a later grant cannot replay them. GA events explicitly identify the configured destination. Delayed duplicate page views dispatch once per provider and URL. The TikTok managed path explicitly emits its first page view; the optional provider remains disabled in the inspected saved settings.

The shop purchase check now requires a ready, eligible supported destination before recording its browser deduplication marker. Other eligible provider queues can still be pending; browser closure, blocking or a network outage can prevent receipt. Browser deduplication is not a cross-device or server-side guarantee.

Existing form classification and persisted paid-order checks are included in this work's regression suite. Production feature activation remains separate.

| Requested action | Prepared event and meaning | Local verification / remaining proof |
| --- | --- | --- |
| Website enquiries | `generate_lead`, segmented by `form_id` and `lead_type` | Form hooks follow accepted submissions; mapping/routing tested. Controlled browser submission and GA4 receipt pending |
| Power assessment requests | Same lead event with `form_id=free_power_assessment`, `lead_type=power_assessment` | One segmented event, avoiding an extra duplicate Lead. Platform receipt pending |
| WhatsApp clicks | `whatsapp_click` | Anchor listener and explicit widget/calculator handlers reviewed; routing/consent tested. A click is not proof a message was sent |
| Telephone clicks | `phone_click` | Delegated telephone anchor handler reviewed; routing/consent tested. A click is not proof a call connected |
| Online transactions | `purchase`, transaction ID, value, currency and items | Persisted paid state and payment mismatch/pending cases tested with mocks. No real payment or test order submitted; browser refresh and destination receipt pending |

The requested actions have source hooks; that does not establish that all are currently visible as conversions in each portal. GA4 reporting dimensions, key-event mapping, cross-domain attribution and actual receipt remain separate acceptance steps. A page view or outbound click alone is not accepted as enquiry/purchase proof.

## Verification

- **54 regression tests pass** across this review, including both sites' timing, consent, routing and lead dimensions, plus shop payment-state cases.
- Targeted ESLint passes for the changed tracking/consent files on both sites.
- Both final production builds passed after the readiness and consent-category changes, including TypeScript and generation.
- An additional local browser fixture was prepared with dummy providers. The browser view did not return reliable content, so this is **not** recorded as browser verification. The previous item's script-format browser proof is unaffected.

Evidence: `evidence/2026-12-21-tracking-readiness/regression-tests.txt`, and `evidence/2026-12-21-tracking/shop-ga-observation.txt` / `shop-ga-destination-comparison.json`. Provider/account identifiers and secrets are omitted.

References: [TermsFeed saved consent state](https://www.termsfeed.com/docs/cookie-consent/developers/consent-state/), [Next Script readiness callback](https://nextjs.org/docs/app/guides/scripts), [TikTok consent commands](https://business-api.tiktok.com/portal/docs/pixel-cookie-consent-mode/v1.3).

## Release boundary and remaining access

No website deployment, production feature flag, portal script, GTM publish, advertising campaign or GA4 key-event configuration was changed. Reconcile the actual configured GTM containers, legacy embeds and relevant PRAG Meta dataset before activation. The Meta specialist is not a technical dependency; an authorised owner can supply these assets and confirm campaign measurement mappings.

Closure requires an authorised preview/test environment, controlled successful/failed enquiries, contact-click checks, a test-mode paid/failed order and refresh checks, then provider receipt evidence and a reviewed production release. No live conversion clearance or historical measurement conclusion is claimed.
