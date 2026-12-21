import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { build } from 'esbuild';
import { pathToFileURL } from 'node:url';
import { ERAS, STORIES, lessonPlan } from './public/kids-bible.mjs';
import { isStar, mix, nextStory, readWalk, verseTiles, writeWalk } from './public/kids-portal.mjs';

async function load(entry) {
  const out = await build({ entryPoints: [entry], bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent', tsconfigRaw: {}, plugins: [{ name: 'at', setup(b) { b.onResolve({ filter: /^@\// }, (a) => ({ path: new URL('./world-runtime/source/' + a.path.slice(2) + '.ts', import.meta.url).pathname })); } }] });
  const file = `/tmp/kairos-kids-${Math.random().toString(36).slice(2)}.mjs`; await fs.writeFile(file, out.outputFiles[0].text); return import(pathToFileURL(file).href);
}
test('the walk goes from Creation to the new creation, in era order, with every part of a lesson', () => {
  assert.equal(STORIES[0].id, 'creation'); assert.equal(STORIES.at(-1).id, 'new-creation'); assert.equal(new Set(STORIES.map((s) => s.id)).size, STORIES.length);
  const order = STORIES.map((s) => ERAS.findIndex((e) => e.id === s.era)); assert.ok(order.every((v, i) => v >= 0 && (!i || v >= order[i - 1])));
  for (const s of STORIES) {
    assert.equal(s.scenes.length, 4, s.id); assert.equal(s.quiz.length, 3, s.id); assert.equal(s.talk.length, 2, s.id);
    for (const q of s.quiz) assert.equal(new Set([q.right, ...q.wrong]).size, 3, s.id);
    for (const c of s.scenes) assert.ok(c.text.length > 40 && c.text.length < 330, `${s.id}: ${c.text.length}`);
    assert.ok(s.verse.text && s.idea && s.make && /Amen\.$/.test(s.prayer), s.id);
  }
});
test('every person and prop in the stories exists on the 3D stage, and every story has its picture', async () => {
  const { castMember } = await load('./world-runtime/kids-cast.ts'), { PROPS } = await load('./world-runtime/kids-props.ts');
  for (const s of STORIES) { await fs.access(`public/kids/${s.id}.webp`); for (const c of s.scenes) { for (const w of c.who) assert.ok(castMember(w.cast), `${s.id}: ${w.cast}`); for (const p of c.props) assert.ok(PROPS.includes(p), `${s.id}: ${p}`); } }
});
test('lesson plans fill exactly the time a teacher picks', () => { for (const m of [20, 30, 40, 60]) for (const s of STORIES) { const p = lessonPlan(s, m); assert.equal(p.reduce((a, x) => a + x.minutes, 0), m); assert.ok(p.every((x) => x.minutes >= 3)); } });
test('verse tiles rebuild the verse and are never handed over already solved', () => { for (const [i, s] of STORIES.entries()) { const t = verseTiles(s.verse.text); assert.ok(t.length <= 9); assert.equal(t.join(' '), s.verse.text); const m = mix(t, i + 3); assert.deepEqual(m.map((x) => x.i).sort((a, b) => a - b), t.map((_, k) => k)); if (new Set(t).size > 1) assert.notDeepEqual(m.map((x) => x.v), t); } });
test('stars need the walk, the verse and the questions, and bad storage is ignored', () => {
  const box = new Map(), storage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, v) };
  assert.equal(nextStory(readWalk(storage)).id, 'creation');
  writeWalk({ done: { creation: { scene: 9, walk: true, verse: true, quiz: true }, eden: { scene: 1, walk: true } , nonsense: {} } }, storage);
  const w = readWalk(storage); assert.equal(w.done.creation.scene, 3); assert.equal(isStar(w.done.creation), true); assert.equal(isStar(w.done.eden), false); assert.equal(w.done.nonsense, undefined); assert.equal(nextStory(w).id, 'eden');
  box.set('kairos-kids-walk:v1', '{broken'); assert.deepEqual(readWalk(storage), { done: {} });
  assert.doesNotThrow(() => writeWalk(w, { setItem() { throw Error('full'); } }));
});
