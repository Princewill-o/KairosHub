import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { allLines, films, speech } from './scripts/voices/lines.mjs';
import { messageById } from './public/kharis-messages.mjs';
const f = await films(), events = [...f.EVENTS, ...f.TEMPTATIONS, ...f.ISSUES, ...f.PRISON_EVENTS, ...f.RARE_EVENTS];
const src = (p) => fs.readFileSync(new URL('./world-runtime/source/' + p, import.meta.url), 'utf8');
const every = [...Object.values(f.BIBLE_FILMS), ...events.flatMap((e) => ['male', 'female'].map((s) => f.lifeFilmFor(e, 20, s)))];

test('all 24 Bible chapters open with an acted scene, and David and Goliath has its ending', () => {
  for (const s of ['david', 'ruth', 'esther', 'daniel']) for (let i = 0; i < 6; i++) assert.ok(f.bibleFilm(s, i), `${s} ${i}`);
  const end = f.bibleFilm('david', 4, true); assert.ok(end.steps.some((s) => s.acts?.some((a) => a.who === 'goliath' && a.play === 'topple'))); assert.ok(end.steps.some((s) => s.fx?.some((x) => x.kind === 'stone')));
  assert.ok(end.ranks.reduce((n, r) => n + r.n, 0) >= 60, 'two armies are watching');
});
test('every life decision has a scene written for it', () => { const missing = [...new Set(events.map((e) => e.id))].filter((id) => !f.LIFE_SCENES.includes(id)); assert.deepEqual(missing, []); });
test('everything asked of an actor names somebody in the scene, and every voice exists', () => {
  const kinds = src('components/game/world/film-sets.ts'), motion = src('game/core/toy-motion.ts'), rig = src('components/game/kairos-human3d.ts');
  for (const film of every) {
    const ids = new Set([...film.cast.map((c) => c.id), ...(film.ranks ?? []).map((r) => r.id)]); assert.equal(film.cast.length, new Set(film.cast.map((c) => c.id)).size, film.id);
    for (const s of film.steps) { if (s.say) { assert.ok(s.say[0] === 'narrator' || film.cast.some((c) => c.id === s.say[0]), `${film.id}: ${s.say[0]} speaks`); assert.ok(f.VOICES[f.voiceOf(film, s.say[0])]); assert.ok(s.say[1].length < 190, s.say[1]); }
      for (const a of s.acts ?? []) { assert.ok(ids.has(a.who), `${film.id}: ${a.who}`); for (const p of [a.play, a.then]) if (p) assert.ok(motion.includes(`"${p}"`) || rig.includes(p) || ['roar', 'eat', 'sit', 'fly', 'run', 'walk', 'idle'].includes(p), `${film.id}: ${p}`); } }
    for (const c of film.cast) if (c.prop) assert.ok(kinds.includes(`case "${c.prop}"`) || c.prop === 'sword' || c.prop === 'bible', `${film.id}: prop ${c.prop}`);
  }
});
test('every decision and every chapter links to a real message, and asks its question', () => {
  for (const film of every) assert.ok(messageById(film.message), film.id); for (const e of events) { assert.ok(f.ASKS[f.messageFor(e).id]); assert.equal(f.lifeFilmFor(e, 20).steps.filter((s) => s.recall).length, 2); }
  assert.ok(new Set(events.map((e) => f.messageFor(e).id)).size >= 12, 'the whole library is used');
});
test('living out the message is the choice that helps, and studying it first helps more', () => {
  for (const e of f.TEMPTATIONS) assert.ok(f.livesItOut(e.options, 0), e.id);
  const e = f.TEMPTATIONS.find((x) => x.id === 't-lie'), at = (i, studied) => f.choose({ ...f.newLife({ first: 'A', last: 'B', christianHome: false }, () => 0.4), saved: true, age: 9, pending: { ...e, options: e.options } }, i, () => 0.99, { id: 'spirit-and-truth', title: 'In Spirit and Truth', ref: 'John 4:19-24', studied });
  assert.equal(at(0, true).faith.walk - at(0, false).faith.walk, 2); assert.equal(at(1, true).faith.walk, at(1, false).faith.walk); assert.match(at(0, false).notice, /you lived it out/); assert.match(at(1, false).notice, /never too late/);
});
test('every spoken line has its recording', async () => {
  const lines = await allLines(), index = JSON.parse(fs.readFileSync(new URL('./public/voice/index.json', import.meta.url), 'utf8')); const missing = lines.filter((l) => !index[l.key]); assert.deepEqual(missing.map((l) => l.text), []);
  for (const l of lines) assert.ok(fs.existsSync(new URL(`./public/voice/${l.key}.mp3`, import.meta.url)), l.text);
  assert.equal(speech('Galatians 4:4-7'), 'Galatians chapter 4, verses 4 to 7');
});
