// Redraws the picture for each story on the kids' Bible walk from its fullest scene.
//   node scripts/capture-kids.mjs [story ids]   → public/kids/*.webp
import { chromium } from 'playwright';
import http from 'node:http';
import { readFileSync, writeFileSync } from 'node:fs';
import { STORIES } from '../public/kids-bible.mjs';
const root = new URL('../public', import.meta.url).pathname, only = (process.argv[2] ?? '').split(',').filter(Boolean), TYPE = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css' };
const page = `<!doctype html><style>*{margin:0}iframe{border:0;width:800px;height:600px}</style><iframe src="/world/kids.html"></iframe><script>const f=document.querySelector('iframe');window.log=[];addEventListener('message',e=>{log.push(e.data.type)});window.show=(index,scene)=>{log.length=0;f.contentWindow.postMessage({type:'kairos-kids:open',index,scene},location.origin)}</script>`;
const server = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]).replace(/\.\./g, ''); if (u === '/__kids') return r.setHeader('content-type', 'text/html').end(page); try { const d = readFileSync(root + u); r.setHeader('content-type', TYPE[u.split('.').pop()] ?? 'application/octet-stream').end(d); } catch { r.statusCode = 404; r.end(); } }).listen(0);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 800, height: 600 } });
p.on('pageerror', (e) => console.error(e.message)); await p.goto(`http://localhost:${server.address().port}/__kids`); await p.waitForFunction(() => log.includes('kairos-kids:loaded'));
const f = p.frames()[1]; await f.evaluate(() => { window.__kidsHold = true; });
// The moment each story is remembered for, by the prop that marks it.
const KEY = { noah: 'rainbow', jonah: 'fish', cross: 'crosses', 'red-sea': 'sea-walls', commandments: 'tablets', zacchaeus: 'climbing-tree', elijah: 'fire-sky', storm: 'waves', jericho: 'wall-fallen', jacob: 'ladder', pentecost: 'flames', samaritan: 'donkey', furnace: 'furnace', eden: 'snake' };
for (const [i, s] of STORIES.entries()) {
  if (only.length && !only.includes(s.id)) continue;
  const rich = (x) => x.who.length + x.props.length * 1.3, key = s.scenes.findIndex((x) => x.props.includes(KEY[s.id])), giant = s.id === 'goliath' ? s.scenes.findIndex((x) => x.who.some((w) => w.cast === 'goliath')) : -1, scene = key >= 0 ? key : giant >= 0 ? giant : s.scenes.reduce((m, x, k) => (rich(x) >= rich(s.scenes[m]) ? k : m), 0);
  await p.evaluate(([i, k]) => show(i, k), [i, scene]); await p.waitForFunction(() => log.includes('kairos-kids:arrived') || log.includes('kairos-kids:failed'), null, { timeout: 60000 });
  await p.waitForTimeout(250); await f.evaluate(() => __kidsStep(0.05, 40));
  const url = await f.evaluate(() => { __kidsStep(0.01, 1); const c = document.querySelector('canvas'), o = document.createElement('canvas'); o.width = 800; o.height = 600; o.getContext('2d').drawImage(c, 0, 0, 800, 600); return o.toDataURL('image/webp', 0.82); });
  writeFileSync(`${root}/kids/${s.id}.webp`, Buffer.from(url.split(',')[1], 'base64'));
}
await b.close(); server.close();
