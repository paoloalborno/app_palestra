import { test } from 'node:test';
import assert from 'node:assert/strict';
import { XMAS_STICKERS, MEDAL_ART, ART, stickerSvg, treeSvg, TREE_SPOTS } from '../js/data/natale.js';
import { MEDALS } from '../js/gamification.js';

const ok = svg => svg.startsWith('<svg') && svg.endsWith('</svg>') && !/NaN|undefined|\sid=/.test(svg);

test('ogni medaglia ha il suo adesivo di Natale, tutti diversi', () => {
  for (const m of MEDALS) assert.ok(ART[MEDAL_ART[m.id]], m.id);
  assert.equal(new Set(Object.values(MEDAL_ART)).size, MEDALS.length);
});
test('album: 12 adesivi distinti, tutti disegnabili', () => {
  assert.equal(XMAS_STICKERS.length, 12);
  assert.equal(new Set(XMAS_STICKERS.map(x => x.id)).size, 12);
  assert.equal(new Set(XMAS_STICKERS.map(x => x.name)).size, 12);
  for (const key of Object.keys(ART)) assert.ok(ok(stickerSvg(key)), key);
  for (const x of XMAS_STICKERS) assert.ok(ART[x.id], x.id);
});
test('albero: un posto per ogni adesivo, e si disegna a ogni conteggio', () => {
  assert.equal(TREE_SPOTS.length, XMAS_STICKERS.length);
  for (const n of [0, 1, 8, 12, 20]) assert.ok(ok(treeSvg(n)), String(n));
});
test('albero: l\'ultimo addobbo è segnato, la punta si accende a 8', () => {
  assert.equal((treeSvg(3).match(/class="orn/g) || []).length, 3);
  assert.equal((treeSvg(3).match(/orn newest/g) || []).length, 1);
  assert.ok(!treeSvg(7).includes('tip on'));
  assert.ok(treeSvg(8).includes('tip on'));
});
