import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

test('ASSETS di sw.js: ogni file esiste', () => {
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  const block = sw.slice(sw.indexOf('ASSETS'));
  const files = [...block.matchAll(/'([^']+\.[a-z0-9]+)'/g)].map(m => m[1]).filter(f => !f.startsWith('palestra-'));
  assert.ok(files.length > 20);
  for (const f of files) assert.ok(existsSync(new URL('../' + f, import.meta.url)), 'manca ' + f);
});
