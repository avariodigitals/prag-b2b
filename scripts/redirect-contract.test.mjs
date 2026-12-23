import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
const require = createRequire(import.meta.url);
function loadTs(path, mocks = {}, globals = {}) {
  const compiledModule = { exports: {} };
  const source = readFileSync(new URL(path, import.meta.url), 'utf8');
  vm.runInNewContext(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText,
    { module: compiledModule, exports: compiledModule.exports, URL, URLSearchParams,
      require: name => Object.hasOwn(mocks, name) ? mocks[name] : require(name), ...globals });
  return compiledModule.exports;
}
const targets = loadTs('../lib/redirectTarget.ts');
const manifest = loadTs('../lib/redirects.ts');
const taxonomy = loadTs('../lib/seoTaxonomy.ts');
const { middleware } = loadTs('../middleware.ts', {
  './lib/redirectTarget': targets, './lib/redirects': { ...manifest, fetchDynamicRedirects: async () => [] },
  './lib/seoTaxonomy': taxonomy,
  'next/server': { NextResponse: class {
    constructor(body, options) { this.body = body; Object.assign(this, options); }
    static redirect(url, status) { return { location: url.toString(), status }; }
    static next() { return { next: true }; }
  } },
}, { fetch: async () => ({}), console: { error: () => {} } });
const request = path => ({ nextUrl: new URL(path, 'https://www.prag.global'), headers: { get: () => 'www.prag.global' } });
test('local redirects preserve operational queries and repeated query values', () => {
  const url = targets.redirectTarget('/contact', 'https://www.prag.global', '?view=grid&label=a&label=b&utm_source=test');
  assert.equal(url.searchParams.get('view'), 'grid');
  assert.deepEqual(url.searchParams.getAll('label'), ['a', 'b']);
  assert.equal(url.searchParams.get('utm_source'), 'test');
});
test('configured destination query values take precedence and fragments remain intact', () => {
  const url = targets.redirectTarget('/contact?utm_source=approved#form', 'https://www.prag.global', '?utm_source=incoming&utm_medium=test');
  assert.equal(url.searchParams.get('utm_source'), 'approved');
  assert.equal(url.searchParams.get('utm_medium'), 'test');
  assert.equal(url.hash, '#form');
});
test('PRAG shop handoffs preserve campaign/linker parameters and omit unrelated input', () => {
  const url = targets.redirectTarget('https://shop.prag.global/checkout', 'https://www.prag.global', '?utm_source=test&fbclid=TEST_ONLY&gclid=TEST_ONLY&_gl=TEST_ONLY&unrelated=ignored');
  for (const key of ['utm_source', 'fbclid', 'gclid', '_gl']) assert.ok(url.searchParams.has(key));
  assert.equal(url.searchParams.has('unrelated'), false);
  assert.equal(targets.redirectTarget('https://unrelated.example/', 'https://www.prag.global', '?utm_source=test&unrelated=ignored').search, '');
});
test('actual cart, checkout and account legacy middleware handoffs retain campaign parameters in one hop', async () => {
  for (const source of ['/cart', '/checkout', '/my-account']) {
    for (const slash of ['', '/']) {
      const response = await middleware(request(`${source}${slash}?utm_source=test&fbclid=TEST_ONLY`));
      assert.equal(response.status, 301);
      const url = new URL(response.location);
      assert.equal(url.origin, 'https://shop.prag.global');
      assert.equal(url.searchParams.get('utm_source'), 'test');
      assert.equal(url.searchParams.get('fbclid'), 'TEST_ONLY');
    }
  }
});
test('all static legacy rules preserve their existing destination and retired URLs remain 410', async () => {
  for (const entry of manifest.LEGACY_REDIRECTS) {
    const result = await middleware(request(`${entry.source}/`));
    assert.equal(result.status, entry.permanent ? 301 : 302, entry.source);
    assert.equal(result.location, new URL(entry.destination, 'https://www.prag.global').toString(), entry.source);
  }
  for (const source of manifest.RETIRED_URLS) assert.equal((await middleware(request(`${source}/`))).status, 410, source);
});
test('the reported unrelated dating URL is retired with 410 in either slash form', async () => {
  const source = '/browse-dating-sites-without-signing-up';
  for (const suffix of ['', '/', '?utm_source=legacy', '/?utm_source=legacy']) {
    const response = await middleware(request(`${source}${suffix}`));
    assert.equal(response.status, 410);
  }
});
