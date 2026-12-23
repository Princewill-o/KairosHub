import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { ITEMS, SHELVES, spanOf, filled, canPlace, fitAt, findItems, itemOf } from './server/party/items.mjs';
import { COLOURS, FOR_STORY, SAMPLES, THEMES } from './server/party/content.mjs';
import { PLOT, PLOT_TALL } from './server/party/arenas.mjs';
import { MODES } from './server/party/modes.mjs';

test('the inventory is large, tidy and drawable', () => {
  assert.ok(ITEMS.length >= 180); assert.equal(new Set(ITEMS.map((i) => i.id)).size, ITEMS.length); assert.equal(new Set(ITEMS.map((i) => i.name)).size, ITEMS.length);
  const src = fs.readFileSync('world-runtime/source/components/game/party/item-models.ts', 'utf8'), shelves = new Set(SHELVES.map((s) => s[0]));
  for (const i of ITEMS) { assert.ok(shelves.has(i.shelf), i.id); assert.ok(COLOURS[i.colour], i.id); assert.ok(i.size[0] <= PLOT && i.size[1] <= PLOT_TALL && i.size[2] <= PLOT, i.id); assert.ok(i.top <= i.size[1], i.id); assert.ok(new RegExp(`[\\s{,]"?${i.id}"?: (\\(k\\)|\\[")`).test(src) || i.shelf === 'animals', `${i.id} has a model`); }
  assert.deepEqual(ITEMS.slice(0, 12).map((i) => i.id), ['block', 'slab', 'ramp', 'pillar', 'arch', 'roof', 'fence', 'ball', 'tree', 'flame', 'water', 'person'], 'older apps know these by number');
});
test('every story has things to build with and a computer build that fits', () => {
  for (const [name] of THEMES) { assert.ok(FOR_STORY[name]?.length >= 9, name); assert.ok(SAMPLES[name]?.length >= 10, name); }
  const bad = []; for (const [name, list] of Object.entries(SAMPLES)) { const cells = {}; for (const [x, y, z, n, c, r] of list) { if (!ITEMS[n] || !COLOURS[c]) { bad.push(`${name}: unknown at ${x},${y},${z}`); continue; } if (!canPlace(filled(cells), x, y, z, n, r, PLOT, PLOT_TALL)) bad.push(`${name}: ${ITEMS[n].id} ${x},${y},${z}`); else cells[`${x},${y},${z}`] = [n, c, r]; } assert.ok(list.length <= 90, `${name} ${list.length}`); }
  assert.deepEqual(bad, []);
});
test('big pieces turn, fit and never overlap', () => {
  const ark = itemOf('noahark').n; assert.deepEqual(spanOf(ark, 0), [7, 5, 3]); assert.deepEqual(spanOf(ark, 1), [3, 5, 7]);
  const cells = { '2,0,4': [ark, 2, 0] }, own = filled(cells); assert.equal(own.size, 105); assert.equal(own.get('8,4,6'), '2,0,4'); assert.equal(canPlace(own, 8, 0, 6, 0, 0, PLOT, PLOT_TALL), false); assert.equal(canPlace(own, 9, 0, 6, 0, 0, PLOT, PLOT_TALL), true);
  const edge = fitAt(new Map(), 0, 0, 0, ark, 0, PLOT, PLOT_TALL); assert.deepEqual(edge, { x: 0, y: 0, z: 0 }, 'slides on to the plot'); assert.equal(fitAt(own, 3, 6, 4, ark, 0, PLOT, PLOT_TALL), null, 'too tall up there');
});
test('the server keeps whole pieces and removes them by any square', () => {
  const told = [], g = { s: { show: -1, plots: { a: {} } }, tell: (m) => told.push(m) }, p = { id: 'a' }, act = (m) => MODES.build.act(g, p, m), house = itemOf('house').n;
  act({ k: 'put', x: 1, y: 0, z: 1, piece: house, colour: 1, turn: 0 }); act({ k: 'put', x: 3, y: 1, z: 3, piece: 0, colour: 1, turn: 0 }); act({ k: 'put', x: 10, y: 0, z: 10, piece: house, colour: 1, turn: 0 }); act({ k: 'put', x: 0, y: 0, z: 0, piece: 9999, colour: 1, turn: 0 });
  assert.deepEqual(Object.keys(g.s.plots.a), ['1,0,1']); act({ k: 'dig', x: 3, y: 2, z: 2 }); assert.deepEqual(g.s.plots.a, {}); assert.deepEqual(told.at(-1), { t: 'ev', k: 'dig', id: 'a', at: '1,0,1' });
});
test('search finds things by story words', () => { const ids = (q) => findItems(q).map((i) => i.id); assert.ok(ids('whale').includes('bigfish')); assert.ok(ids('nativity').includes('manger')); assert.ok(ids('daniel').includes('lionsden')); assert.deepEqual(ids('zzz'), []); assert.equal(ids('jesus')[0], 'jesus'); assert.equal(ids("noah's ark")[0], 'noahark'); assert.equal(ids('lion')[0], 'a-lion'); });
