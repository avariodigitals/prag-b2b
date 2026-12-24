import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const require = createRequire(import.meta.url);
function loadTs(path, { mocks = {}, globals = {} } = {}) {
  const source = readFileSync(new URL(path, import.meta.url), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  });
  const compiledModule = { exports: {} };
  vm.runInNewContext(outputText, {
    module: compiledModule, exports: compiledModule.exports, process: { env: {} },
    require: name => Object.hasOwn(mocks, name) ? mocks[name] : require(name), ...globals,
  });
  return compiledModule.exports;
}

for (const [site, base] of [['corporate', '../'], ['shop', '../../Prag/']]) {
  const leads = loadTs(`${base}lib/leadTracking.ts`);
  test(`${site}: forms retain one lead event and gain distinct reporting dimensions`, () => {
    const cases = [['Contact Form', 'contact', 'enquiry'], ['Free Power Assessment', 'free_power_assessment', 'power_assessment'],
      ['Distributor Application', 'distributor', 'partnership'], ['Technical Support', 'technical_support', 'support'],
      ['Careers Application', 'careers', 'careers']];
    for (const [name, formId, leadType] of cases) {
      const data = leads.leadTrackingData({ content_name: name, email: 'not-forwarded@example.invalid', phone: 'not-forwarded', form: { name: 'not forwarded' } });
      assert.equal(data.form_id, formId);
      assert.equal(data.lead_type, leadType);
      assert.equal(data.content_name, name);
      assert.equal(data.email, undefined);
      assert.equal(data.phone, undefined);
      assert.equal(data.form, undefined);
    }
  });

  const consentLibrary = loadTs(`${base}lib/marketingConsent.ts`);
  const cookieChoice = (tracking, targeting, answered = true) => `unrelated=ignored; cookie_consent_user_accepted=${answered}; cookie_consent_level=${encodeURIComponent(JSON.stringify({ 'strictly-necessary': true, tracking, targeting }))}`;

  test(`${site}: saved granular consent survives reload without granting the other category`, () => {
    for (const [analytics, marketing] of [[true, false], [false, true], [true, true], [false, false]]) {
      const choice = consentLibrary.marketingConsentFromCookies(cookieChoice(analytics, marketing));
      assert.equal(choice.analytics, analytics);
      assert.equal(choice.marketing, marketing);
    }
  });
  test(`${site}: unanswered, incomplete and malformed saved choices stay denied`, () => {
    for (const cookies of ['', cookieChoice(true, true, false), 'cookie_consent_user_accepted=true',
      'cookie_consent_user_accepted=true; cookie_consent_level=%ZZ',
      'cookie_consent_user_accepted=true; cookie_consent_level=null',
      cookieChoice('true', 'true')]) {
      const choice = consentLibrary.marketingConsentFromCookies(cookies);
      assert.equal(choice.analytics, false);
      assert.equal(choice.marketing, false);
    }
  });
  test(`${site}: stale local storage cannot broaden the saved cookie categories`, () => {
    const { getMarketingConsent } = loadTs(`${base}lib/marketingConsent.ts`, { globals: {
      document: { cookie: cookieChoice(true, false) },
      window: { localStorage: { getItem: () => JSON.stringify({ analytics: true, marketing: true }) } },
    } });
    assert.equal(getMarketingConsent().analytics, true);
    assert.equal(getMarketingConsent().marketing, false);
  });

  function tracking(consent = { analytics: true, marketing: true }, managed = false, ready = true) {
    const ga = [], meta = [];
    const window = {
      location: { pathname: '/' }, dataLayer: [], gtag: (...args) => ga.push(args), fbq: (...args) => meta.push(args),
      __pragMarketingConsent: consent,
      __pragMarketingConfig: { migrated: true, providers: {
        ga4: { enabled: true, delivery: managed ? 'gtm' : 'direct', id: 'G-TEST' },
        meta: { enabled: true, delivery: managed ? 'gtm' : 'direct', id: 'test-pixel' },
        gtm: { enabled: managed, delivery: 'direct', id: 'GTM-TEST' },
      } },
    };
    const delivery = loadTs(`${base}lib/marketingDelivery.ts`, { globals: { window } });
    const library = loadTs(`${base}lib/marketingTracking.ts`, { globals: { window }, mocks: { '@/lib/marketingDelivery': delivery } });
    if (ready) for (const provider of ['ga4', 'meta', 'gtm']) delivery.markMarketingProviderReady(provider);
    return { window, ga, meta, library, delivery };
  }

  test(`${site}: required events route once to direct GA4 and Meta`, () => {
    const { library, ga, meta } = tracking();
    for (const event of ['generate_lead', 'whatsapp_click', 'phone_click', 'purchase']) {
      library.emitMarketingEvent({ event, ...(event === 'purchase' ? {
        transaction_id: 'test-order', currency: 'NGN', value: 100,
        items: [{ item_id: 'test-product', quantity: 1, price: 100 }],
      } : { form_id: 'contact', lead_type: 'enquiry' }), email: 'not-forwarded@example.invalid' });
    }
    assert.deepEqual(ga.map(args => args[1]), ['generate_lead', 'whatsapp_click', 'phone_click', 'purchase']);
    assert.deepEqual(meta.map(args => args[1]), ['Lead', 'Contact', 'Contact', 'Purchase']);
    assert.equal(ga[3][2].transaction_id, 'test-order');
    assert.equal(ga[3][2].currency, 'NGN');
    assert.equal(ga[3][2].value, 100);
    assert.equal(meta[3][3].eventID, 'test-order');
    assert.equal(meta[0][2].form_id, 'contact');
    assert.equal(meta[0][2].lead_type, 'enquiry');
    assert.ok(ga.every(args => args[2].email === undefined));
  });

  test(`${site}: denied consent prevents all required event dispatch`, () => {
    const { library, ga, meta, window } = tracking({ analytics: false, marketing: false });
    for (const event of ['generate_lead', 'whatsapp_click', 'phone_click', 'purchase']) library.emitMarketingEvent({ event });
    assert.equal(ga.length, 0);
    assert.equal(meta.length, 0);
    assert.equal(window.dataLayer.length, 0);
  });

  test(`${site}: GTM-managed providers receive one canonical event without direct duplicates`, () => {
    const { library, ga, meta, window } = tracking(undefined, true);
    library.emitMarketingEvent({ event: 'generate_lead', form_id: 'contact' });
    assert.equal(ga.length, 0);
    assert.equal(meta.length, 0);
    assert.equal(window.dataLayer.length, 1);
    assert.equal(window.dataLayer[0].event, 'generate_lead');
  });

  test(`${site}: delayed bootstrap retains events and flushes exactly once`, () => {
    const { library, delivery, ga, meta } = tracking(undefined, false, false);
    assert.equal(library.hasMarketingEventDestination('purchase'), false);
    library.emitMarketingEvent({ event: 'generate_lead', form_id: 'contact' });
    assert.equal(ga.length + meta.length, 0);
    delivery.markMarketingProviderReady('ga4');
    delivery.markMarketingProviderReady('meta');
    delivery.markMarketingProviderReady('ga4');
    delivery.markMarketingProviderReady('meta');
    assert.equal(ga.length, 1);
    assert.equal(meta.length, 1);
    assert.equal(ga[0][2].send_to, 'G-TEST');
    assert.equal(library.hasMarketingEventDestination('purchase'), true);
    assert.equal(library.hasMarketingEventDestination('unknown_event'), false);
  });

  test(`${site}: withdrawal discards queued events even after later regrant`, () => {
    const { library, delivery, window, ga, meta } = tracking(undefined, false, false);
    library.emitMarketingEvent({ event: 'generate_lead' });
    window.__pragMarketingConsent = { analytics: false, marketing: false };
    delivery.discardRevokedMarketingEvents(window.__pragMarketingConsent);
    window.__pragMarketingConsent = { analytics: true, marketing: true };
    delivery.markMarketingProviderReady('ga4');
    delivery.markMarketingProviderReady('meta');
    assert.equal(ga.length + meta.length, 0);
    library.emitMarketingEvent({ event: 'phone_click' });
    assert.equal(ga.length, 1);
    assert.equal(meta.length, 1);
  });

  test(`${site}: destination changes and disabled providers discard old queued events`, () => {
    const { library, delivery, window, ga, meta } = tracking(undefined, false, false);
    library.emitMarketingEvent({ event: 'generate_lead' });
    window.__pragMarketingConfig.providers.ga4.id = 'G-REPLACED';
    window.__pragMarketingConfig.providers.meta.enabled = false;
    delivery.markMarketingProviderReady('ga4');
    delivery.markMarketingProviderReady('meta');
    assert.equal(ga.length + meta.length, 0);
  });

  test(`${site}: preconfiguration events retain the original consent categories`, () => {
    const { library, window, ga, meta } = tracking({ analytics: true, marketing: false });
    const config = window.__pragMarketingConfig;
    delete window.__pragMarketingConfig;
    library.emitMarketingEvent({ event: 'generate_lead' });
    window.__pragMarketingConsent = { analytics: true, marketing: true };
    window.__pragMarketingConfig = config;
    library.flushPendingMarketingEvents();
    library.flushPendingMarketingEvents();
    assert.equal(ga.length, 1);
    assert.equal(meta.length, 0);
  });

  test(`${site}: denied events are not replayed after configuration and consent arrive`, () => {
    const { library, window, ga, meta } = tracking({ analytics: false, marketing: false });
    const config = window.__pragMarketingConfig;
    delete window.__pragMarketingConfig;
    library.emitMarketingEvent({ event: 'generate_lead' });
    window.__pragMarketingConsent = { analytics: true, marketing: true };
    window.__pragMarketingConfig = config;
    library.flushPendingMarketingEvents();
    assert.equal(ga.length + meta.length, 0);
  });

  test(`${site}: queues are bounded and duplicate delayed page views send once`, () => {
    const { library, delivery, window, ga } = tracking(undefined, false, false);
    for (let i = 0; i < 150; i++) library.emitMarketingEvent({ event: 'page_view', page_location: '/test' });
    assert.equal(window.__pragMarketingDeliveryQueue.ga4.length, 100);
    delivery.markMarketingProviderReady('ga4');
    assert.equal(ga.length, 1);
  });

  test(`${site}: TikTok and Snapchat receive the initial page once after bootstrap`, () => {
    const { library, delivery, window } = tracking(undefined, false, false);
    const pages = [], snap = [], tracks = [];
    window.__pragMarketingConfig.providers.tiktok = { enabled: true, delivery: 'direct', id: 'test-tiktok' };
    window.__pragMarketingConfig.providers.snapchat = { enabled: true, delivery: 'direct', id: 'test-snap' };
    window.ttq = { page: () => pages.push('page'), track: (...args) => tracks.push(args) };
    window.snaptr = (...args) => snap.push(args);
    library.emitMarketingEvent({ event: 'page_view', page_location: '/test' });
    library.emitMarketingEvent({ event: 'page_view', page_location: '/test' });
    delivery.markMarketingProviderReady('tiktok');
    delivery.markMarketingProviderReady('snapchat');
    assert.equal(pages.length, 1);
    assert.equal(snap.length, 1);
    library.emitMarketingEvent({ event: 'whatsapp_click' });
    assert.equal(tracks[0][0], 'Contact');
    assert.equal(snap[1][1], 'CONTACT');
  });

  test(`${site}: all required destinations still recheck current consent at flush`, () => {
    const { library, delivery, window, ga, meta } = tracking(undefined, false, false);
    library.emitMarketingEvent({ event: 'generate_lead' });
    window.__pragMarketingConsent = { analytics: false, marketing: false };
    delivery.markMarketingProviderReady('ga4');
    delivery.markMarketingProviderReady('meta');
    assert.equal(ga.length + meta.length, 0);
  });

  test(`${site}: trackLead sends the assessment as one segmented generate_lead`, () => {
    const events = [];
    const { trackLead } = loadTs(`${base}lib/metaPixel.ts`, {
      globals: { window: { __pragMarketingConfig: { migrated: true } } },
      mocks: {
        '@/lib/marketingTracking': { MARKETING_INTEGRATIONS_ENABLED: true, emitMarketingEvent: event => events.push(event) },
        '@/lib/marketingConsent': { getMarketingConsent: () => ({ analytics: true, marketing: true }) },
        '@/lib/leadTracking': leads,
      },
    });
    trackLead({ content_name: 'Free Power Assessment' });
    assert.equal(events.length, 1);
    assert.equal(events[0].event, 'generate_lead');
    assert.equal(events[0].lead_type, 'power_assessment');
  });
}

const paid = loadTs('../../Prag/lib/confirmedPurchase.ts');
test('persisted WooCommerce payment date qualifies paid orders without a set_paid response field', () => {
  assert.equal(paid.isConfirmedPaidOrder({ status: 'processing', date_paid: '2026-12-21T10:00:00' }), true);
  assert.equal(paid.isConfirmedPaidOrder({ status: 'completed', date_paid_gmt: '2026-12-21T09:00:00' }), true);
});
test('unpaid, invalid-date, pending, failed and refunded orders do not qualify as purchases', () => {
  for (const order of [{ status: 'processing', set_paid: true }, { status: 'completed', date_paid: null },
    { status: 'completed', date_paid: 'invalid' }, ...['pending', 'on-hold', 'failed', 'refunded', 'cancelled'].map(status => ({ status, date_paid: '2026-12-21T10:00:00' }))]) {
    assert.equal(paid.isConfirmedPaidOrder(order), false);
  }
});

async function verifyPayment({ initialPaid = false, updateOk = true, persistedPaid = true, amount = 10000, currency = 'NGN', reference = 'PRAG-123-1700000000000' } = {}) {
  let reads = 0, writes = 0;
  const { POST } = loadTs('../../Prag/app/api/checkout/verify/route.ts', {
    mocks: { '@/lib/confirmedPurchase': paid, '@/lib/orderAccess': loadTs('../../Prag/lib/orderAccess.ts'), 'next/server': { NextResponse: { json: (body, options = {}) => ({ body, status: options.status ?? 200 }) } } },
    globals: {
      process: { env: { WC_CONSUMER_KEY: 'test-only', WC_CONSUMER_SECRET: 'test-only', PAYSTACK_SECRET_KEY: 'test-only' } },
      console: { error: () => {} },
      fetch: async (url, options = {}) => {
        if (url.startsWith('https://api.paystack.co/')) return { ok: true, json: async () => ({ status: true, data: { status: 'success', amount, currency, reference } }) };
        if (options.method === 'PUT') {
          writes++;
          assert.equal(JSON.parse(options.body).set_paid, true);
          return { ok: updateOk };
        }
        reads++;
        return { ok: true, json: async () => ({ id: 123, status: 'processing', total: '100', currency: 'NGN', transaction_id: 'PRAG-123-1700000000000',
          date_paid: (reads === 1 ? initialPaid : persistedPaid) ? '2026-12-21T10:00:00' : null }) };
      },
    },
  });
  const response = await POST({ json: async () => ({ order_id: 123, reference: 'PRAG-123-1700000000000' }) });
  return { response, writes };
}

test('payment verification succeeds only after persisted paid-state readback', async () => {
  const { response, writes } = await verifyPayment();
  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);
  assert.equal(writes, 1);
});
test('an already paid matching order is not marked paid again', async () => {
  const { response, writes } = await verifyPayment({ initialPaid: true });
  assert.equal(response.status, 200);
  assert.equal(writes, 0);
});
test('failed persistence and unpaid readback remain pending without successful purchase confirmation', async () => {
  for (const options of [{ updateOk: false }, { persistedPaid: false }]) {
    const { response } = await verifyPayment(options);
    assert.equal(response.status, 202);
    assert.equal(response.body.success, false);
    assert.equal(response.body.pending, true);
  }
});

test('mismatched payment amount, currency or reference cannot mark an order paid', async () => {
  for (const options of [{ amount: 5000 }, { currency: 'USD' }, { reference: 'different-test-reference' }]) {
    const { response, writes } = await verifyPayment(options);
    assert.equal(response.status, 409);
    assert.equal(writes, 0);
  }
});
