import type { Metadata, Viewport } from 'next';
import Image from 'next/image';
import AdminScripts from '@/components/AdminScripts';
import './globals.css';
import CookieConsentLoader from '@/components/CookieConsentLoader';
import MarketingTrackingLoader from '@/components/MarketingTrackingLoader';
import Footer from '@/components/Footer';
import Header from '@/components/Header';
import JsonLd from '@/components/JsonLd';
import DeferredPopup from '@/components/DeferredPopup';
import SalesIqLoader from '@/components/SalesIqLoader';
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
  const salesIqCode = resolveSalesIqWidgetCode(process.env.ZOHO_SALESIQ_WIDGET_CODE, integrations?.zohoSalesIqCode);
  const launchEnabled = Boolean(launch?.enabled);
  const launchTitle = launch?.title?.trim() || 'Launching Soon';
  const launchMessage = launch?.message?.trim() || 'We are preparing updates. Please check back shortly.';
  const searchConsoleVerification = integrations?.searchConsoleVerification?.trim() || '';
  const customDomainHook = stripSalesIqEmbed(integrations?.customDomainHook);
  // SalesIQ is owned by this layout. Remove legacy pasted embeds and
  // remove pasted copies without changing other tagged integrations.
  const zohoOneScript = stripSalesIqEmbed(integrations?.zohoOneScript);

  // Client components receive only what they use: every prop is serialised into
  // the HTML of every page.
  const chatSettings = {
    contact: { whatsapp: settings?.contact?.whatsapp },
    integrations: {
      whatsappChatNumber: integrations?.whatsappChatNumber,
      whatsappChatText: integrations?.whatsappChatText,
      whatsappChatOptions: integrations?.whatsappChatOptions,
    },
  };

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://www.termsfeed.com" />
        <link rel="preload" href="/fonts/onest-latin-v1.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/space-grotesk-latin-v1.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        {searchConsoleVerification && (
          <meta name="google-site-verification" content={searchConsoleVerification} />
        )}
      </head>
      <body className="antialiased flex flex-col min-h-screen" suppressHydrationWarning>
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
        <SalesIqLoader widgetCode={salesIqCode} />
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
                <Header settings={{ header: settings?.header }} />
              </ShellGate>
              {children}
              <ShellGate>
                <Footer settings={settings} />
              </ShellGate>
              <ShellGate>
                <WhatsAppChatWidget settings={chatSettings} />
              </ShellGate>
              <DeferredPopup settings={settings?.popup} />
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
