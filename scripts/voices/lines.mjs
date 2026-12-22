// Lists every line the films speak, with its voice, key and the words to say. Used by the recorder and the tests.
import { build } from 'esbuild';
import path from 'node:path'; import os from 'node:os'; import fs from 'node:fs/promises'; import { pathToFileURL } from 'node:url';
const root = path.resolve(import.meta.dirname, '../..'), src = path.join(root, 'world-runtime/source');
/** What to say for things that are written differently: verse numbers, KJV endings, Part 5. */
export const speech = (t) => t.replace(/(\d+):(\d+)-(\d+)/g, 'chapter $1, verses $2 to $3').replace(/(\d+):(\d+)/g, 'chapter $1, verse $2').replace(/\bto day\b/g, 'today').replace(/\bdurst\b/g, 'dared').replace(/[“”]/g, '').replace(/ …$/, '.');
export async function films() {
  const out = path.join(await fs.mkdtemp(path.join(os.tmpdir(), 'kairos-films-')), 'films.mjs');
  await build({ stdin: { contents: `export * from '@/game/core/film';export * from '@/game/core/bible-films';export * from '@/game/core/life-films';export {walkFilm,RECORDED} from '@/game/core/bible-walk';export {EVENTS,TEMPTATIONS,ISSUES,PRISON_EVENTS,RARE_EVENTS,choose,livesItOut,newLife} from '@/game/core/kairos-life';`, resolveDir: src, loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', outfile: out, alias: { '@': src }, logLevel: 'error' });
  return import(pathToFileURL(out).href);
}
export async function allLines() {
  const f = await films(), seen = new Map(), add = (film) => { for (const l of f.filmLines(film)) { const key = f.lineKey(l.voice, l.text); if (!seen.has(key)) seen.set(key, { key, ...f.VOICES[l.voice], voice: l.voice, text: l.text, say: speech(l.text) }); else if (seen.get(key).text !== l.text) throw Error('Two lines share a key'); } };
  Object.values(f.BIBLE_FILMS).forEach(add);
  const events = [...f.EVENTS, ...f.TEMPTATIONS, ...f.ISSUES, ...f.PRISON_EVENTS, ...f.RARE_EVENTS];
  for (const e of events) for (const sex of ['male', 'female']) add(f.lifeFilmFor(e, 25, sex));
  for (const id of ['persecution', 'excuse']) add(f.lifeFilmFor({ id, category: 'spiritual' }, 25)); for (const category of ['temptation', 'health', 'spiritual', 'work', 'school', 'mind', 'money', 'relationships', 'evangelism']) add(f.lifeFilmFor({ id: '-', category }, 25));
  const json = async (p) => JSON.parse(await fs.readFile(path.join(root, 'public', p), 'utf8')), walk = await json('bible-walk.json'), books = await json('scripture/kjv/books.json');
  for (const b of books.filter((x) => f.RECORDED.includes(x.id))) { const text = await json(`scripture/kjv/${b.id}.json`); walk[b.id].forEach((row, i) => add(f.walkFilm(b, i + 1, row, text[i]))); }
  return [...seen.values()];
}
if (process.argv[1] === import.meta.filename) process.stdout.write(JSON.stringify(await allLines()));
