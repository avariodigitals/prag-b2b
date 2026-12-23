import type { NextConfig } from "next";

// The Vercel extension can inject its staff toolbar on production domains too.
const previewToolbar = process.env.VERCEL_ENV === 'preview' || process.env.VERCEL_ENV === 'production';
const previewToolbarScript = previewToolbar ? ' https://vercel.live' : '';
const previewToolbarConnect = previewToolbar ? ' https://vercel.live wss://ws-us3.pusher.com' : '';
const previewToolbarImage = previewToolbar ? ' https://vercel.live https://vercel.com' : '';
const previewToolbarFrame = previewToolbar ? ' https://vercel.live' : '';
const previewToolbarStyle = previewToolbar ? ' https://vercel.live' : '';
const previewToolbarFont = previewToolbar ? ' https://vercel.live https://assets.vercel.com' : '';

const nextConfig: NextConfig = {
  devIndicators: false,
  env: {
    // Lets the client Turnstile component detect preview deployments and use
    // Cloudflare's test sitekey (production sitekey rejects *.vercel.app hosts).
    NEXT_PUBLIC_VERCEL_ENV: process.env.VERCEL_ENV ?? '',
  },
  // Let middleware handle trailing-slash normalisation so legacy URLs with
  // trailing slashes redirect in ONE hop instead of two (308 normalise + 301
  // legacy redirect). The middleware strips the trailing slash, checks
  // RETIRED_URLS / LEGACY_REDIRECTS, and falls back to a 308 to the
  // non-trailing-slash URL for everything else.
  skipTrailingSlashRedirect: true,
  httpAgentOptions: {
    keepAlive: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'central.prag.global',
      },
      {
        protocol: 'https',
        hostname: '**.prag.global',
      },
    ],
    qualities: [75, 90],
    minimumCacheTTL: 86400,
    formats: ['image/avif', 'image/webp'],
  },
  async redirects() {
    // NOTE: Legacy redirect rules (LEGACY_REDIRECTS), retired URLs (410),
    // and dynamic admin redirects are ALL handled centrally in middleware.ts.
    //
    // This ensures:
    //   1. Trailing-slash legacy URLs redirect in ONE hop (middleware normalises
    //      the trailing slash before matching, avoiding a 308→308 chain).
    //   2. Retired URLs (RETIRED_URLS) return 410 Gone BEFORE any catch-all
    //      redirect pattern can fire.
    //   3. LEGACY_REDIRECTS take priority over dynamic admin redirects, so
    //      conflicting admin-created redirects don't override the curated
    //      Step 6 manifest.
    //
    // Only Step 5 hardcoded structural redirects remain here (these don't
    // conflict with any legacy or retired URL).
    return [
      {
        source: '/products/all-prag-stabilizers',
        destination: '/products/voltage-stabilizers',
        permanent: true,
      },
      {
        source: '/products/all-prag-stabilizers/:slug',
        destination: '/products/voltage-stabilizers/:slug',
        permanent: true,
      },
      {
        source: '/solutions/residential-2',
        destination: '/solutions/residential',
        permanent: true,
      },
      {
        source: '/solutions/residential-2/home-backup-power',
        destination: '/solutions/residential/home-backup-power',
        permanent: true,
      },
      {
        source: '/solutions/residential-2/home-solar-systems',
        destination: '/solutions/residential/home-solar-systems',
        permanent: true,
      },
      {
        source: '/solutions/residential-2/power-stabilization-protection',
        destination: '/solutions/residential/power-stabilization-protection',
        permanent: true,
      },
      // NOTE: /shop/:category/:product is NOT here. It is handled by middleware's
      // WooCommerce product lookup which resolves the product against live WC data
      // and uses preferredProductCategory() for the canonical category. The old
      // :category segment is NOT trusted as the current canonical category.
    ];
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              `script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.termsfeed.com https://www.googletagmanager.com https://www.google-analytics.com https://challenges.cloudflare.com https://connect.facebook.net https://analytics.tiktok.com https://sc-static.net https://*.sc-static.net https://snap.licdn.com https://s.pinimg.com https://static.ads-twitter.com https://www.redditstatic.com https://bat.bing.com https://www.googleadservices.com https://*.googleadservices.com https://*.doubleclick.net https://salesiq.zohopublic.com https://static.zohocdn.com https://*.zoho.com https://*.zohopublic.com https://cdn.mxpnl.com https://widget.intercom.io https://app.intercom.io https://js.intercomcdn.com https://www.gstatic.com https://www.clarity.ms https://*.clarity.ms https://iptrack.io https://app.factors.ai https://www.fastbase.com https://ai.fastbase.com https://cdn.jsdelivr.net/npm/meta-capi-param-builder-clientjs/ https://unpkg.com/meta-capi-param-builder-clientjs/ https://bzrcdn.openai.com${previewToolbarScript}`,
              `style-src 'self' 'unsafe-inline' https://static.zohocdn.com https://salesiq.zohopublic.com https://*.intercomcdn.com${previewToolbarStyle}`,
              `img-src 'self' data: blob: https://central.prag.global https://www.termsfeed.com https://www.googletagmanager.com https://www.google-analytics.com https://www.google.com https://www.google.com.ng https://stats.g.doubleclick.net https://www.facebook.com https://connect.facebook.net https://analytics.tiktok.com https://*.tiktok.com https://sc-static.net https://*.sc-static.net https://*.snapchat.com https://px.ads.linkedin.com https://www.linkedin.com/px/ https://ct.pinterest.com https://analytics.twitter.com https://t.co https://www.redditstatic.com https://bat.bing.com https://c.bing.com https://*.zohopublic.com https://*.zoho.com https://static.zohocdn.com https://upload.wikimedia.org https://pagead2.googlesyndication.com https://*.intercomcdn.com https://static.intercomassets.com https://*.clarity.ms https://dashboard.whoisvisiting.com https://bzr.openai.com${previewToolbarImage}`,
              `font-src 'self' data: https://static.zohocdn.com https://js.intercomcdn.com https://fonts.intercomcdn.com${previewToolbarFont}`,
              `connect-src 'self' https://central.prag.global https://www.termsfeed.com https://www.googletagmanager.com https://www.google-analytics.com https://analytics.google.com https://region1.google-analytics.com https://www.google.com https://stats.g.doubleclick.net https://*.doubleclick.net https://*.googleadservices.com https://challenges.cloudflare.com https://connect.facebook.net https://www.facebook.com https://analytics.tiktok.com https://*.tiktok.com https://sc-static.net https://*.sc-static.net https://*.snapchat.com https://tr.snapchat.com https://px.ads.linkedin.com https://ct.pinterest.com https://analytics.twitter.com https://t.co https://events.reddit.com https://*.reddit.com https://bat.bing.com https://c.bing.com https://*.zohopublic.com wss://*.zohopublic.com https://static.zohocdn.com https://*.zoho.com wss://*.zoho.com https://app.lemlist.com https://pagead2.googlesyndication.com https://api.mixpanel.com https://api-js.mixpanel.com https://decide.mixpanel.com https://*.intercom.io https://*.intercom-messenger.com wss://*.intercom-messenger.com https://*.messenger.intercom-chat.com wss://*.nexus.intercom-chat.com wss://nexus-websocket-a.intercom.io https://*.clarity.ms https://api.factors.ai https://app.factors.ai https://iptrack.io https://www.fastbase.com https://bzrcdn.openai.com https://bzr.openai.com https://bded8a3c6ae-1-1053047382554.us-central1.run.app https://mpc-pilot-3-s6uit34pua-ew.a.run.app https://mpc-prod-21-1053047382554.us-central1.run.app https://kw-f5e5ef3e54fb4122a3ba09a55357f9ab.ecs.us-west-1.on.aws${previewToolbarConnect}`,
              `frame-src 'self' https://www.termsfeed.com https://www.googletagmanager.com https://www.google.com https://*.doubleclick.net https://www.facebook.com https://px.ads.linkedin.com https://challenges.cloudflare.com https://*.zohopublic.com https://*.zoho.com https://intercom-sheets.com https://www.intercom-reporting.com${previewToolbarFrame}`,
              "object-src 'none'",
              "base-uri 'self'",
              "form-action 'self' https://www.facebook.com/tr/",
              "frame-ancestors 'self'",
            ].join('; '),
          },
        ],
      },
    ];
  },
};

export default nextConfig;
