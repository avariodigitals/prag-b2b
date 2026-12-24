import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
const require = createRequire(import.meta.url);
function loadTs(path, mocks = {}) {
  const compiledModule = { exports: {} };
  const source = readFileSync(new URL(path, import.meta.url), 'utf8');
  vm.runInNewContext(ts.transpileModule(source, { compilerOptions: {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
    jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true,
  } }).outputText, { module: compiledModule, exports: compiledModule.exports, process: { env: {} },
    require: name => Object.hasOwn(mocks, name) ? mocks[name] : require(name) });
  return compiledModule.exports;
}
const mainPolicy = loadTs('../lib/seoTaxonomy.ts');
const shopPolicy = loadTs('../../Prag/lib/mainSiteSeoTaxonomy.ts');
const canonical = loadTs('../../Prag/lib/mainSiteCanonical.ts', { './mainSiteSeoTaxonomy': shopPolicy });
function productMetadata(product) {
  return loadTs('../../Prag/app/products/[category]/[slug]/page.tsx', {
    '@/components/ProductDetailView': () => null,
    '@/lib/woocommerce': { getProductBySlug: async () => product },
    '@/lib/mainSiteCanonical': canonical, '@/lib/plainText': loadTs('../../Prag/lib/plainText.ts'),
    'next/navigation': {},
  }).generateMetadata({ params: Promise.resolve({ category: 'inverters', slug: product.slug }) });
}
function categoryMetadata(category) {
  return loadTs('../../Prag/app/products/[category]/page.tsx', {
    '@/components/CategoryProductsGrid': () => null, '@/components/SlideOutChat': () => null,
    '@/lib/woocommerce': { getCategoryBySlug: async () => ({ name: 'Test category' }) },
    '@/lib/mainSiteCanonical': canonical, 'next/navigation': {},
  }).generateMetadata({ params: Promise.resolve({ category }) });
}
test('shop canonical taxonomy matches the main site policy', () => {
  assert.equal(readFileSync(new URL('../lib/seoTaxonomy.ts', import.meta.url), 'utf8'),
    readFileSync(new URL('../../Prag/lib/mainSiteSeoTaxonomy.ts', import.meta.url), 'utf8'));
});
test('shop product metadata chooses the main canonical independently of WooCommerce category order', async () => {
  for (const slugs of [['sales', 'inverters', 'hybrid-inverters'], ['hybrid-inverters', 'inverters', 'sales'], ['inverters', 'sales', 'hybrid-inverters']]) {
    const product = { slug: 'test-inverter', name: 'Test inverter', categories: slugs.map(slug => ({ slug })) };
    const metadata = await productMetadata(product);
    const expected = `https://www.prag.global/products/${mainPolicy.preferredProductCategory(product.categories, product.slug)}/${product.slug}`;
    assert.equal(metadata.alternates.canonical, expected);
    assert.equal(metadata.openGraph.url, expected);
    assert.equal(metadata.robots, undefined);
  }
});
test('products outside the main catalogue keep shop usability without advertising a nonexistent main canonical', async () => {
  const metadata = await productMetadata({ slug: 'test-other', name: 'Test other', categories: [{ slug: 'accessories' }] });
  assert.equal(metadata.alternates.canonical, 'https://shop.prag.global/products/inverters/test-other');
  assert.equal(metadata.robots.index, false);
  assert.equal(metadata.robots.follow, true);
});
test('shop category metadata resolves main aliases and noindexes categories outside the main catalogue', async () => {
  assert.equal((await categoryMetadata('all-prag-stabilizers')).alternates.canonical, 'https://www.prag.global/products/voltage-stabilizers');
  assert.equal((await categoryMetadata('inverters')).alternates.canonical, 'https://www.prag.global/products/inverters');
  const excluded = await categoryMetadata('accessories');
  assert.equal(excluded.alternates.canonical, 'https://shop.prag.global/products/accessories');
  assert.equal(excluded.robots.index, false);
});
const plainText = loadTs('../lib/plainText.ts');
const { buildProductJsonLd, resolveProductSeo } = loadTs('../lib/seoMeta.ts', { './plainText': plainText });
test('product descriptions reach Google as text, without HTML entities', () => {
  const seo = resolveProductSeo('Unit', 'unit', 'inverters', '<p>Wide&nbsp;Range:</p><p>5&#8211;10&deg;C &amp; up</p>', '');
  assert.equal(seo.description, 'Wide Range: 5–10°C & up');
});
const baseProduct = { name: 'Test inverter', description: 'Test product.', url: 'https://www.prag.global/products/inverters/test' };
test('product schema retains valid source price, currency and identifiers without fabricated ratings', () => {
  const schema = buildProductJsonLd({ ...baseProduct, price: '125000.00', currency: 'NGN', sku: 'TEST-SKU', availability: 'instock' });
  assert.equal(schema.offers.price, '125000.00');
  assert.equal(schema.offers.priceCurrency, 'NGN');
  assert.equal(schema.offers.availability, 'https://schema.org/InStock');
  assert.equal(schema.sku, 'TEST-SKU');
  assert.equal(schema.aggregateRating, undefined);
  assert.equal(schema.review, undefined);
});
test('unpriced and invalid-price product schema omits offers', () => {
  for (const price of [undefined, '', '0', '0.00', '-1', 'NaN', 'Infinity', '1,000', 'price on request']) {
    assert.equal(buildProductJsonLd({ ...baseProduct, price }).offers, undefined);
  }
});
test('product schema maps known stock states and omits an unknown state instead of asserting stock', () => {
  for (const [availability, expected] of [['instock', 'InStock'], ['outofstock', 'OutOfStock'], ['onbackorder', 'BackOrder']]) {
    assert.equal(buildProductJsonLd({ ...baseProduct, price: '100', availability }).offers.availability, `https://schema.org/${expected}`);
  }
  assert.equal(buildProductJsonLd({ ...baseProduct, price: '100', availability: 'unknown' }).offers.availability, undefined);
});
