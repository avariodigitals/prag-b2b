import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import Image from 'next/image';
import Script from 'next/script';
import AdminScripts from '@/components/AdminScripts';
import './globals.css';
import CookieConsentLoader from '@/components/CookieConsentLoader';
import MarketingTrackingLoader from '@/components/MarketingTrackingLoader';
import Footer from '@/components/Footer';
import Header from '@/components/Header';
import JsonLd from '@/components/JsonLd';
import PromotionalPopup from '@/components/PromotionalPopup';
import ShellGate from '@/components/ShellGate';
import WhatsAppChatWidget from '@/components/WhatsAppChatWidget';
import { getB2BPublicContent } from '@/lib/b2bContent';
import { resolveSalesIqWidgetCode, stripSalesIqEmbed } from '@/lib/salesiq';

// Site-wide Organization structured data. Rendered in the root layout so
// every page declares the same Organization entity (referenced by WebSite,
// Article, and Breadcrumb JSON-LD via @id). The logo must be at least
// 112x112px per Google's requirements — public/images/prag-logo.png is
// 256x256. https://developers.google.com/search/docs/appearance/structured-data/logo
const organizationJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  '@id': 'https://www.prag.global/#organization',
  name: 'PRAG',
  url: 'https://www.prag.global/',
  logo: 'https://www.prag.global/images/prag-logo.png',
};

// Bundle the existing typefaces so builds do not fetch Google font URLs.
const onest = localFont({
  src: './fonts/onest.woff2',
  weight: '400 700',
  style: 'normal',
  variable: '--font-onest',
  display: 'swap',
});

const spaceGrotesk = localFont({
  src: './fonts/space-grotesk.woff2',
  weight: '400 700',
  style: 'normal',
  variable: '--font-space-grotesk',
  display: 'swap',
});

const dmSans = localFont({
  src: './fonts/dm-sans.woff2',
  weight: '400 700',
  style: 'normal',
  variable: '--font-dm-sans',
  display: 'swap',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  title: {
    default: 'PRAG – Inverters, Stabilizers, Batteries & Solar Solutions in Nigeria',
    template: '%s | PRAG',
  },
  description:
    'Discover PRAG inverters, voltage stabilizers, lithium batteries and solar solutions for homes, businesses and industries across Nigeria.',
  metadataBase: new URL('https://www.prag.global'),
  alternates: { canonical: 'https://www.prag.global' },
  manifest: '/manifest.json',
  openGraph: {
    title: 'PRAG – Inverters, Stabilizers, Batteries & Solar Solutions in Nigeria',
    description:
      'Discover PRAG inverters, voltage stabilizers, lithium batteries and solar solutions for homes, businesses and industries across Nigeria.',
    url: 'https://www.prag.global/',
    siteName: 'PRAG',
    images: [
      {
        url: 'https://central.prag.global/wp-content/uploads/2026/04/Prag-Logo.png',
        width: 1200,
        height: 630,
        alt: 'PRAG – Inverters, Stabilizers, Batteries & Solar Solutions in Nigeria',
      },
    ],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'PRAG – Inverters, Stabilizers, Batteries & Solar Solutions in Nigeria',
    description:
      'Discover PRAG inverters, voltage stabilizers, lithium batteries and solar solutions for homes, businesses and industries across Nigeria.',
    images: ['https://central.prag.global/wp-content/uploads/2026/04/Prag-Logo.png'],
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const isVercelPreview = process.env.NEXT_PUBLIC_VERCEL_ENV === 'preview';
  const content = await getB2BPublicContent();
  const settings = content?.settings;
  const launch = settings?.launch;
  const scripts = {
    head: isVercelPreview ? '' : stripSalesIqEmbed(settings?.scripts?.head),
    body: isVercelPreview ? '' : stripSalesIqEmbed(settings?.scripts?.body),
    footer: isVercelPreview ? '' : stripSalesIqEmbed(settings?.scripts?.footer),
  };
  const integrations = settings?.integrations;
  const marketingIntegrationsEnabled = isVercelPreview || process.env.NODE_ENV !== 'production'
    || process.env.NEXT_PUBLIC_MARKETING_INTEGRATIONS_ENABLED === 'true';
  const legacyGaId = integrations?.googleAnalyticsId?.trim() || 'G-K0XL81C7CK';
  const legacyGtmId = integrations?.googleTagManagerId?.trim() || '';
  const legacyMetaPixelId = integrations?.metaPixelId?.trim() || '';
  const salesIqCode = resolveSalesIqWidgetCode(process.env.ZOHO_SALESIQ_WIDGET_CODE, integrations?.zohoSalesIqCode);
  const launchEnabled = Boolean(launch?.enabled);
  const launchTitle = launch?.title?.trim() || 'Launching Soon';
  const launchMessage = launch?.message?.trim() || 'We are preparing updates. Please check back shortly.';
  const searchConsoleVerification = integrations?.searchConsoleVerification?.trim() || '';
  const customDomainHook = stripSalesIqEmbed(integrations?.customDomainHook);
  // SalesIQ is owned by this layout. Remove legacy pasted embeds and
  // remove pasted copies without changing other tagged integrations.
  const zohoOneScript = stripSalesIqEmbed(integrations?.zohoOneScript);

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {!isVercelPreview && <link rel="preconnect" href="https://central.prag.global" />}
        {!isVercelPreview && <link rel="dns-prefetch" href="https://central.prag.global" />}
        {!isVercelPreview && <link rel="preconnect" href="https://www.googletagmanager.com" />}
        {!isVercelPreview && <link rel="dns-prefetch" href="https://www.googletagmanager.com" />}
        {searchConsoleVerification && (
          <meta name="google-site-verification" content={searchConsoleVerification} />
        )}
        {!marketingIntegrationsEnabled && legacyGtmId && <Script id="prag-gtm-loader-legacy" strategy="afterInteractive" dangerouslySetInnerHTML={{ __html: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${legacyGtmId}');` }} />}
        {!marketingIntegrationsEnabled && legacyGaId && <><Script src={`https://www.googletagmanager.com/gtag/js?id=${legacyGaId}`} strategy="afterInteractive" /><Script id="prag-ga-init-legacy" strategy="afterInteractive" dangerouslySetInnerHTML={{ __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${legacyGaId}');` }} /></>}
        {!marketingIntegrationsEnabled && legacyMetaPixelId && <Script id="prag-meta-pixel-legacy" strategy="afterInteractive" dangerouslySetInnerHTML={{ __html: `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${legacyMetaPixelId}');fbq('track','PageView');` }} />}
      </head>
      <body className={`${onest.variable} ${spaceGrotesk.variable} ${dmSans.variable} antialiased flex flex-col min-h-screen`} suppressHydrationWarning>
        <JsonLd data={organizationJsonLd} />
        <CookieConsentLoader />
        <MarketingTrackingLoader />
        {scripts?.head && (
          <AdminScripts
            id="prag-admin-head-scripts"
            strategy="afterInteractive"
            snippet={scripts.head}
          />
        )}
        {!marketingIntegrationsEnabled && legacyGtmId && <noscript><iframe src={`https://www.googletagmanager.com/ns.html?id=${legacyGtmId}`} height="0" width="0" style={{ display: 'none', visibility: 'hidden' }} /></noscript>}
        {scripts?.body && (
          <AdminScripts
            id="prag-admin-body-scripts"
            strategy="lazyOnload"
            snippet={scripts.body}
          />
        )}
        {zohoOneScript && (
          <AdminScripts
            id="prag-zoho-one"
            strategy="lazyOnload"
            snippet={zohoOneScript}
          />
        )}
        <Script
          id="zsiq-init"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html: 'window.$zoho=window.$zoho||{};window.$zoho.salesiq=window.$zoho.salesiq||{ready:function(){}};',
          }}
        />
        <Script
          id="zsiqscript"
          strategy="afterInteractive"
          defer
          src={`https://salesiq.zohopublic.com/widget?wc=${encodeURIComponent(salesIqCode)}`}
        />
        <div className="flex-1 flex flex-col">
          {launchEnabled ? (
            <main className="flex-1 flex items-center justify-center px-6 py-20 bg-stone-50">
              <div className="max-w-xl w-full text-center rounded-2xl border border-zinc-200 bg-white p-8 md:p-10">
                <div className="mx-auto mb-5 relative w-28 h-9">
                  <Image
                    src="https://central.prag.global/wp-content/uploads/2026/04/Prag-Logo.png"
                    alt="PRAG"
                    fill
                    className="object-contain"
                    priority
                  />
                </div>
                <h1 className="text-zinc-900 text-3xl md:text-4xl font-bold font-['Onest']">{launchTitle}</h1>
                <p className="mt-4 text-zinc-600 text-lg md:text-xl font-['Onest']">{launchMessage}</p>
              </div>
            </main>
          ) : (
            <>
              <ShellGate>
                <Header settings={settings} />
              </ShellGate>
              {children}
              <ShellGate>
                <Footer settings={settings} />
              </ShellGate>
              <ShellGate>
                <WhatsAppChatWidget settings={settings} />
              </ShellGate>
              <PromotionalPopup settings={settings?.popup} />
            </>
          )}
        </div>
        {scripts?.footer && (
          <AdminScripts
            id="prag-admin-footer-scripts"
            strategy="lazyOnload"
            snippet={scripts.footer}
          />
        )}
        {customDomainHook && (
          <AdminScripts
            id="prag-custom-domain-hook"
            strategy="lazyOnload"
            snippet={customDomainHook}
          />
        )}
      </body>
    </html>
  );
}
