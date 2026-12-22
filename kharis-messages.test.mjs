import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from './public/kharis-messages.mjs';
import { handleKharisUpdates, parseEpisodes } from './server/kharis-updates.mjs';

test('every message has a full breakdown, a source and a date order', () => {
  assert.ok(M.MESSAGES.length >= 14); assert.ok(M.MESSAGES.filter((m) => m.service === 'kp2').length >= 3);
  assert.equal(new Set(M.MESSAGES.map((m) => m.id)).size, M.MESSAGES.length);
  const dates = M.MESSAGES.map((m) => m.date).filter(Boolean); assert.deepEqual(dates, [...dates].sort().reverse());
  for (const m of M.MESSAGES) {
    for (const k of ['title', 'speaker', 'ref', 'verse', 'about', 'idea', 'setting', 'mixup', 'prayer', 'theme', 'emblem']) assert.ok(m[k]?.length > 2, m.id + ' ' + k);
    assert.match(m.link, /^https:\/\//); assert.ok(m.points.length >= 3 && m.words.length >= 3 && m.live.length === 3 && m.talk.length >= 2, m.id);
    for (const p of m.points) assert.match(p.ref, /\d+:\d+/, m.id + ' ' + p.title);
    assert.ok(m.check.length >= 2); for (const q of m.check) { assert.equal(q.options.filter((o) => o.ok).length, 1); assert.ok(q.why); }
  }
  assert.match(M.NOTE, /not the preacher's words/);
});
test('study progress survives broken or missing storage', () => {
  const box = new Map(), s = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, v) };
  M.saveStudy('christmas-right', { step: 2 }, s); M.saveStudy('christmas-right', { done: true }, s); assert.deepEqual(M.readStudy(s)['christmas-right'], { step: 2, done: true });
  assert.deepEqual(M.readStudy({ getItem: () => '{bad' }), {}); assert.doesNotThrow(() => M.saveStudy('x', {}, { getItem: () => { throw Error(); }, setItem: () => { throw Error(); } }));
});
const listing = { results: [{ kind: 'podcast' }, { kind: 'podcast-episode', trackName: 'Brand New Message', releaseDate: '2026-12-20T10:00:00Z', trackViewUrl: 'https://podcasts.apple.com/gb/podcast/x', description: 'Pastor: Awo Antwi KP2 Passage: 1 Peter 2:9 more' }, { kind: 'podcast-episode', trackName: 'Getting Christmas Right', releaseDate: '2026-12-13T10:00:00Z', trackViewUrl: 'https://podcasts.apple.com/gb/podcast/y', description: '' }, { kind: 'podcast-episode', trackName: 'Bad', trackViewUrl: 'javascript:1' }] };
test('new episodes come from the podcast listing, and one source can fail without the other', async () => {
  const eps = parseEpisodes(listing); assert.equal(eps.length, 2); assert.equal(eps[0].kp2, true); assert.equal(eps[0].ref, '1 Peter 2:9');
  assert.deepEqual(M.newEpisodes(eps).map((e) => e.title), ['Brand New Message']);
  const f = (homeOk, podOk) => async (u) => (/itunes/.test(u) ? podOk : homeOk) ? new Response(/itunes/.test(u) ? JSON.stringify(listing) : '<html></html>') : new Response('', { status: 500 });
  const req = new Request('https://x/api/kharis');
  assert.equal((await (await handleKharisUpdates(req, f(false, true))).json()).episodes.length, 2); assert.deepEqual((await (await handleKharisUpdates(req, f(true, false))).json()).episodes, []); assert.equal((await handleKharisUpdates(req, f(false, false))).status, 503);
});
