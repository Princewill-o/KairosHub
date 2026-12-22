/**
 * Builds the Kairos props with Blockbench itself, running headless.
 *
 *   1. git clone https://github.com/JannisX11/blockbench && npm ci --ignore-scripts && npm run build-web
 *   2. BLOCKBENCH=/path/to/blockbench node scripts/build-props.mjs [prop…]
 *
 * Writes editable projects to assets-src/blockbench/*.bbmodel and one small file per prop to
 * public/world3d/props/*.glb: colours baked to vertices, parts merged by group, nothing to texture.
 * Edited a .bbmodel by hand? Run with --from-files to export your version instead of the script's.
 */
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { chromium } from 'playwright';
const root = path.resolve(import.meta.dirname, '..'), bbDir = process.env.BLOCKBENCH, src = path.join(root, 'assets-src/blockbench'), out = path.join(root, 'public/world3d/props');
if (!bbDir || !fs.existsSync(path.join(bbDir, 'dist/bundle.js'))) { console.error('Set BLOCKBENCH to a built Blockbench checkout.'); process.exit(1); }
const types = { js: 'text/javascript', html: 'text/html', css: 'text/css', svg: 'image/svg+xml', png: 'image/png', json: 'application/json' };
const server = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html'; try { const d = fs.readFileSync(path.join(bbDir, path.normalize(u))); r.setHeader('content-type', types[u.split('.').pop()] ?? 'application/octet-stream'); r.end(d); } catch { r.statusCode = 404; r.end(); } }).listen(0);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1500, height: 900 } });
await page.goto(`http://localhost:${server.address().port}/`, { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.Blockbench && window.Codecs?.gltf && window.Formats?.free && window.Mesh); await page.waitForTimeout(2500);
await page.addScriptTag({ path: path.join(root, 'scripts/blockbench-props.js') });
fs.mkdirSync(src, { recursive: true }); fs.mkdirSync(out, { recursive: true });
const args = process.argv.slice(2), fromFiles = args.includes('--from-files'), only = args.filter((a) => !a.startsWith('--')), manifest = {};

/** The smallest glTF that says it: positions and colours, indexed, one node per part. */
function glb(parts) {
  const bin = [], views = [], accessors = [], meshes = [], nodes = []; let at = 0;
  const push = (buf, target) => { const pad = (4 - buf.length % 4) % 4; views.push({ buffer: 0, byteOffset: at, byteLength: buf.length, target }); bin.push(buf, Buffer.alloc(pad)); at += buf.length + pad; return views.length - 1; };
  for (const p of parts) {
    const seen = new Map(), pos = [], col = [], idx = [];
    p.pos.forEach((v, i) => { const key = v.map((n) => n.toFixed(4)) + p.col[i]; let k = seen.get(key); if (k === undefined) { k = seen.size; seen.set(key, k); pos.push(...v); col.push(...p.col[i], 255); } idx.push(k); });
    const n = seen.size, min = [0, 1, 2].map((a) => Math.min(...pos.filter((_, i) => i % 3 === a))), max = [0, 1, 2].map((a) => Math.max(...pos.filter((_, i) => i % 3 === a)));
    const a = accessors.push({ bufferView: push(Buffer.from(new Float32Array(pos).buffer), 34962), componentType: 5126, count: n, type: 'VEC3', min: min.map(Math.fround), max: max.map(Math.fround) }) - 1;
    const c = accessors.push({ bufferView: push(Buffer.from(Uint8Array.from(col)), 34962), componentType: 5121, normalized: true, count: n, type: 'VEC4' }) - 1;
    const i = accessors.push({ bufferView: push(Buffer.from(new Uint16Array(idx).buffer), 34963), componentType: 5123, count: idx.length, type: 'SCALAR' }) - 1;
    meshes.push({ name: p.name, primitives: [{ attributes: { POSITION: a, COLOR_0: c }, indices: i }] }); nodes.push({ name: p.name, mesh: meshes.length - 1, translation: p.at });
  }
  const json = Buffer.from(JSON.stringify({ asset: { version: '2.0', generator: 'Kairos props, modelled in Blockbench' }, scene: 0, scenes: [{ nodes: nodes.map((_, i) => i) }], nodes, meshes, accessors, bufferViews: views, buffers: [{ byteLength: at }] }));
  const j = Buffer.concat([json, Buffer.alloc((4 - json.length % 4) % 4, 32)]), head = Buffer.alloc(20), bh = Buffer.alloc(8);
  head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + j.length + at, 8); head.writeUInt32LE(j.length, 12); head.writeUInt32LE(0x4e4f534a, 16); bh.writeUInt32LE(at, 0); bh.writeUInt32LE(0x4e4942, 4);
  return Buffer.concat([head, j, bh, ...bin]);
}
for (const id of await page.evaluate(() => KAIROS_PROPS)) {
  if (only.length && !only.includes(id)) continue;
  if (fromFiles) await page.evaluate(([name, text]) => { newProject(Formats.free); Codecs.project.parse(JSON.parse(text), name); }, [id, fs.readFileSync(path.join(src, `${id}.bbmodel`), 'utf8')]);
  else await page.evaluate((id) => kairosProp(id), id);
  await page.waitForTimeout(300);
  const { parts, project } = await page.evaluate(async () => {
    // Read what Blockbench drew: world positions, and each face's colour from its texture.
    Canvas.updateAll(); const c = document.createElement('canvas'), t = Texture.all[0]; c.width = t.width; c.height = t.height; const g = c.getContext('2d'); g.drawImage(t.img, 0, 0); const px = g.getImageData(0, 0, c.width, c.height).data;
    const special = { [KAIROS_PALETTE.glow]: 'glow', [KAIROS_PALETTE.tier]: 'tier', [KAIROS_PALETTE.flame]: 'glow' }, byName = {}, P = Project.texture_width, Q = Project.texture_height;
    for (const m of Mesh.all) {
      m.mesh.updateWorldMatrix(true, false); const grp = m.parent instanceof Group ? m.parent : null, at = grp ? grp.origin.map((v) => v / 16) : [0, 0, 0];
      for (const f of Object.values(m.faces)) {
        const vs = f.getSortedVertices(); if (vs.length < 3) continue;
        const uv = f.uv[vs[0]], o = (Math.floor(uv[1] / Q * c.height) * c.width + Math.floor(uv[0] / P * c.width)) * 4, rgb = [px[o], px[o + 1], px[o + 2]], hex = '#' + rgb.map((v) => v.toString(16).padStart(2, '0')).join('');
        const name = special[hex] ?? (grp ? grp.name : 'main'), k = special[hex] ? [0, 0, 0] : at, part = (byName[name] ??= { name, at: k, pos: [], col: [] }), lin = rgb.map((v) => { const s = v / 255; return Math.round((s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4) * 255); });
        const p = vs.map((q) => new THREE.Vector3(...m.vertices[q]).applyMatrix4(m.mesh.matrixWorld).toArray().map((v, i) => v / 16 - k[i]));
        for (let i = 1; i < p.length - 1; i++) { part.pos.push(p[0], p[i], p[i + 1]); part.col.push(lin, lin, lin); }
      }
    }
    return { parts: Object.values(byName), project: Codecs.project.compile({ minify: true }) };
  });
  const file = glb(parts); fs.writeFileSync(path.join(out, `${id}.glb`), file); if (!fromFiles) fs.writeFileSync(path.join(src, `${id}.bbmodel`), project);
  manifest[id] = { triangles: parts.reduce((n, p) => n + p.pos.length / 3, 0), bytes: file.length, parts: parts.map((p) => p.name) }; console.log(id, JSON.stringify(manifest[id]));
  if (id === 'blessing-box' && !fromFiles) for (const [tier, colour] of Object.entries({ gold: '#f2c84b', diamond: '#5fd3e6', emerald: '#3fcf7a', obsidian: '#4a2f6b' })) {
    // Pictures of the box in each colour, for the menus.
    await page.evaluate((c) => { KAIROS_PALETTE.tier = c; kairosProp('blessing-box'); const v = Preview.selected; v.camera.position.set(17, 17, 27); v.controls.target.set(0, 7, 0); v.controls.update(); unselectAll?.(); }, colour); await page.waitForTimeout(400);
    const url = await page.evaluate(() => new Promise((r) => Screencam.screenshotPreview(Preview.selected, { crop: true }, async (d) => { const i = new Image(); i.src = d; await i.decode(); const c = document.createElement('canvas'), s = 320 / Math.max(i.width, i.height); c.width = c.height = 320; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, (320 - i.width * s) / 2, (320 - i.height * s) / 2, i.width * s, i.height * s); r(c.toDataURL('image/webp', 0.86)); })));
    fs.writeFileSync(path.join(out, `box-${tier}.webp`), Buffer.from(url.split(',')[1], 'base64'));
  }
  if (process.env.SHOTS) {
    await page.evaluate(() => { const b = new THREE.Box3(); Mesh.all.forEach((m) => b.expandByObject(m.mesh)); const c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()).length(), v = Preview.selected; v.camera.position.set(c.x + s * .62, c.y + s * .42, c.z + s * .95); v.controls.target.copy(c); v.controls.update(); unselectAll?.(); }); await page.waitForTimeout(300);
    const shot = await page.evaluate(() => new Promise((r) => Screencam.screenshotPreview(Preview.selected, { crop: false }, r))); fs.writeFileSync(path.join(process.env.SHOTS, `${id}.png`), Buffer.from(shot.split(',')[1], 'base64'));
  }
}
if (process.env.SHOTS) await page.screenshot({ path: path.join(process.env.SHOTS, '_app.png') });
await browser.close(); server.close();
