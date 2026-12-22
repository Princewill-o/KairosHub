import { randomBytes } from 'node:crypto'; import test from 'node:test'; import assert from 'node:assert/strict';
import { createPlayers, syncHeld } from './public/players.mjs';
import { sync } from './public/saves.mjs';
const box = (cap = Infinity) => { const m = new Map(); return { get length() { return m.size; }, key: (i) => [...m.keys()][i], getItem: (k) => m.get(k) ?? null, removeItem: (k) => m.delete(k), setItem(k, v) { let n = 0; for (const [a, b] of m) if (a !== k) n += b.length; if (n + String(v).length > cap) throw Error('quota'); m.set(k, String(v)); } }; };
test('the first player keeps what they already had, and each player has a separate save', async () => {
  const s = box(); s.setItem('kairos-accounts-v1', JSON.stringify({ parents: [], players: [{ id: 'guest-1', name: 'Explorer', guest: true }], active: 'guest-1' })); s.setItem('kairos-world:guest-1:kairos-grace-wallet-v1', '900');
  const p = createPlayers(s); await p.rename('Ada', '1234'); assert.equal(JSON.parse(s.getItem('kairos-accounts-v1')).players[0].id, 'guest-1'); const ada = p.active().id;
  await p.add('Kofi'); assert.equal(s.getItem('kairos-world:guest-1:kairos-grace-wallet-v1'), null); assert.equal(JSON.parse(s.getItem('kairos-accounts-v1')).players[0].name, 'Kofi'); s.setItem('kairos-x', 'kofi');
  await assert.rejects(p.switchTo(ada, '0000'), /PIN/); assert.equal(p.active().name, 'Kofi');
  await p.switchTo(ada, '1234'); assert.equal(s.getItem('kairos-world:guest-1:kairos-grace-wallet-v1'), '900'); assert.equal(s.getItem('kairos-x'), null);
  assert.ok(!JSON.stringify(p.list()).includes('pin')); assert.ok(!s.getItem('kslots-v1').includes('1234'));
  await p.switchTo(p.list().find((x) => x.name === 'Kofi').id); assert.equal(s.getItem('kairos-x'), 'kofi');
});
test('no room for another player leaves the one playing untouched', async () => { const s = box(1500); const r = randomBytes(500).toString('hex'); s.setItem('kairos-a', r); const p = createPlayers(s); await assert.rejects(p.add('Ben'), /room/); assert.equal(s.getItem('kairos-a'), r); });
test('names are checked and cannot repeat', async () => { const p = createPlayers(box()); await p.rename('Ada'); await assert.rejects(p.add('ada'), /already/); await assert.rejects(p.add('<b>'), /letters/); await assert.rejects(p.add('Sam', '12'), /4 numbers/); });
test('a switched player never syncs into somebody else’s online account', async () => { const s = box(), p = createPlayers(s); await p.add('Kofi'); assert.ok(syncHeld(s)); let asked = 0; assert.equal(await sync({ api: async () => { asked++; return { rev: 3, data: '' }; }, storage: s, reload() {} }), 'signed-out'); assert.equal(asked, 0); });
