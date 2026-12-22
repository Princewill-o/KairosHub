// Redraws the pictures of people used in menus, from the same 3D models as the game.
//   node scripts/capture-people.mjs studio            → public/studio/*.webp (character studio buttons)
//   node scripts/capture-people.mjs portraits [ids]   → public/skins/portraits/*.webp (wardrobe)
import { build } from 'esbuild';
import { chromium } from 'playwright';
import http from 'node:http';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const root = new URL('..', import.meta.url).pathname, [what = 'studio', ids = ''] = process.argv.slice(2);
const { outputFiles: [js] } = await build({ entryPoints: [root + 'scripts/capture-people.entry.ts'], bundle: true, write: false, format: 'iife', alias: { '@': root + 'world-runtime/source' }, define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'error' });
const server = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') return r.setHeader('content-type', 'text/html').end('<!doctype html><script src="/people.js"></script>'); if (u === '/people.js') return r.end(js.text); try { r.end(readFileSync(root + 'public' + u.replace(/\.\./g, ''))); } catch { r.statusCode = 404; r.end(); } }).listen(0);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage();
p.on('pageerror', (e) => console.error(e.message)); await p.goto(`http://localhost:${server.address().port}/`); await p.waitForFunction(() => window.ready);
const out = what === 'studio' ? await p.evaluate(() => studio(132)) : await p.evaluate((only) => portraits(192, only), ids ? ids.split(',') : []);
const dir = root + (what === 'studio' ? 'public/studio/' : 'public/skins/portraits/'); mkdirSync(dir, { recursive: true });
for (const [k, u] of Object.entries(out)) writeFileSync(`${dir}${k}.webp`, Buffer.from(u.split(',')[1], 'base64'));
console.log(Object.keys(out).length, 'pictures'); await b.close(); server.close();
