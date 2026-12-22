/**
 * The King James Bible is part of the game, so reading never needs a connection.
 * scripture(url) answers the same questions as /api/scripture. Only the World English
 * Bible look-up (and only that) still asks the network, and falls back to this copy.
 */
const books = new Map(); let list = null;
const get = async (path, fetcher) => { const r = await fetcher(path); if (!r.ok) throw Error('Scripture file missing'); return r.json(); };
const load = (id, fetcher) => { if (!books.has(id)) { const job = get(`/scripture/kjv/${id}.json`, fetcher); job.catch(() => books.delete(id)); books.set(id, job); } return books.get(id); };
export const bookList = (fetcher = fetch) => (list ??= get('/scripture/kjv/books.json', fetcher).catch((e) => { list = null; throw e; }));
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const clean = (s) => s.toLowerCase().replace(/^psalm\b/, 'psalms').replace(/^song of songs/, 'song of solomon').trim();
export async function scripture(url, init, fetcher = fetch) {
  const u = new URL(url, 'https://kairos.local'), parts = u.pathname.split('/').filter(Boolean), version = (u.searchParams.get('version') || 'KJV').toUpperCase(), reference = u.searchParams.get('reference');
  try {
    if (parts[2] === 'books') { const all = await bookList(fetcher); return json({ books: all.map((b) => ({ id: b.id, name: b.name, commonName: b.name, numberOfChapters: b.chapters })), translations: ['KJV', 'NKJV'] }); }
    if (parts[2] && version === 'KJV') { const id = parts[2].toUpperCase(), n = Number(parts[3]), book = (await bookList(fetcher)).find((b) => b.id === id), verses = book && (await load(id, fetcher))[n - 1]; if (!verses) return json({ error: 'That chapter does not exist.' }, 404); return json({ translation: 'KJV', book: { id, name: book.name, commonName: book.name, numberOfChapters: book.chapters }, chapter: { number: n, content: verses.map((text, i) => ({ type: 'verse', number: i + 1, content: [text] })) } }); }
  } catch { /* fall through to the network */ }
  try { const r = await fetcher(url, init); if (r.ok || !reference || r.status === 400) return r; throw Error('offline'); }
  catch (error) {
    const m = /^(.+?)\s+(\d{1,3})(?::(\d{1,3})(?:-(\d{1,3}))?)?$/.exec((reference || '').trim()); if (!m) throw error;
    const book = (await bookList(fetcher)).find((b) => b.name.toLowerCase() === clean(m[1])), verses = book && (await load(book.id, fetcher))[m[2] - 1]; if (!verses) throw error;
    const from = Number(m[3] || 1), to = Number(m[4] || (m[3] ? m[3] : verses.length)), text = verses.slice(from - 1, to); if (!text.length) throw error;
    return json({ reference: reference.trim(), text: text.join(' '), translation: 'King James Version', translationId: 'kjv', verses: text.map((t, i) => ({ verse: from + i, text: t })), license: 'Public domain', local: true });
  }
}
