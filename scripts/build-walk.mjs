// Builds public/bible-walk.json: a short acted walkthrough for every chapter of the Bible.
// Source lines (assets-src/bible-walk/*.txt):  Title|verse,verse #scene @who
//   #scene is for that chapter only; @who stays until changed. "=GEN garden" starts a book with its usual scene.
import fs from 'node:fs/promises';
const dir = 'assets-src/bible-walk/', books = JSON.parse(await fs.readFile('public/scripture/kjv/books.json', 'utf8')), out = {}, bad = []; let book = null, scene = '', who = '';
for (const f of (await fs.readdir(dir)).sort()) for (const raw of (await fs.readFile(dir + f, 'utf8')).split('\n')) {
  const l = raw.trim(); if (!l) continue; if (l[0] === '=') { [, book, scene] = /^=(\w+) (\w+)/.exec(l); who = /@(\S+)/.exec(l)?.[1] ?? 'elder'; out[book] = []; continue; }
  const m = /^([^|]+)\|([\d,]+)(.*)$/.exec(l); if (!m) { bad.push(l); continue; } const at = /@([\w-]+)/.exec(m[3])?.[1]; if (at) who = at; const n = out[book].length + 1, text = JSON.parse(await fs.readFile(`public/scripture/kjv/${book}.json`, 'utf8'))[n - 1], vs = m[2].split(',').map(Number);
  for (const v of vs) if (!text?.[v - 1]) bad.push(`${book} ${n}:${v} does not exist`); out[book].push([m[1], vs, /#(\w+)/.exec(m[3])?.[1] ?? scene, who]);
}
for (const b of books) if (out[b.id]?.length !== b.chapters) bad.push(`${b.id}: ${out[b.id]?.length ?? 0} of ${b.chapters}`);
if (bad.length) { console.error(bad.slice(0, 60).join('\n')); process.exitCode = 1; } else { await fs.writeFile('public/bible-walk.json', JSON.stringify(out)); console.log(Object.values(out).flat().length, 'chapters'); }
