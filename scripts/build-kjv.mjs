// Packs the King James Version into public/scripture/kjv so the Bible works with no connection.
//   node scripts/build-kjv.mjs <folder with one JSON file per book, from github.com/aruljohn/Bible-kjv>
import fs from 'node:fs/promises'; import path from 'node:path';
const ID = 'GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH EST JOB PSA PRO ECC SNG ISA JER LAM EZK DAN HOS JOL AMO OBA JON MIC NAM HAB ZEP HAG ZEC MAL MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV'.split(' ');
const from = process.argv[2], out = path.resolve(import.meta.dirname, '../public/scripture/kjv'), names = JSON.parse(await fs.readFile(path.join(from, 'Books.json'), 'utf8'));
if (names.length !== 66) throw Error('Expected 66 books'); await fs.mkdir(out, { recursive: true }); const books = []; let verses = 0;
for (const [i, name] of names.entries()) {
  const b = JSON.parse(await fs.readFile(path.join(from, `${name.replaceAll(' ', '')}.json`), 'utf8')), chapters = b.chapters.map((c) => c.verses.map((v) => v.text.replace(/\s+/g, ' ').trim())); if (chapters.some((c) => !c.length || c.some((v) => !v))) throw Error(`Gap in ${name}`);
  verses += chapters.flat().length; books.push({ id: ID[i], name, chapters: chapters.length }); await fs.writeFile(path.join(out, `${ID[i]}.json`), JSON.stringify(chapters));
}
await fs.writeFile(path.join(out, 'books.json'), JSON.stringify(books)); console.log(`${books.length} books, ${verses} verses`);
