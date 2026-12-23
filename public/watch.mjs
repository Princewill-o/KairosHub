/**
 * The one page that plays church videos. YouTube only plays inside a page that says which site it
 * belongs to. The installed apps have no web address of their own, so they show this page from the
 * website instead of talking to YouTube themselves.
 */
const SITE = 'https://kairos-games.vercel.app', ID = /^[\w-]{6,64}$/, whole = (v) => { const n = Math.floor(Number(v)); return n > 0 && n < 1e6 ? n : 0; };
/** Where to point a frame: this site when we're on it, the live site when inside an app. */
export const videoPage = ({ video = '', list = '', start = 0, end = 0 }, at = globalThis.location) => {
  const app = !!at && at.hostname === 'localhost' && !at.port || /^(capacitor|ionic|file):$/.test(at?.protocol ?? ''), q = new URLSearchParams(); if (video) q.set('v', video); if (list) q.set('list', list); if (whole(start)) q.set('start', whole(start)); if (whole(end)) q.set('end', whole(end));
  return `${app ? SITE : ''}/watch.html?${q}`;
};
export const youtubeFrame = (q, origin) => { const v = q.get('v') ?? '', list = q.get('list') ?? '', start = whole(q.get('start')), end = whole(q.get('end')); if (!ID.test(v) && !ID.test(list)) return null; const p = new URLSearchParams({ autoplay: '1', playsinline: '1', rel: '0', enablejsapi: '1', origin }); if (!ID.test(v)) p.set('list', list); if (start) p.set('start', start); if (end > start) p.set('end', end); return `https://www.youtube-nocookie.com/embed/${ID.test(v) ? v : 'videoseries'}?${p}`; };
export const youtubeLink = (q) => { const v = q.get('v') ?? '', list = q.get('list') ?? ''; return ID.test(v) ? `https://www.youtube.com/watch?v=${v}${whole(q.get('start')) ? `&t=${whole(q.get('start'))}s` : ''}` : ID.test(list) ? `https://www.youtube.com/playlist?list=${list}` : 'https://www.youtube.com/@davidantwi'; };
if (globalThis.document?.getElementById('no')) {
  const q = new URLSearchParams(location.search), no = document.getElementById('no'), src = youtubeFrame(q, location.origin); no.querySelector('a').href = youtubeLink(q);
  const sorry = () => { no.hidden = false; document.querySelector('iframe')?.remove(); };
  if (!src || navigator.onLine === false) sorry(); else {
    const f = document.createElement('iframe'); let alive = false; f.title = 'Kharis Church message'; f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin'; f.src = src;
    addEventListener('message', (e) => { if (!/^https:\/\/www\.youtube(-nocookie)?\.com$/.test(e.origin)) return; let m; try { m = JSON.parse(e.data); } catch { return; } if (m.event === 'onError') sorry(); else alive = true; });
    const hello = () => { try { f.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), '*'); } catch { /* gone */ } }; f.onload = () => { hello(); const t = setInterval(() => { if (alive) clearInterval(t); else hello(); }, 500); setTimeout(() => { clearInterval(t); if (!alive) sorry(); }, 12_000); }; document.body.append(f);
  }
}
