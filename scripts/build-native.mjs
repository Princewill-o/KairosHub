// Assemble native/www: the whole platform, ready to sit inside the iOS and Android apps.
import './build-world.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'native/www');
const site = (process.env.KAIROS_SITE || 'https://kairos-games.vercel.app').replace(/\/$/, '');
if (!/^https:\/\//.test(site)) throw Error('KAIROS_SITE must be an https address.');
const skip = new Set(['sw.js', 'unity-build', 'build-manifest.json']);
await fs.rm(out, { recursive: true, force: true });
await fs.cp(path.join(root, 'public'), out, { recursive: true, filter: (f) => !skip.has(path.basename(f)) && !path.basename(f).startsWith('.') });
await fs.writeFile(path.join(out, 'native.js'), (await fs.readFile(path.join(root, 'native/native.js'), 'utf8')).replace('__SITE__', site));
let pages = 0;
for (const f of await fs.readdir(out, { recursive: true })) {
  if (!f.endsWith('.html')) continue;
  const file = path.join(out, f), html = await fs.readFile(file, 'utf8');
  if (!/<head>/.test(html)) continue;
  await fs.writeFile(file, html.replace('<head>', '<head><script src="/native.js"></script>')); pages++;
}
console.log(`Native app files ready in native/www (${pages} pages, online services from ${site}).`);
