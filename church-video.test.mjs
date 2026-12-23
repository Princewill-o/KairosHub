import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { videoPage, youtubeFrame, youtubeLink } from './public/watch.mjs'; import { LESSONS } from './public/motion-lessons.mjs';
const at = (href) => new URL(href);
test('church videos play from the website, also inside the installed apps', () => {
  const s = LESSONS[0].sermon; assert.match(videoPage(s, at('https://kairos-games.vercel.app/world/')), /^\/watch\.html\?v=/);
  for (const app of ['https://localhost/world/index.html', 'capacitor://localhost/index.html']) assert.match(videoPage(s, at(app)), /^https:\/\/kairos-games\.vercel\.app\/watch\.html\?/);
  assert.match(videoPage(s, at('http://localhost:4190/')), /^\/watch/);
});
test('every lesson and playlist makes a proper player and a link to fall back on', () => {
  for (const l of LESSONS) { const q = new URL(videoPage(l.sermon, at('https://a.b/')), 'https://a.b').searchParams, f = new URL(youtubeFrame(q, 'https://a.b')); assert.equal(f.pathname, `/embed/${l.sermon.video}`); assert.equal(f.searchParams.get('start'), String(l.sermon.start)); assert.equal(f.searchParams.get('origin'), 'https://a.b'); assert.match(youtubeLink(q), new RegExp(l.sermon.video)); }
  assert.match(youtubeFrame(new URLSearchParams({ list: 'UU4l8WmdF9ivMDQHHVOdYKqQ' }), 'https://a.b'), /videoseries\?.*list=UU4l/); assert.equal(youtubeFrame(new URLSearchParams({ v: '"><script>' }), 'https://a.b'), null);
});
test('the site tells YouTube which site it is, or YouTube refuses to play', () => {
  const v = JSON.parse(fs.readFileSync('vercel.json', 'utf8')).headers.flatMap((h) => h.headers).find((h) => h.key === 'Referrer-Policy').value; assert.equal(v, 'strict-origin-when-cross-origin');
  const dir = 'world-runtime/source/components/game/world/'; for (const f of fs.readdirSync(dir)) if (/\.tsx$/.test(f)) assert.ok(!/youtube(-nocookie)?\.com\/embed/.test(fs.readFileSync(dir + f, 'utf8')), `${f} should use ChurchVideo`);
});
test('a birthday changes the player, not the whole world', () => {
  const w = fs.readFileSync('world-runtime/source/components/game/world/world3d.tsx', 'utf8'); assert.match(w, /\}, \[map, overview, identityKey, quality\]\);/); assert.match(w, /dressRef\.current\?\.\(avatarKey\)/);
  assert.match(fs.readFileSync('world-runtime/source/components/game/world/film-player.tsx', 'utf8'), /\}, \[film, finish\]\);/);
});
