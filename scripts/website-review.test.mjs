import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const require = createRequire(import.meta.url);
function loadTs(path, mocks = {}) {
  const source = readFileSync(new URL(path, import.meta.url), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  });
  const compiledModule = { exports: {} };
  vm.runInNewContext(outputText, {
    module: compiledModule, exports: compiledModule.exports, process: { env: {} },
    require: (name) => Object.hasOwn(mocks, name) ? mocks[name] : require(name),
  });
  return compiledModule.exports;
}

const { resolveKcArticleSeo } = loadTs('../lib/seoMeta.ts', { './plainText': loadTs('../lib/plainText.ts') });
test('article metadata falls back from unresolved CMS template variables', () => {
  const seo = resolveKcArticleSeo('Battery maintenance', 'battery-maintenance', 'Practical maintenance guidance.', undefined,
    { seo_title: '%%title%%', meta_description: '%%excerpt%%' },
    { seoTitle: '%%title%% | %%sitename%%', ogTitle: '%%title%%', ogDescription: '%%excerpt%%' });
  assert.equal(seo.title, 'Battery maintenance');
  assert.equal(seo.description, 'Practical maintenance guidance.');
  assert.equal(seo.ogTitle, seo.title);
  assert.equal(seo.ogDescription, seo.description);
});

test('valid editorial metadata keeps precedence', () => {
  const seo = resolveKcArticleSeo('Article', 'article', 'Excerpt', undefined,
    { seo_title: 'Published SEO title' }, { seoTitle: 'Approved title', seoDescription: 'Approved summary' });
  assert.equal(seo.title, 'Approved title');
  assert.equal(seo.description, 'Approved summary');
  assert.equal(resolveKcArticleSeo('Article', 'article', 'Excerpt', undefined,
    { seo_title: 'Published SEO title' }).title, 'Published SEO title');
});

test('structured data preserves text without terminating its script element', () => {
  const { default: JsonLd } = loadTs('../components/JsonLd.tsx');
  const data = { '@type': 'Article', description: 'Text </script> <strong>details</strong>' };
  const html = renderToStaticMarkup(createElement(JsonLd, { data }));
  assert.equal((html.match(/<script/g) || []).length, 1);
  assert.equal((html.match(/<\/script>/g) || []).length, 1);
  assert.equal(JSON.parse(html.slice(html.indexOf('>') + 1, html.lastIndexOf('</script>'))).description, data.description);
});

test('hero renders one optimised image with a separate mobile source', async () => {
  const { default: Hero } = loadTs('../components/Hero.tsx', {
    '@/lib/b2bContent': {
      getB2BPublicContent: async () => ({}), findB2BPage: () => ({}),
      findVisibleSectionsByType: () => [{ imageUrl: '/images/desktop.png', mobileImageUrl: '/images/mobile.png' }],
    },
    '@/lib/sentenceText': { SentenceText: ({ text }) => text },
  });
  const html = renderToStaticMarkup(await Hero());
  assert.equal((html.match(/<img\s/g) || []).length, 1);
  assert.match(html, /<picture/);
  assert.match(html, /<source[^>]+media="\(max-width: 767px\)"[^>]+srcSet=/);
  assert.match(html, /fetchPriority="high"/);
  assert.match(html, /loading="eager"/);
  assert.match(html, /<source[^>]+mobile/);
  assert.match(html, /<img[^>]+desktop/);
});
