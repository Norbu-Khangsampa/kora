import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { TIPS, SOURCES } from '../js/content.js';

const root = new URL('../', import.meta.url);
const listed = [...readFileSync(new URL('sw.js', root), 'utf8').matchAll(/^  '([^']+)',?$/gm)].map((m) => m[1]);

test('every cached file exists, and every script, style and font is cached', () => {
  for (const file of listed) assert.ok(existsSync(new URL(file, root)), file);
  for (const dir of ['js', 'css', 'fonts']) {
    for (const f of readdirSync(new URL(dir, root)).filter((f) => !f.endsWith('.txt'))) assert.ok(listed.includes(`${dir}/${f}`), f);
  }
});

test('every tip names a real source', () => {
  for (const tip of TIPS) assert.ok(SOURCES[tip.s], tip.t);
});
