'use client';

import Script from 'next/script';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { getMarketingConsent, subscribeMarketingConsent, type MarketingConsent } from '@/lib/marketingConsent';
import { emitMarketingEvent, ensureGtag, flushPendingMarketingEvents, MARKETING_INTEGRATIONS_ENABLED, type PublicMarketingConfig } from '@/lib/marketingTracking';
import { campaignQuery, restoreCampaignParams } from '@/lib/campaignParams';
import { ctaClickEvent } from '@/lib/ctaTracking';
import { discardRevokedMarketingEvents, markMarketingProviderReady } from '@/lib/marketingDelivery';

export default function MarketingTrackingLoader() {
  const pathname = usePathname();
  const consentDefaultsSet = useRef(false);
  const [config, setConfig] = useState<PublicMarketingConfig | null>(null);
  const [consent, setConsent] = useState<MarketingConsent>({ analytics: false, marketing: false });

  useEffect(() => {
    fetch('/api/marketing-config', { cache: 'no-store' })
      .then(async (res) => { if (!res.ok) throw new Error('Unavailable'); return res.json() as Promise<PublicMarketingConfig>; })
      .then((value) => {
        setConfig(value); window.__pragMarketingConfig = MARKETING_INTEGRATIONS_ENABLED ? value : { ...value, migrated: false };
        flushPendingMarketingEvents();
      })
      .catch(() => setConfig(null));
    queueMicrotask(() => {
      const initial = getMarketingConsent();
      window.__pragMarketingConsent = initial;
      if (initial.analytics || initial.marketing) restoreCampaignParams();
      setConsent(initial);
    });
    return subscribeMarketingConsent((value) => {
      if (value.analytics || value.marketing) restoreCampaignParams();
      setConsent(value); window.__pragMarketingConsent = value; discardRevokedMarketingEvents(value); });
  }, []);

  useEffect(() => {
    window.__pragMarketingConsent = consent;
    discardRevokedMarketingEvents(consent);
  }, [consent]);
  useEffect(() => {
    const states = {
      analytics_storage: consent.analytics ? 'granted' : 'denied',
      ad_storage: consent.marketing ? 'granted' : 'denied',
      ad_user_data: consent.marketing ? 'granted' : 'denied',
      ad_personalization: consent.marketing ? 'granted' : 'denied',
    };
    const gtag = ensureGtag();
    if (!consentDefaultsSet.current) {
      gtag('consent', 'default', states);
      consentDefaultsSet.current = true;
    }
    window.dataLayer?.push({ event: 'prag_consent_update', ...states });
    gtag('consent', 'update', states);
    window.fbq?.('consent', consent.marketing ? 'grant' : 'revoke');
    if (consent.marketing) window.ttq?.grantConsent?.();
    if (!consent.marketing) {
      window.ttq?.revokeConsent?.();
      window.snaptr?.('consent', 'revoke');
    }
  }, [consent]);

  useEffect(() => {
    if (!MARKETING_INTEGRATIONS_ENABLED || !config || !pathname || (!consent.analytics && !consent.marketing)) return;
    const campaign = campaignQuery(window.location.search);
    emitMarketingEvent({ event: 'page_view', page_location: `${window.location.origin}${pathname}${campaign ? `?${campaign}` : ''}`, page_title: document.title });
  }, [config, pathname, consent]);

  useEffect(() => {
    const trackContactClick = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;
      const phone = target.closest<HTMLAnchorElement>('a[href^="tel:"]');
      if (phone) {
        emitMarketingEvent({ event: 'phone_click', link_type: 'phone' });
        return;
      }
      if (target.closest('a[href^="mailto:"]')) {
        emitMarketingEvent({ event: 'email_click', link_type: 'email' });
        return;
      }
      const whatsapp = target.closest<HTMLAnchorElement>('a[href*="wa.me/"], a[href*="api.whatsapp.com/send"]');
      if (!whatsapp) {
        const cta = ctaClickEvent(target, window.location.origin);
        if (cta) emitMarketingEvent(cta);
        return;
      }
      try {
        const url = new URL(whatsapp.href);
        if (/^\/\d+/.test(url.pathname) || url.searchParams.has('phone')) {
          emitMarketingEvent({ event: 'whatsapp_click', link_type: 'whatsapp', link_name: whatsapp.dataset.marketingLinkName, link_category: whatsapp.dataset.marketingLinkCategory });
        }
      } catch {}
    };
    // Capture phase: the label is read before the click re-renders the element.
    document.addEventListener('click', trackContactClick, true);
    return () => document.removeEventListener('click', trackContactClick, true);
  }, []);

  if (!MARKETING_INTEGRATIONS_ENABLED || !config) return null;
  const legacy = !config.migrated;
  const getId = (key: keyof PublicMarketingConfig['providers']) => {
    const item = config.providers[key];
    return item?.enabled && item.delivery === 'direct' ? item.id.trim() : '';
  };
  const ga = getId('ga4');
  const gtm = getId('gtm');
  const meta = getId('meta');
  const tiktok = getId('tiktok');
  const snapchat = getId('snapchat');

  // GTM is loaded with Custom HTML ('html') and Universal Analytics ('ua') tags
  // blocked: arbitrary injected scripts caused the console errors and the rogue
  // WhatsApp button, and Google shut UA down in 2024. All other tag types run.
  return <>
    {ga && consent.analytics && <Script id="prag-ga4" strategy="afterInteractive" src={`https://www.googletagmanager.com/gtag/js?id=${ga}`} onReady={() => { const gtag = ensureGtag(); gtag('js', new Date()); gtag('config', ga, { send_page_view: legacy }); markMarketingProviderReady('ga4'); }} />}
    {gtm && (consent.analytics || consent.marketing) && <Script id="prag-gtm-loader" strategy="afterInteractive" onReady={() => { markMarketingProviderReady('gtm'); }} dangerouslySetInnerHTML={{ __html: `(function(w,d,s,l,i){w[l]=w[l]||[];w.gtag=w.gtag||function(){w[l].push(arguments)};w.gtag('consent','default',{analytics_storage:'${consent.analytics ? 'granted' : 'denied'}',ad_storage:'${consent.marketing ? 'granted' : 'denied'}',ad_user_data:'${consent.marketing ? 'granted' : 'denied'}',ad_personalization:'${consent.marketing ? 'granted' : 'denied'}'});w[l].push({'gtm.blocklist':['html','ua']});w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtm}');` }} />}
    {meta && consent.marketing && <Script id="prag-meta-pixel" strategy="afterInteractive" onReady={() => { markMarketingProviderReady('meta'); }} dangerouslySetInnerHTML={{ __html: `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('skipOpenbridge','${meta}');fbq('init','${meta}');${legacy ? "fbq('track','PageView');" : ''}` }} />}
    {tiktok && consent.marketing && <Script id="prag-tiktok-pixel" strategy="afterInteractive" onReady={() => { markMarketingProviderReady('tiktok'); }} dangerouslySetInnerHTML={{ __html: `!function(w,d,t){w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie","holdConsent","revokeConsent","grantConsent"],ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.load=function(e,n){var r="https://analytics.tiktok.com/i18n/pixel/events.js";ttq._i=ttq._i||{},ttq._i[e]=[],ttq._i[e]._u=r,ttq._t=ttq._t||{},ttq._t[e]=+new Date,ttq._o=ttq._o||{},ttq._o[e]=n||{};var s=document.createElement("script");s.type="text/javascript",s.async=!0,s.src=r+"?sdkid="+e+"&lib="+t;var f=document.getElementsByTagName("script")[0];f.parentNode.insertBefore(s,f)};ttq.load('${tiktok}');${legacy ? 'ttq.page();' : ''}}(window,document,'ttq');` }} />}
    {snapchat && consent.marketing && <Script id="prag-snap-pixel" strategy="afterInteractive" onReady={() => { markMarketingProviderReady('snapchat'); }} dangerouslySetInnerHTML={{ __html: `!function(e,t,n){if(e.snaptr)return;var a=e.snaptr=function(){a.handleRequest?a.handleRequest.apply(a,arguments):a.queue.push(arguments)};a.queue=[];var r=t.createElement('script');r.async=!0;r.src=n;var s=t.getElementsByTagName('script')[0];s.parentNode.insertBefore(r,s)}(window,document,'https://sc-static.net/scevent.min.js');snaptr('init','${snapchat}');` }} />}
  </>;
}
