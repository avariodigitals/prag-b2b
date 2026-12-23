import { deliverWhenMarketingReady, hasReadyMarketingDestination, type DeliveryConsent } from '@/lib/marketingDelivery';
export type MarketingProviderName = 'gtm' | 'ga4' | 'meta' | 'tiktok' | 'snapchat' | 'googleAds' | 'linkedin' | 'pinterest' | 'x' | 'reddit' | 'microsoftAds' | 'other';
export type MarketingDelivery = 'direct' | 'gtm' | 'off';
export type TrackingProviderConfig = { enabled: boolean; delivery: MarketingDelivery; id: string };
export type PublicMarketingConfig = { migrated: boolean; providers: Record<MarketingProviderName, TrackingProviderConfig> };
export type PragEvent = { event: string; [key: string]: unknown };
const isVercelPreview = process.env.NEXT_PUBLIC_VERCEL_ENV === 'preview';
const previewMarketingEnabled = process.env.NEXT_PUBLIC_MARKETING_PREVIEW_ENABLED === 'true';
export const MARKETING_INTEGRATIONS_ENABLED = (!isVercelPreview || previewMarketingEnabled)
  && (process.env.NODE_ENV !== 'production'
    || process.env.NEXT_PUBLIC_MARKETING_INTEGRATIONS_ENABLED === 'true');

declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown>>;
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
    ttq?: { track?: (name: string, payload?: Record<string, unknown>) => void; page?: () => void; revokeConsent?: () => void; grantConsent?: () => void };
    snaptr?: (...args: unknown[]) => void;
    __pragMarketingConfig?: PublicMarketingConfig;
    __pragMarketingConsent?: { analytics: boolean; marketing: boolean };
    __pragMarketingPendingEvents?: Array<{ event: PragEvent; consent: DeliveryConsent }>;
    __pragFirstPageLocation?: string;
    __pragSeenPageViews?: Record<string, Record<string, boolean>>;
  }
}

const EVENT_MAP: Record<string, { ga: string; meta: string; tiktok: string; snapchat: string }> = {
  page_view: { ga: 'page_view', meta: 'PageView', tiktok: 'PageView', snapchat: 'PAGE_VIEW' },
  generate_lead: { ga: 'generate_lead', meta: 'Lead', tiktok: 'Lead', snapchat: 'SIGN_UP' },
  whatsapp_click: { ga: 'whatsapp_click', meta: 'Contact', tiktok: 'Contact', snapchat: 'CONTACT' },
  phone_click: { ga: 'phone_click', meta: 'Contact', tiktok: 'Contact', snapchat: 'CONTACT' },
  view_item: { ga: 'view_item', meta: 'ViewContent', tiktok: 'ViewContent', snapchat: 'VIEW_CONTENT' },
  add_to_cart: { ga: 'add_to_cart', meta: 'AddToCart', tiktok: 'AddToCart', snapchat: 'ADD_CART' },
  begin_checkout: { ga: 'begin_checkout', meta: 'InitiateCheckout', tiktok: 'InitiateCheckout', snapchat: 'START_CHECKOUT' },
  purchase: { ga: 'purchase', meta: 'Purchase', tiktok: 'Purchase', snapchat: 'PURCHASE' },
};

export function hasMarketingEventDestination(eventName: string): boolean {
  return Boolean(EVENT_MAP[eventName]) && hasReadyMarketingDestination();
}

export function flushPendingMarketingEvents() {
  if (typeof window === 'undefined') return;
  const pending = window.__pragMarketingPendingEvents ?? [];
  window.__pragMarketingPendingEvents = [];
  pending.forEach(item => emitMarketingEvent(item.event, item.consent));
}

export function emitMarketingEvent(event: PragEvent, capturedConsent?: DeliveryConsent) {
  if (typeof window === 'undefined') return;
  const safeEvent = { ...event };
  for (const key of ['customer', 'email', 'phone', 'address', 'form']) delete safeEvent[key];
  if (!EVENT_MAP[event.event]) return;
  const currentConsent = window.__pragMarketingConsent ?? { analytics: false, marketing: false };
  const consent = {
    analytics: currentConsent.analytics && (capturedConsent?.analytics ?? true),
    marketing: currentConsent.marketing && (capturedConsent?.marketing ?? true),
  };
  const config = window.__pragMarketingConfig;
  if (!config) {
    if (!consent.analytics && !consent.marketing) return;
    window.__pragMarketingPendingEvents = window.__pragMarketingPendingEvents || [];
    if (window.__pragMarketingPendingEvents.length < 100) window.__pragMarketingPendingEvents.push({ event: safeEvent, consent });
    return;
  }
  if (!config.migrated) return;
  const providers = config.providers;
  const pageKey = typeof safeEvent.page_location === 'string' ? safeEvent.page_location : window.location.pathname;
  const isPageView = event.event === 'page_view';
  if (isPageView && !window.__pragFirstPageLocation) window.__pragFirstPageLocation = pageKey;
  const shouldPageView = (provider: string) => {
    if (!isPageView) return true;
    window.__pragSeenPageViews = window.__pragSeenPageViews || {};
    const sent = window.__pragSeenPageViews[provider] || (window.__pragSeenPageViews[provider] = {});
    if (sent[pageKey]) return false;
    sent[pageKey] = true;
    return true;
  };
  const allowed = (name: MarketingProviderName, required: 'analytics' | 'marketing') => {
    const item = providers[name];
    return Boolean(item?.enabled && item.delivery === 'direct' && consent[required]);
  };
  const mapping = EVENT_MAP[event.event];
  const gtmConfigured = providers.gtm?.enabled && providers.gtm.delivery === 'direct';
  const gtmManagedProvider = Object.entries(providers).some(([key, value]) => key !== 'gtm' && value?.enabled && value.delivery === 'gtm' && consent[key === 'ga4' ? 'analytics' : 'marketing']);
  if (mapping && gtmConfigured && gtmManagedProvider) {
    deliverWhenMarketingReady('gtm', consent, () => {
      if (!shouldPageView('gtm')) return;
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push(safeEvent);
    });
  }
  if (mapping && allowed('ga4', 'analytics')) {
    deliverWhenMarketingReady('ga4', consent, () => {
      if (!shouldPageView('ga4')) return;
      window.dataLayer = window.dataLayer || [];
      window.gtag = window.gtag || ((...args) => window.dataLayer?.push(args as unknown as Record<string, unknown>));
      window.gtag('event', mapping.ga, { ...safeEvent, send_to: config.providers.ga4.id });
    });
  }
  if (mapping && allowed('meta', 'marketing')) {
    deliverWhenMarketingReady('meta', consent, () => {
      if (!shouldPageView('meta')) return;
      const eventOptions = event.event === 'purchase' && safeEvent.transaction_id ? { eventID: String(safeEvent.transaction_id) } : undefined;
      window.fbq?.('track', mapping.meta, safeEvent, eventOptions);
    });
  }
  if (mapping && allowed('tiktok', 'marketing')) {
    deliverWhenMarketingReady('tiktok', consent, () => {
      if (!shouldPageView('tiktok')) return;
      const payload = event.event === 'purchase' && safeEvent.transaction_id ? { ...safeEvent, event_id: String(safeEvent.transaction_id) } : safeEvent;
      if (event.event === 'page_view') {
        window.ttq?.page?.();
      } else {
        window.ttq?.track?.(mapping.tiktok, payload);
      }
    });
  }
  if (mapping && allowed('snapchat', 'marketing')) {
    deliverWhenMarketingReady('snapchat', consent, () => {
      if (shouldPageView('snapchat')) window.snaptr?.('track', mapping.snapchat, safeEvent);
    });
  }
}
