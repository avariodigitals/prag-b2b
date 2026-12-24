# Prag B2B — Project Notes

## Commands
- `npm run dev` — start dev server (webpack)
- `npm run build` — production build
- `npm run lint` — eslint

## Bot Protection (Cloudflare Turnstile + Rate Limiting)
All public-facing forms are protected by Cloudflare Turnstile plus per-IP
server-side rate limiting (5 submissions / 10 min / IP / route).

### Required env vars (in `.env.local`)
- `NEXT_PUBLIC_TURNSTILE_SITE_KEY` — public site key (used by the client widget)
- `TURNSTILE_SECRET_KEY` — server secret key (used to verify tokens)

Get both from https://dash.cloudflare.com -> Turnstile -> Add site.
When left blank, verification is skipped (fail-open) so dev/forms keep working.
**Set real keys in production** to actually enforce the robot check.

### How it's wired
- Client widget: `components/Turnstile.tsx` (renders the challenge, reports token up)
- Server verify: `lib/turnstile.ts` (`verifyTurnstileToken`, `getClientIp`)
- Rate limiter: `lib/rateLimit.ts` (in-memory, per-route buckets)

### Protected forms / routes
- `components/ContactForm.tsx` -> `app/api/contact/route.ts`
- `components/FreePowerAssessmentForm.tsx` -> `app/api/contact/route.ts` (reuses contact)
- `components/CareersForm.tsx` -> `app/api/careers/route.ts` (FormData; token in `turnstileToken` field)
- `components/DistributorForm.tsx` -> `app/api/distributor/route.ts`
- `components/TechnicalSupportForm.tsx` -> `app/api/technical-support/route.ts`

Each route: (1) rate-limit check -> 429, (2) Turnstile verify -> 400, then existing logic.
The captcha token is stripped before forwarding to WordPress / Prag-Admin.

## Performance / Rendering (do not regress)
- Pages are static/ISR by default (content revalidates every 60s via the
  `b2b-public-content` cache in `lib/b2bContent.ts`, plus `/api/revalidate`
  tags). Only query-driven pages stay dynamic (`/products`, `/products/[category]`,
  `/knowledge-center`, `/resources`, `/compare`... and the `?tab=` solution
  subpages). Do NOT add `force-dynamic` to content pages.
- `middleware.ts` uses precompiled matchers (`splitRedirects`): exact-match
  sources go in a Map, `:param` sources are compiled once at module scope.
  Add redirects to `lib/redirects.ts` (LEGACY_REDIRECTS) — do not hand-roll
  regex matching in middleware.
- Admin-injected scripts (`settings.scripts.head/body/footer`,
  `integrations.zohoOneScript`, `integrations.customDomainHook`) render via
  `next/script` (deferred) in `app/layout.tsx` — they no longer block render.
  Keep it that way; do not revert to raw `<script>` tags.
- Fonts are self-hosted from `public/fonts` with `@font-face` in `globals.css`
  (not `next/font`, whose deployment-id URLs caused double downloads). Bump the
  `-vN` filename suffix when a file changes. See `app/fonts/README.md`.
- The promotional popup loads on first interaction (`lib/firstInteraction.ts`). Zoho
  SalesIQ also tracks visitors, so it additionally needs analytics consent, or the
  visitor opening live chat. Do not load either on page load.
- Links to `/` use `prefetch={false}`: prefetching the homepage downloads its hero
  image on every other page.
- Always use `next/image` for content images. Only use `unoptimized` or raw
  `<img>` for assets whose host is outside `**.prag.global`
  (images.remotePatterns) — e.g. third-party store logos.

## Analytics / Tracking (do not regress)
- IDs come ONLY from Prag-Admin -> Marketing Integrations, via
  `/api/marketing-config` and `components/MarketingTrackingLoader.tsx`. Corporate
  GTM is `GTM-NLDVQM8`. Google/Meta/TikTok/Snapchat tags pasted into admin script
  boxes are ignored (`isManagedTrackingScript`): in Dec 2026 a pasted
  `GTM-PTHFJ68`, owned by an unrelated company, ran on every page.
- Nothing loads until cookie consent. `NEXT_PUBLIC_MARKETING_INTEGRATIONS_ENABLED=false`
  switches all tracking off; previews are off by default.
- Queue gtag calls through `ensureGtag()`. Google ignores arrays; it needs the
  `arguments` object.
- `gtag('event', x)` also fires GTM custom-event triggers named `x`. Do not
  additionally `dataLayer.push({event: x})` or the action counts twice.
- GA4 Enhanced Measurement reports in-site navigations, so code sends GA4 only
  the first `page_view`. Keep that GA4 setting on.
- Events: `generate_lead`, `whatsapp_click`, `phone_click`, `email_click`,
  `live_chat_open`, `live_chat_started`, `cta_click` (buttons and key links, see
  `lib/ctaTracking.ts`). `cta_click` and `live_chat_open` go to GA4/GTM, not Meta.
- Zoho's chat callback contains the visitor's name, email and question. Never forward it.
- Only campaign parameters (`lib/redirectTarget.ts`) may be reported from URLs.
  `restoreCampaignParams()` keeps ad click ids for visitors who browse before consenting.
- GTM blocks Custom HTML and Universal Analytics tag types (`gtm.blocklist`). Remove
  `html` from the list deliberately if a campaign needs a Custom HTML tag.
- The Meta pixel loads with `fbq('skipOpenbridge', id)` before `init`: its Meta settings
  copy events to an unverified gateway. Remove this only if PRAG confirms who runs it.
- Before adding a host to the CSP, confirm PRAG uses that vendor.

## On-Demand Revalidation (Prag-Admin -> frontend)
Prag-Admin calls `POST /api/revalidate?secret=...` with `{paths, tags}` after
every save (`lib/revalidateFrontend.ts`, a `'use server'` module).
`app/api/revalidate/route.ts` uses `revalidateTag(tag, { expire: 0 })` for
immediate expiry (the `'max'` profile serves stale for ~5 min). Any `fetch()`
inside an `unstable_cache` in `lib/woocommerce.ts` must set `next.tags`
matching the wrapper's tag or `revalidateTag` won't reach the underlying
fetch cache — tag names must match what Prag-Admin sends (`b2b-*` tags).
