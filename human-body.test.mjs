import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { build } from 'esbuild';
import { pathToFileURL } from 'node:url';
async function load(entry) { const out = await build({ entryPoints: [entry], bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent', tsconfigRaw: {} }); const file = `/tmp/kairos-body-${Math.random().toString(36).slice(2)}.mjs`; await fs.writeFile(file, out.outputFiles[0].text); return import(pathToFileURL(file).href); }
const body = await load('./world-runtime/source/components/game/kairos-body.ts'), { PACK, personSpec, sampleSkin } = await load('./world-runtime/source/components/game/person-spec.ts');
const { normalizeAvatar, avatarOptions } = await import('./public/avatar.mjs');
const sound = (g, name) => {
  const p = g.attributes.position.array, w = g.attributes.skinWeight.array, j = g.attributes.skinIndex.array;
  assert.ok(p.every(Number.isFinite), name + ' has a broken vertex'); assert.ok(g.index.count / 3 < 9500, name + ' is too heavy: ' + g.index.count / 3);
  for (let i = 0; i < w.length; i += 4) assert.ok(Math.abs(w[i] + w[i + 1] + w[i + 2] + w[i + 3] - 1) < 1e-4, name + ' weights');
  assert.ok(j.every((b) => b < body.BONES.length)); let lo = 9, hi = -9; for (let i = 1; i < p.length; i += 3) { lo = Math.min(lo, p[i]); hi = Math.max(hi, p[i]); } assert.ok(lo > -0.05 && hi > 1.66 && hi < 2.2, `${name} stands ${lo} to ${hi}`);
};
test('the rig keeps every joint name the walk, run and idle clips drive', async () => {
  const b = await fs.readFile('public/world3d/kairos-human.glb'), json = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)));
  const driven = new Set(json.animations.flatMap((a) => a.channels.map((c) => json.nodes[c.target.node].name)));
  for (const n of driven) assert.ok(body.BONES.includes(n), n); assert.equal(body.buildSkeleton().length, body.BONES.length);
});
test('every wardrobe look and every avatar choice sculpts into one clean, light body', async () => {
  const index = JSON.parse(await fs.readFile('public/skins/index.json', 'utf8'));
  for (const s of index) { assert.ok(PACK[s.id], s.id); await fs.access(`public/skins/portraits/${s.id}.webp`); const g = body.sculptPerson(personSpec({ ...normalizeAvatar({}), skin64: s.file, model: true })); sound(g, s.id); }
  for (const key of ['hair', 'outfit', 'hat', 'build', 'frame', 'face', 'eyes', 'trousers']) for (const o of avatarOptions[key]) for (const d of [0, 1]) sound(body.sculptPerson(personSpec(normalizeAvatar({ [key]: o.value })), d), key + ':' + o.value);
});
test('wardrobe clothes go on the wearer without changing who they are', () => {
  const me = normalizeAvatar({ skin: '#482e25', hair: 'braids', frame: 'fem' }), chef = personSpec({ ...me, skin64: '/skins/chef.png' });
  assert.equal(chef.skin, '#482e25'); assert.equal(chef.hair, 'braids'); assert.equal(chef.frame, 'fem'); assert.equal(chef.hat, 'chef'); assert.equal(chef.outfit, 'chef');
  assert.equal(personSpec({ ...me, skin64: '/skins/chef.png', model: true }).skin, PACK.chef.skin);
});
test('an old uploaded picture lends its colours to a natural body', () => { const s = sampleSkin((x, y) => y < 16 ? (y < 8 ? [20, 20, 20, 255] : [200, 150, 110, 255]) : x >= 16 && x < 40 ? [180, 30, 40, 255] : [40, 60, 90, 255]); assert.equal(s.skin, '#c8966e'); assert.equal(s.top, '#b41e28'); assert.equal(s.legs, '#283c5a'); assert.equal(s.hat, 'none'); });

test('people move with bounce and habits, never break a pose, and every move has a drawing', async () => {
  const motion = await load('./world-runtime/source/game/core/toy-motion.ts');
  const nums = (m) => [m.y, m.roll, m.lean, m.twist, m.stretch, ...m.head, ...m.armR, ...m.armL, m.elbowR, m.elbowL, m.legR, m.legL];
  for (const { id, secs } of motion.MOVES) for (let t = 0; t <= secs; t += 0.05) {
    const m = motion.move(id, t); if (id === 'worship') { assert.equal(m, null); break; }
    assert.ok(m, id); assert.ok(nums(m).every(Number.isFinite), id); assert.ok(m.stretch > 0.8 && m.stretch < 1.25 && m.y >= -0.02 && m.y < 0.2, `${id} at ${t}`);
  }
  for (let t = 0; t < 120; t += 0.1) { const m = motion.idle(t, 3.7); assert.ok(nums(m).every(Number.isFinite)); assert.ok(m.stretch > 0.88 && m.stretch < 1.12); }
  assert.ok(motion.stride(Math.PI / 2, true).y > motion.stride(Math.PI / 2, false).y, 'running bounces more than walking');
  assert.ok(motion.spring(0) < 0 && motion.spring(2) === 0);
  assert.equal(new Set(motion.MOVES.map((m) => m.id)).size, motion.MOVES.length);
  const hud = await fs.readFile('world-runtime/source/components/game/world/touch-hud.tsx', 'utf8'); for (const { id } of motion.MOVES) assert.match(hud, new RegExp(`\\b${id}: <`));
  const rig = await fs.readFile('world-runtime/source/components/game/kairos-human3d.ts', 'utf8'); assert.match(rig, /if \(!reduced\)/);
});
