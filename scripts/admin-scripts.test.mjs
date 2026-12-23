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
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  });
  const compiledModule = { exports: {} };
  vm.runInNewContext(outputText, {
    module: compiledModule, exports: compiledModule.exports,
    require: name => Object.hasOwn(mocks, name) ? mocks[name] : require(name),
  });
  return compiledModule.exports;
}

for (const [site, base] of [['corporate', '../'], ['shop', '../../Prag/']]) {
  const library = loadTs(`${base}lib/adminScripts.ts`);
  const parse = library.parseAdminScripts;

  test(`${site}: plain JavaScript remains intact, including HTML strings`, () => {
    const raw = 'window.example = "<script>text</script>";';
    assert.equal(parse(raw).length, 1);
    assert.equal(parse(raw)[0].code, raw);
    assert.equal(parse('').length, 0);
  });

  test(`${site}: script wrappers reproduce the before exception and parsed inline code executes`, () => {
    const raw = '<script>window.count = (window.count || 0) + 1;</script><script>window.count += 2;</script>';
    assert.throws(() => vm.runInNewContext(raw, { window: {} }), { name: 'SyntaxError' });
    const context = vm.createContext({ window: {} });
    for (const script of parse(raw)) vm.runInContext(script.code, context);
    assert.equal(context.window.count, 3);
  });

  test(`${site}: external source attributes are parsed without decoding JavaScript bodies`, () => {
    const parts = parse('<!-- embed --><script async="false" src="https://example.invalid/widget.js?a=1&amp;b=2" crossorigin integrity="sha384-example" id="widget" data-note="a>b">ignored body</script><script>window.text = "&amp;";</script>');
    assert.equal(parts.length, 2);
    assert.equal(parts[0].src, 'https://example.invalid/widget.js?a=1&b=2');
    assert.equal(parts[0].async, true);
    assert.equal(parts[0].crossOrigin, 'anonymous');
    assert.equal(parts[0].integrity, 'sha384-example');
    assert.equal(parts[0].code, undefined);
    assert.equal(parts[1].code, 'window.text = "&amp;";');
  });

  test(`${site}: comments, noscript content and other HTML remain inert`, () => {
    const parts = parse('<!-- <script>window.comment = true</script> --><noscript><script>window.noScript = true</script><iframe src="https://example.invalid/"></iframe></noscript><div>Text</div><script>window.active = true;</script>');
    assert.equal(parts.length, 1);
    assert.equal(parts[0].code, 'window.active = true;');
    assert.equal(parse('<div>Text only</div>').length, 0);
  });

  test(`${site}: types, supported attributes and first duplicate values are preserved`, () => {
    const [part] = parse('<SCRIPT ID="first" id="second" type="module" defer nomodule referrerpolicy="no-referrer" nonce="test-nonce">window.example = true;</SCRIPT>');
    assert.equal(part.id, 'first');
    assert.equal(part.type, 'module');
    assert.equal(part.defer, true);
    assert.equal(part.noModule, true);
    assert.equal(part.referrerPolicy, 'no-referrer');
    assert.equal(part.nonce, 'test-nonce');
  });

  test(`${site}: rendering uses deferred Next Scripts with distinct ids and clean bodies`, () => {
    const props = [];
    const { default: AdminScripts } = loadTs(`${base}components/AdminScripts.tsx`, {
      '@/lib/adminScripts': library,
      'next/script': (input) => { props.push(input); return null; },
    });
    renderToStaticMarkup(createElement(AdminScripts, {
      id: 'test-embed', strategy: 'lazyOnload',
      snippet: '<script src="https://example.invalid/widget.js"></script><script>window.example = true;</script>',
    }));
    assert.equal(props.length, 2);
    assert.equal(props[0].strategy, 'lazyOnload');
    assert.equal(props[1].strategy, 'lazyOnload');
    assert.equal(props[0].id, 'test-embed-0');
    assert.equal(props[1].id, 'test-embed-1');
    assert.equal(props[0].dangerouslySetInnerHTML, undefined);
    assert.equal(props[1].dangerouslySetInnerHTML.__html, 'window.example = true;');
    assert.ok(!props[1].dangerouslySetInnerHTML.__html.includes('<script'));
  });
}
