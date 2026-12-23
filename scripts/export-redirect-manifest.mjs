import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
const source = readFileSync(new URL('../lib/redirects.ts', import.meta.url), 'utf8');
const compiledModule = { exports: {} };
vm.runInNewContext(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText,
  { module: compiledModule, exports: compiledModule.exports });
// Only the public static manifest is evaluated. No config fetch or environment read.
console.log(JSON.stringify({ redirects: compiledModule.exports.LEGACY_REDIRECTS, retired: [...compiledModule.exports.RETIRED_URLS] }, null, 2));
