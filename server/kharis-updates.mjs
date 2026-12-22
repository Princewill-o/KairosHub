// Live Kharis Church updates for Kairos World: the latest message and branch list from kharis.org.
// kharis.org publishes no feed, so this reads the public home page, keeps only plain facts,
// and caches for an hour. The game falls back to its bundled notices when this is unavailable.
const SOURCE = 'https://kharis.org/';
const BRANCH_SLUGS = ['london','birmingham','brighton','bristol','chatham','chelmsford','coventry','croydon','luton','manchester','northampton','nottingham','orpington','reading'];
const clean = (s) => s.replace(/<[^>]*>/g, ' ').replace(/&#8217;|&rsquo;/g, "'").replace(/&amp;/g, '&').replace(/&#8211;|&ndash;/g, '–').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
export function parseKharisHome(html) {
  const video = /youtube\.com\/watch\?v=([\w-]{11})/.exec(html)?.[1] ?? /youtu\.be\/([\w-]{11})/.exec(html)?.[1] ?? /youtube(?:-nocookie)?\.com\/embed\/([\w-]{11})/.exec(html)?.[1] ?? null;
  let title = null;
  if (video) {
    const at = html.search(new RegExp(video));
    const around = html.slice(Math.max(0, at - 1500), at + 600);
    const heads = [...around.matchAll(/<h[1-4][^>]*>([\s\S]*?)<\/h[1-4]>/gi)].map((m) => clean(m[1])).filter((t) => t && t.length < 90 && !/latest message/i.test(t));
    title = heads.at(-1) ?? null;
  }
  const branches = BRANCH_SLUGS.filter((slug) => new RegExp(`kharis\\.org/${slug}/?["']`, 'i').test(html));
  const notices = [];
  if (/spurgeon/i.test(html)) notices.push({ title: "Kharis's new home", detail: "Kharis has acquired the former Spurgeon's College and is restoring it.", href: 'https://spurgeonscentre.org/' });
  return { source: SOURCE, latestMessage: video ? { video, title: title ?? 'Latest message', href: `https://www.youtube.com/watch?v=${video}` } : null, branches, notices };
}
// The church's podcast (Messages by David Antwi) through Apple's public listing: newest message first.
const PODCAST = 'https://itunes.apple.com/lookup?id=1069725119&country=gb&media=podcast&entity=podcastEpisode&limit=12';
const plain = (s, max) => clean(String(s ?? '')).slice(0, max);
export function parseEpisodes(data) {
  return (Array.isArray(data?.results) ? data.results : [])
    .filter((e) => e?.kind === 'podcast-episode' && typeof e.trackName === 'string' && /^https:\/\/podcasts\.apple\.com\//.test(e.trackViewUrl ?? ''))
    .map((e) => { const text = plain(e.description, 1200); return { title: plain(e.trackName, 120), date: /^\d{4}-\d\d-\d\d/.exec(e.releaseDate ?? '')?.[0] ?? null, link: e.trackViewUrl, kp2: /\bKP2\b/.test(text), ref: /Passage:\s*([1-3]?\s?[A-Z][A-Za-z ]+ \d+(?::\d+(?:[-–]\d+)?)?)/.exec(text)?.[1] ?? null }; })
    .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? '')).slice(0, 12);
}
export async function handleKharisUpdates(request, fetcher = fetch) {
  if (request.method !== 'GET') return Response.json({ error: 'Use GET.' }, { status: 405 });
  const get = async (url, accept) => { const res = await fetcher(url, { headers: { accept }, signal: AbortSignal.timeout(8000), redirect: 'follow' }); if (!res.ok) throw Error('upstream'); return (await res.text()).slice(0, 900_000); };
  // Either source can be down without losing the other.
  const [home, pod] = await Promise.allSettled([get(SOURCE, 'text/html').then(parseKharisHome), get(PODCAST, 'application/json').then((t) => parseEpisodes(JSON.parse(t)))]);
  const episodes = pod.status === 'fulfilled' ? pod.value : [];
  if (home.status !== 'fulfilled' && !episodes.length) return Response.json({ error: 'Kharis updates are unavailable right now.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  const base = home.status === 'fulfilled' ? home.value : { source: SOURCE, latestMessage: null, branches: [], notices: [] };
  return Response.json({ ...base, episodes, fetchedAt: new Date().toISOString() }, { headers: { 'Cache-Control': 'public, max-age=3600' } });
}
