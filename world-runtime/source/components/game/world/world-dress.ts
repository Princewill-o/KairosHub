/**
 * The finishing pass every world goes through (docs/design/art-bible.md, "Worlds").
 * Outdoors: a graded sky, drifting low-poly clouds, grass, flowers, pebbles and shrubs.
 * Indoors: ceilings with lamps, panelled walls, pictures, a rug or floor inlay and plants.
 * Everything here is original geometry, merged into a couple of meshes per world.
 */
import * as THREE from "three";
import { TILE, type WorldMap } from "@/game/core/world";

type Bend = (m: THREE.Material) => void;
const noise = (x: number, y: number, k = 0) => { const n = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453; return n - Math.floor(n); };
const WALL = "#WG";

/** Adds coloured pieces to one list, then makes a single mesh of them. */
class Kit {
  pos: number[] = []; col: number[] = []; private c = new THREE.Color(); private v = new THREE.Vector3();
  tri(a: number[], b: number[], c: number[], hex: string) { this.c.set(hex); this.pos.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) this.col.push(this.c.r, this.c.g, this.c.b); }
  quad(a: number[], b: number[], c: number[], d: number[], hex: string) { this.tri(a, b, c, hex); this.tri(a, c, d, hex); }
  add(g: THREE.BufferGeometry, m: THREE.Matrix4, hex: string, vary = 0) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { if (i % 3 === 0) { this.c.set(hex); if (vary) this.c.offsetHSL(0, 0, (noise(this.pos.length, i) - 0.5) * vary); } this.v.fromBufferAttribute(p, i).applyMatrix4(m); this.pos.push(this.v.x, this.v.y, this.v.z); this.col.push(this.c.r, this.c.g, this.c.b); } }
  mesh(bend: Bend | null, o: { glow?: boolean; shadow?: boolean } = {}) {
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(this.col, 3)); g.computeVertexNormals();
    const m = o.glow ? new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }) : new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9 }); bend?.(m);
    const mesh = new THREE.Mesh(g, m); mesh.castShadow = !!o.shadow; mesh.receiveShadow = !o.glow; mesh.frustumCulled = false; mesh.name = "dress"; return mesh;
  }
}
const at = (x: number, y: number, z: number, sx: number, sy = sx, sz = sx, turn = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn), new THREE.Vector3(sx, sy, sz));
const flat = (g: THREE.BufferGeometry) => (g.index ? g.toNonIndexed() : g);

/** Which grass tiles get what. Pure, so tests can check doors and paths stay clear. */
export function groundPlan(map: Pick<WorldMap, "tiles" | "rows" | "cols" | "portals">, holes = new Set<string>()) {
  const out: { x: number; z: number; kind: "tuft" | "flower" | "pebble" | "shrub"; k: number }[] = [], T = map.tiles;
  const clear = (x: number, y: number) => !map.portals.some((p) => { const px = p.rect.x / TILE, py = p.rect.y / TILE, w = p.rect.w / TILE, h = p.rect.h / TILE; return x + 1 > px - 1 && x < px + w + 1 && y + 1 > py - 1 && y < py + h + 1; });
  for (let y = 0; y < map.rows; y++) for (let x = 0; x < map.cols; x++) {
    const ch = T[y]?.[x]; if (!ch || !"gfk".includes(ch) || holes.has(`${x},${y}`) || !clear(x, y)) continue;
    const r = noise(x, y), patch = Math.sin(x * 0.42 + y * 0.17) + Math.cos(y * 0.37 - x * 0.11), solid = (dx: number, dy: number) => T[y + dy]?.[x + dx] === "#";
    for (let i = 0; i < (r < 0.35 ? 2 : r < 0.75 ? 1 : 0); i++) out.push({ x: x + 0.12 + noise(x, y, i + 1) * 0.76, z: y + 0.12 + noise(x, y, i + 9) * 0.76, kind: "tuft", k: noise(x, y, i + 20) });
    if (patch > 1.05) for (let i = 0; i < 3; i++) out.push({ x: x + 0.1 + noise(x, y, i + 30) * 0.8, z: y + 0.1 + noise(x, y, i + 40) * 0.8, kind: "flower", k: noise(Math.floor(x / 5), Math.floor(y / 5), 3) });
    if (r > 0.965) out.push({ x: x + 0.5, z: y + 0.5, kind: "pebble", k: r });
    if ((solid(1, 0) || solid(-1, 0) || solid(0, -1)) && noise(x, y, 50) < 0.4) out.push({ x: x + (solid(1, 0) ? 0.72 : solid(-1, 0) ? 0.28 : 0.5), z: y + (solid(0, -1) ? 0.28 : 0.5), kind: "shrub", k: noise(x, y, 51) });
  }
  return out;
}

const PATCH = 14, NEAR = 40;
const PETALS = ["#ff8fa8", "#ffd45c", "#ffffff", "#b79bff", "#ff9d5c"];
function ground(world: THREE.Object3D, map: WorldMap, bend: Bend, holes: Set<string>) {
  // Grass and flowers go in their own mesh that never touches the depth buffer, so the ink pass leaves them soft.
  // Split into 14-tile patches: only the ones near the viewer are drawn, so big maps stay light on phones.
  const patches = new Map<string, { kit: Kit; soft: Kit; x: number; z: number }>(), patchAt = (x: number, z: number) => { const px = Math.floor(x / PATCH), pz = Math.floor(z / PATCH), id = `${px},${pz}`; let q = patches.get(id); if (!q) patches.set(id, q = { kit: new Kit(), soft: new Kit(), x: (px + 0.5) * PATCH, z: (pz + 0.5) * PATCH }); return q; };
  const blade = flat(new THREE.ConeGeometry(0.5, 1, 3)), ball = new THREE.IcosahedronGeometry(1, 0), bud = new THREE.OctahedronGeometry(1, 0), y0 = 0.05, m = new THREE.Matrix4(), lean = new THREE.Matrix4();
  for (const p of groundPlan(map, holes)) {
    const { kit, soft } = patchAt(p.x, p.z);
    if (p.kind === "tuft") for (let i = 0; i < 3; i++) { const h = 0.13 + p.k * 0.1 - i * 0.02, a = p.k * 9 + i * 2.1; m.copy(at(p.x + Math.cos(a) * 0.045, y0 + h / 2, p.z + Math.sin(a) * 0.045, 0.055, h, 0.055, a)).multiply(lean.makeRotationZ(0.24)); soft.add(blade, m, ["#6fae52", "#7dbb5c", "#5e9c48"][i]); }
    else if (p.kind === "flower") { soft.add(blade, at(p.x, y0 + 0.07, p.z, 0.025, 0.16, 0.025), "#4f8a40"); soft.add(bud, at(p.x, y0 + 0.17, p.z, 0.055, 0.035, 0.055, p.k * 6), PETALS[Math.floor(p.k * PETALS.length)], 0.06); soft.add(bud, at(p.x, y0 + 0.195, p.z, 0.02), "#ffbe3d"); }
    else if (p.kind === "pebble") { kit.add(ball, at(p.x, y0 + 0.05, p.z, 0.16, 0.1, 0.13, p.k * 50), "#b9b4aa", 0.1); kit.add(ball, at(p.x + 0.19, y0 + 0.03, p.z + 0.06, 0.08, 0.06, 0.08), "#cbc6bb", 0.08); }
    else { const c = p.k < 0.5 ? "#5f9e4c" : "#4d8d57"; kit.add(ball, at(p.x, y0 + 0.17, p.z, 0.27, 0.23, 0.25, p.k * 6), c, 0.09); kit.add(ball, at(p.x + 0.17, y0 + 0.12, p.z + 0.13, 0.17, 0.15, 0.17, p.k * 9), c, 0.09); if (p.k > 0.7) for (let i = 0; i < 4; i++) kit.add(bud, at(p.x + Math.cos(i * 1.7) * 0.18, y0 + 0.28 + 0.04 * (i % 2), p.z + 0.1 + Math.sin(i * 1.7) * 0.14, 0.035), PETALS[Math.floor(p.k * 50) % 5]); }
  }
  const drawn: { mesh: THREE.Mesh; x: number; z: number }[] = [], tuftMat = { current: null as THREE.Material | null }, solidMat = { current: null as THREE.Material | null };
  for (const q of patches.values()) for (const [k, soft, shared] of [[q.kit, false, solidMat], [q.soft, true, tuftMat]] as const) {
    if (!k.pos.length) continue; const mesh = k.mesh(shared.current ? null : bend);
    if (shared.current) { (mesh.material as THREE.Material).dispose(); mesh.material = shared.current; } else shared.current = mesh.material as THREE.Material;
    if (soft) { shared.current.depthWrite = false; mesh.renderOrder = 1; } world.add(mesh); drawn.push({ mesh, x: q.x, z: q.z });
  }
  return (camera: THREE.Camera) => { for (const d of drawn) d.mesh.visible = Math.hypot(d.x - camera.position.x, d.z - camera.position.z) < NEAR; };
}

/** A graded dome plus faceted clouds that travel with the viewer, so they never run out. */
function sky(scene: THREE.Scene) {
  const g = new THREE.Group(); g.name = "sky";
  const u = { low: { value: new THREE.Color() }, high: { value: new THREE.Color() } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(240, 20, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u, vertexShader: "varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }", fragmentShader: "uniform vec3 low; uniform vec3 high; varying float h; void main(){ gl_FragColor = vec4(mix(low, high, smoothstep(0.02, 0.55, h)), 1.); }" }));
  dome.renderOrder = -10; dome.frustumCulled = false; g.add(dome);
  const kit = new Kit(), ball = new THREE.IcosahedronGeometry(1, 1);
  for (let i = 0; i < 13; i++) { const a = (i / 13) * Math.PI * 2 + noise(i, 1), d = 62 + noise(i, 2) * 46, y = 21 + noise(i, 3) * 17, s = 3 + noise(i, 4) * 3.2, n = 3 + Math.floor(noise(i, 5) * 3); for (let j = 0; j < n; j++) { const o = (j - (n - 1) / 2) * s * 0.95, r = s * (1 - Math.abs(j - (n - 1) / 2) * 0.24); kit.add(ball, at(Math.cos(a) * d - Math.sin(a) * o, y + r * 0.12, Math.sin(a) * d + Math.cos(a) * o, r, r * 0.5, r, i + j), "#ffffff"); } }
  const cloud = kit.mesh(null), cm = cloud.material as THREE.MeshStandardMaterial; cm.fog = false; cm.emissive = new THREE.Color("#ffffff"); cm.emissiveIntensity = 0.28; cloud.receiveShadow = false; cloud.renderOrder = -9; g.add(cloud); scene.add(g);
  const deep = new THREE.Color("#4f9be0"), white = new THREE.Color("#ffffff");
  return (secs: number, camera: THREE.Camera) => {
    g.position.set(camera.position.x, 0, camera.position.z); cloud.rotation.y = secs * 0.0035;
    const base = scene.background; if (!(base instanceof THREE.Color)) return;
    const light = (base.r + base.g + base.b) / 3; u.low.value.copy(base).lerp(white, 0.22 * light); u.high.value.copy(base).multiply(deep).lerp(base, 0.35); cm.color.copy(base).lerp(white, 0.25 + 0.6 * light); cm.emissive.copy(cm.color); cm.emissiveIntensity = 0.12 + 0.24 * light;
  };
}

interface Room { panel: string; rail: string; ceiling: [string, string]; lamp: string; rug: [string, string, string]; art: boolean; backdrop: string }
const ROOM: Record<string, Room> = {
  home: { panel: "#a9bfae", rail: "#fff8ea", ceiling: ["#fbf3e4", "#f3e8d3"], lamp: "#fff0c4", rug: ["#7a4fa8", "#f2c84b", "#f7ecd8"], art: true, backdrop: "#e7dfd0" },
  office: { panel: "#6f8fa6", rail: "#f4efe4", ceiling: ["#f1eee6", "#e6e2d8"], lamp: "#fff6df", rug: ["#3f5f7d", "#f2c84b", "#dfe8ee"], art: true, backdrop: "#d5d8e2" },
  hospital: { panel: "#8cc9bf", rail: "#ffffff", ceiling: ["#f6fbfa", "#e8f3f0"], lamp: "#f4ffff", rug: ["#58b0a4", "#ffffff", "#d9f0ec"], art: true, backdrop: "#dcecea" },
  court: { panel: "#8a5a3a", rail: "#d9a860", ceiling: ["#efe4d0", "#e2d3b8"], lamp: "#ffe7b0", rug: ["#7a2d3c", "#d9a860", "#a6485a"], art: true, backdrop: "#d9cbb8" },
  prison: { panel: "#6f8478", rail: "#a9b5a8", ceiling: ["#aeb4b4", "#a2a9a9"], lamp: "#f1f6e8", rug: ["#8f9a94", "#c7ccc6", "#a5afa8"], art: false, backdrop: "#8d939c" },
  lobby: { panel: "#7a4fa8", rail: "#ffd45c", ceiling: ["#4a3570", "#3f2d61"], lamp: "#ffe9a8", rug: ["#5b2f96", "#ffd45c", "#8a63c4"], art: true, backdrop: "#4b3a6b" },
  mall: { panel: "#e98f6a", rail: "#fff8ea", ceiling: ["#fff6e6", "#fbe9d0"], lamp: "#fff4cf", rug: ["#e98f6a", "#fff3d6", "#f6c65b"], art: true, backdrop: "#f3e6d3" },
  church: { panel: "#8a63c4", rail: "#ffd45c", ceiling: ["#f3e9d8", "#e7d9c2"], lamp: "#ffeebd", rug: ["#5b2f96", "#ffd45c", "#8a63c4"], art: false, backdrop: "#d8c9b4" },
  airport: { panel: "#4a86c4", rail: "#ffd45c", ceiling: ["#eef4f8", "#dfe9f0"], lamp: "#ffffff", rug: ["#3f78b5", "#ffd45c", "#cfe2f0"], art: true, backdrop: "#a9def2" },
  station: { panel: "#3f5fb0", rail: "#ffffff", ceiling: ["#ece7da", "#ddd6c6"], lamp: "#fff7dc", rug: ["#000000", "#000000", "#000000"], art: false, backdrop: "#4a4560" },
};
export const roomStyle = (map: Pick<WorldMap, "id" | "kind"> & { lobby?: { style?: string } }): keyof typeof ROOM | null =>
  ["train", "flight", "ferry"].includes(map.kind) || /^(flight|ferry|train)/.test(map.id) ? null : map.id.startsWith("airport") ? "airport" : map.lobby ? (map.lobby.style === "mall" ? "mall" : "lobby") : map.id === "mall" ? "mall" : map.kind in ROOM ? map.kind : "office";
export const backdropFor = (map: WorldMap) => { const s = roomStyle(map as never); return s ? ROOM[s].backdrop : "#1d1a2b"; };

/** The biggest empty stretch of floor: where a rug belongs. */
export function openFloor(tiles: string[], free: (x: number, y: number) => boolean) {
  const H = tiles.length, W = tiles[0].length, up = new Array(W).fill(0); let best = { x: 0, y: 0, w: 0, h: 0 };
  for (let y = 0; y < H; y++) { for (let x = 0; x < W; x++) up[x] = free(x, y) ? up[x] + 1 : 0; for (let x = 0; x < W; x++) { let low = 99; for (let w = 0; x + w < W && up[x + w]; w++) { low = Math.min(low, up[x + w]); if (low * (w + 1) > best.w * best.h && low >= 2 && w >= 1) best = { x, y: y - low + 1, w: w + 1, h: low }; } } }
  return best;
}

function indoors(world: THREE.Object3D, map: WorldMap, bend: Bend, plant: (x: number, z: number) => void, built: boolean, tall: boolean) {
  const id = roomStyle(map as never); if (!id) return; const R = ROOM[id], T = map.tiles, H = T.length, W = T[0].length, kit = new Kit(), lamps = new Kit();
  const wall = (x: number, y: number) => WALL.includes(T[y]?.[x] ?? "#"), door = (x: number, y: number, by = 1) => map.portals.some((p) => { const px = p.rect.x / TILE, py = p.rect.y / TILE; return x + 1 > px - by && x < px + p.rect.w / TILE + by && y + 1 > py - by && y < py + p.rect.h / TILE + by; });
  // Ceiling: faces point down only, so the overhead camera still looks straight in.
  const top = tall ? 7.6 : id === "station" ? 4.3 : 3.04, step = tall ? 2 : 1, inside = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && (built || !wall(x, y) || (x > 0 && y > 0 && x < W - 1 && y < H - 1));
  for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) if (inside(x, y)) kit.quad([x, top, y], [x + step, top, y], [x + step, top, y + step], [x, top, y + step], R.ceiling[((x + y) / step) % 2 ? 1 : 0]);
  const beam = tall ? 4 : 5; for (let x = beam; x < W - 1; x += beam) kit.quad([x - 0.12, top - 0.05, 0], [x + 0.12, top - 0.05, 0], [x + 0.12, top - 0.05, H], [x - 0.12, top - 0.05, H], R.rail);
  const rod = flat(new THREE.CylinderGeometry(1, 1, 1, 4)), shade = flat(new THREE.CylinderGeometry(0.45, 1, 1, 6, 1, true)), glow = new THREE.OctahedronGeometry(1, 0);
  const pend = (x: number, z: number, drop: number, s: number) => { kit.add(rod, at(x, top - drop / 2, z, 0.015, drop, 0.015), "#3b3145"); kit.add(shade, at(x, top - drop, z, 0.24 * s, 0.2 * s, 0.24 * s), R.rail, 0.05); lamps.add(glow, at(x, top - drop - 0.07 * s, z, 0.13 * s, 0.09 * s, 0.13 * s), R.lamp); };
  for (let z = tall ? 4 : 2.5; z < H - 1; z += tall ? 5 : 4) for (let x = beam / 2; x < W - 1; x += beam) if (inside(Math.floor(x), Math.floor(z))) { if (tall) { if (x < W * 0.25 || x > W * 0.75) pend(x, z, 2.2, 1.7); else lamps.quad([x - 1, top - 0.03, z - 0.2], [x + 1, top - 0.03, z - 0.2], [x + 1, top - 0.03, z + 0.2], [x - 1, top - 0.03, z + 0.2], R.lamp); } else lamps.quad([x - 0.75, top - 0.03, z - 0.16], [x + 0.75, top - 0.03, z - 0.16], [x + 0.75, top - 0.03, z + 0.16], [x - 0.75, top - 0.03, z + 0.16], R.lamp); }
  if (tall) for (const [a, b, c, d] of [[0, 0, W, 0], [W, 0, W, H], [W, H, 0, H], [0, H, 0, 0]]) kit.quad([a, 5.9, b], [c, 5.9, d], [c, top, d], [a, top, b], "#efe3cf");
  if (built) { world.add(kit.mesh(bend), lamps.mesh(bend, { glow: true })); return; }
  // Panelling, a rail and pictures on each wall you can see the face of.
  const E = 0.035; let n = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const last = y === H - 1, skin = "#" + new THREE.Color(R.panel).lerp(new THREE.Color("#fff6e8"), 0.72).getHexString();
    // The front wall is cut low so the overhead camera can see in; from inside, a one-sided skin finishes it.
    if (last && !wall(x, y)) { const z = y - E; kit.quad([x + 1, 2.3, z], [x, 2.3, z], [x, top, z], [x + 1, top, z], skin);
      // A door in the gap: frame, two panels, a push plate and a green way-out sign.
      const d = (u0: number, u1: number, a: number, b: number, e: number, c: string) => kit.quad([x + 1 - u0, a, z - e], [x + 1 - u1, a, z - e], [x + 1 - u1, b, z - e], [x + 1 - u0, b, z - e], c);
      d(0, 1, 0, 2.3, 0, "#8a5a36"); d(0.05, 0.95, 0.06, 2.22, 0.01, id === "home" ? "#b5764a" : "#5f7f9a"); d(0.18, 0.82, 1.2, 2.05, 0.02, "#bfe6f2"); d(0.18, 0.82, 0.25, 1.02, 0.02, id === "home" ? "#a0643c" : "#53718a"); d(0.84, 0.92, 1, 1.18, 0.03, "#f2c84b"); if (id !== "home" && id !== "prison") { d(0.2, 0.8, 2.42, 2.66, 0.02, "#2f9d5c"); d(0.3, 0.55, 2.51, 2.57, 0.03, "#ffffff"); } continue; }
    if (!wall(x, y) || T[y][x] === "G") continue;
    const north = y > 0 && !wall(x, y - 1), south = y + 1 < H && !wall(x, y + 1), east = x + 1 < W && !wall(x + 1, y), west = x > 0 && !wall(x - 1, y);
    const face = (p: (u: number, h: number, e: number) => number[], a: string) => {
      const q = (u0: number, u1: number, h0: number, h1: number, e: number, c: string) => kit.quad(p(u0, h0, e), p(u1, h0, e), p(u1, h1, e), p(u0, h1, e), c);
      q(0, 1, 0.25, 0.98, E, R.panel); q(0.08, 0.92, 0.36, 0.86, E + 0.012, a); q(0, 1, 0.98, 1.06, E + 0.03, R.rail); q(0, 1, 2.84, 3, E + 0.02, R.rail);
      return q;
    };
    const soft = "#" + new THREE.Color(R.panel).lerp(new THREE.Color("#ffffff"), 0.16).getHexString();
    if (south) {
      const q = face((u, h, e) => [x + u, h, y + 1 + e], soft);
      if (R.art && T[y][x] === "#" && ++n % 5 === 2 && !door(x, y + 1) && T[y][x - 1] !== "W" && T[y][x + 1] !== "W") {
        const k = n % 3, bg = ["#f6c98a", "#a9d5e8", "#e6d3f2"][k]; q(0.06, 0.94, 1.36, 2.36, E, "#5b4028"); q(0.12, 0.88, 1.43, 2.29, E + 0.012, bg); const z = y + 1 + E + 0.022, t = (a: number[], b: number[], c: number[], hex: string) => kit.tri([x + a[0], a[1], z], [x + b[0], b[1], z], [x + c[0], c[1], z], hex);
        if (k === 0) { t([0.12, 1.43], [0.88, 1.43], [0.36, 1.98], "#8a5aa8"); t([0.4, 1.43], [0.88, 1.43], [0.68, 1.82], "#6b3fa0"); q(0.56, 0.72, 1.98, 2.14, E + 0.024, "#fff3c9"); } else if (k === 1) { t([0.12, 1.43], [0.88, 1.43], [0.5, 1.7], "#5a9e6a"); t([0.3, 1.6], [0.7, 1.6], [0.5, 2.12], "#3f7f52"); } else { q(0.46, 0.54, 1.52, 2.16, E + 0.024, "#6b3fa0"); q(0.33, 0.67, 1.88, 1.96, E + 0.026, "#6b3fa0"); }
      }
    }
    if (north) { const p = (u: number, h: number, e: number) => [x + 1 - u, h, y - e]; if (last) kit.quad(p(0, 0, E - 0.01), p(1, 0, E - 0.01), p(1, top, E - 0.01), p(0, top, E - 0.01), skin); const q = face(p, soft); if (last && R.art && x % 4 === 2 && !door(x, y, 1)) { q(0.08, 0.92, 1.3, 2.4, E + 0.01, R.rail); q(0.15, 0.85, 1.37, 2.33, E + 0.02, "#b9e0f0"); q(0.46, 0.54, 1.37, 2.33, E + 0.03, R.rail); } }
    if (east) face((u, h, e) => [x + 1 + e, h, y + 1 - u], soft);
    if (west) face((u, h, e) => [x - e, h, y + u], soft);
  }
  // Rug, with a lamp over it.
  if (id !== "station") {
    const walk = (x: number, y: number) => ".,-Xm_l".includes(T[y]?.[x] ?? "#"), o = openFloor(T, (x, y) => walk(x, y) && !door(x, y, 0)); 
    if (o.w >= 3 && o.h >= 3) {
      const w = Math.min(o.w - 0.8, id === "home" ? 4.4 : 6), h = Math.min(o.h - 0.8, id === "home" ? 3 : 3.6), cx = o.x + o.w / 2, cz = o.y + o.h / 2, r = (i: number, y: number, c: string) => kit.quad([cx - w / 2 + i, y, cz - h / 2 + i], [cx - w / 2 + i, y, cz + h / 2 - i], [cx + w / 2 - i, y, cz + h / 2 - i], [cx + w / 2 - i, y, cz - h / 2 + i], c);
      r(0, 0.034, R.rug[0]); r(0.16, 0.038, R.rug[1]); r(0.26, 0.042, R.rug[0]);
const s = h * 0.3; for (const [k, c] of [[1, R.rug[1]], [0.78, R.rug[2]], [0.4, R.rug[0]]] as const) kit.quad([cx - s * 1.5 * k, 0.05 - k * 0.004, cz], [cx, 0.05 - k * 0.004, cz + s * k], [cx + s * 1.5 * k, 0.05 - k * 0.004, cz], [cx, 0.05 - k * 0.004, cz - s * k], c);
      if (id === "home") pend(cx, cz, 0.55, 1.35);
    }
  }
  // Plants in the corners nobody walks through.
  let plants = 0; for (let y = 1; y < H - 1 && plants < 8; y++) for (let x = 1; x < W - 1; x++) if (".,-Xm".includes(T[y][x]) && wall(x, y - 1) && (wall(x - 1, y) || wall(x + 1, y)) && !door(x, y) && R.art) { plant(x + (wall(x - 1, y) ? 0.38 : 0.62), y + 0.38); plants++; }
  world.add(kit.mesh(bend), lamps.mesh(bend, { glow: true }));
}

export function dressWorld(scene: THREE.Scene, world: THREE.Object3D, map: WorldMap, o: { bend: Bend; holes: Set<string>; indoors: boolean; outdoors: boolean; built: boolean; tall: boolean; plant: (x: number, z: number) => void }) {
  if (o.indoors) indoors(world, map, o.bend, o.plant, o.built, o.tall);
  const near = o.outdoors && !o.indoors ? ground(world, map, o.bend, o.holes) : () => {}, above = o.indoors ? () => {} : sky(scene);
  return (secs: number, camera: THREE.Camera) => { near(camera); above(secs, camera); };
}
