/**
 * The place each LTBS story happens in, built in code: David's hills, Ruth's harvest land,
 * Esther's palace hall and Daniel's Babylon, with the rock den for its last chapter.
 * Tiles: the walkway is x 11-19, z 2-24. Everything here stays clear of it.
 */
import * as THREE from "three";
import { carved, tapered } from "../soft-shapes";

export type LandKind = "hills" | "harvest" | "palace" | "babylon" | "den" | "wilds";
export const landFor = (story: string, chapter: number): LandKind => story === "david" ? (chapter === 5 ? "wilds" : "hills") : story === "ruth" ? "harvest" : story === "esther" ? "palace" : chapter === 5 ? "den" : "babylon";
const LAND: Record<LandKind, { ground: string[]; path: string[]; edge: string; far: string[]; green: boolean }> = {
  hills: { ground: ["#8fc25a", "#9acb63", "#84b752"], path: ["#e6cf98", "#ddc48b"], edge: "#cbb27a", far: ["#7fb257", "#6fa34f", "#95c26a"], green: true },
  harvest: { ground: ["#c9bf5c", "#d6c968", "#b9b554"], path: ["#ecd6a0", "#e2c98f"], edge: "#cfae6c", far: ["#a9b45a", "#c7b85e", "#8fa852"], green: true },
  wilds: { ground: ["#d8bd84", "#e0c68f", "#ccb077"], path: ["#ecd9ac", "#e3cd9b"], edge: "#bb9b63", far: ["#c79a63", "#b98a55", "#d5ab74"], green: false },
  palace: { ground: ["#efe4cf", "#d9c7a8"], path: ["#6b3fa0", "#7a4db2"], edge: "#e8b93e", far: ["#e2cfa9", "#d6bf94"], green: false },
  babylon: { ground: ["#e6c896", "#dcbb86"], path: ["#e9dcc0", "#dccba8"], edge: "#2f6fb5", far: ["#dcbb86", "#cfab74"], green: false },
  den: { ground: ["#a58d72", "#b0987c", "#998267"], path: ["#bca587", "#b19a7c"], edge: "#8a745b", far: ["#8f7a66", "#7f6b58"], green: false },
};
const rnd = (n: number) => { const s = Math.sin(n * 91.7 + 13.1) * 43758.5; return s - Math.floor(s); };
export const isGreen = (k: LandKind) => LAND[k].green;

export function buildStoryLand(parent: THREE.Object3D, kind: LandKind) {
  const L = LAND[kind], g = new THREE.Group(), mats = new Map<string, THREE.MeshStandardMaterial>(), glow = new Map<string, THREE.MeshBasicMaterial>(); parent.add(g);
  const mat = (c: string) => { let m = mats.get(c); if (!m) mats.set(c, m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, flatShading: true })); return m; };
  const add = (geo: THREE.BufferGeometry, c: string, x: number, y: number, z: number, turn = 0, lit = false) => { let m: THREE.Material = mat(c); if (lit) { m = glow.get(c) ?? new THREE.MeshBasicMaterial({ color: c, toneMapped: false }); glow.set(c, m as THREE.MeshBasicMaterial); } const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.y = turn; g.add(o); return o; };
  const box = (c: string, x: number, y: number, z: number, w: number, h: number, d: number, turn = 0) => add(carved(w, h, d), c, x, y + h / 2, z, turn);

  // Floor: coloured tiles in one mesh, with the path marked out by an edge.
  const pos: number[] = [], col: number[] = [], c = new THREE.Color();
  const quad = (x0: number, z0: number, x1: number, z1: number, y: number, hex: string) => { pos.push(x0, y, z0, x0, y, z1, x1, y, z1, x0, y, z0, x1, y, z1, x1, y, z0); c.set(hex); for (let i = 0; i < 6; i++) col.push(c.r, c.g, c.b); };
  const formal = kind === "palace" || kind === "babylon", step = formal ? 1.5 : 1;
  for (let z = -9; z < 39; z += step) for (let x = -12; x < 42; x += step) { const i = Math.round(x * 3 + z * 7); quad(x, z, x + step, z + step, 0, L.ground[formal ? Math.abs(Math.round(x / step) + Math.round(z / step)) % L.ground.length : Math.floor(rnd(i) * L.ground.length)]); }
  quad(-90, -90, 120, 120, -0.07, L.ground[0]);
  const wind = (z: number) => (formal ? 0 : Math.sin(z * 0.42) * 0.55);
  for (let z = 1; z < 26; z += 1) { const a = wind(z), b = wind(z + 1), w = formal ? 1.7 : 1.55, strip = (l: number, r: number, y: number, hex: string) => { pos.push(15 + a + l, y, z, 15 + b + l, y, z + 1, 15 + b + r, y, z + 1, 15 + a + l, y, z, 15 + b + r, y, z + 1, 15 + a + r, y, z); c.set(hex); for (let i = 0; i < 6; i++) col.push(c.r, c.g, c.b); }; strip(-w - 0.2, w + 0.2, 0.012, L.edge); strip(-w, w, 0.02, L.path[z % 2]); if (kind === "palace") strip(-w + 0.22, -w + 0.34, 0.026, L.edge), strip(w - 0.34, w - 0.22, 0.026, L.edge); if (kind === "babylon" && z % 2) { quad(14.55, z + 0.25, 15.45, z + 0.75, 0.027, "#2f6fb5"); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
  g.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true })));

  const tree = (x: number, z: number, s: number, i: number, hexes: string[]) => { add(new THREE.CylinderGeometry(0.13 * s, 0.24 * s, 1.5 * s, 6), "#8a5f3b", x, 0.75 * s, z); for (let k = 0; k < 3; k++) { const r = (1.15 - k * 0.27) * s, o = add(new THREE.CylinderGeometry(r * 0.52, r, 0.8 * s, 7), hexes[k % hexes.length], x, (1.6 + k * 0.62) * s, z, i + k * 0.5); o.rotation.z = (rnd(i + k) - 0.5) * 0.1; } };
  const rock = (x: number, z: number, s: number, hex: string, i: number) => { const o = add(new THREE.DodecahedronGeometry(s, 0), hex, x, s * 0.45, z, i); o.scale.y = 0.75; };
  const hill = (x: number, z: number, w: number, h: number, hex: string, i: number) => { const o = add(new THREE.IcosahedronGeometry(1, 1), hex, x, -h * 0.25, z, i); o.scale.set(w, h, w * 0.7); };

  if (kind === "hills" || kind === "harvest" || kind === "wilds") {
    for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI * 2, far = 30 + rnd(i) * 9; hill(15 + Math.cos(a) * far, 13 + Math.sin(a) * far, 9 + rnd(i * 3) * 5, 5 + rnd(i * 5) * (kind === "wilds" ? 8 : 5), L.far[i % L.far.length], i); }
    const spots: [number, number][] = [[1, 3], [3, -1], [7, -3], [22, -3], [27, 0], [29, 5], [30, 11], [0, 10], [-1, 17], [30, 19], [1, 25], [27, 26], [12, -5], [18, -6]];
    if (kind === "wilds") spots.forEach(([x, z], i) => { const h = 2.2 + rnd(i) * 3.2; add(tapered(2.6 + rnd(i * 3) * 1.4, h, 2.2, 0.55), ["#c79a63", "#b98a55", "#d5ab74"][i % 3], x, h / 2, z, rnd(i * 7) * 3); });
    else spots.forEach(([x, z], i) => tree(x, z, 1.15 + rnd(i) * 0.6, i, kind === "hills" ? ["#5f9e4c", "#73b158", "#8cc566"] : ["#7f9a45", "#93ab4e", "#a9bd5c"]));
    for (let i = 0; i < 14; i++) { const s = i % 2 ? 1 : -1; rock(15 + s * (9 + rnd(i) * 5), 2 + i * 1.7, 0.22 + rnd(i * 3) * 0.3, ["#b9b1a3", "#cbc3b4"][i % 2], i); }
    // Dry-stone walls line the fields.
    if (kind !== "wilds") for (const [x, z0, z1] of [[1.6, 5, 9], [28.4, 13, 18]] as const) for (let z = z0; z < z1; z += 0.55) for (let r = 0; r < 2; r++) box(["#c9bfae", "#b8ad9a", "#d6cdbd"][Math.floor(rnd(z * 9 + r) * 3)], x + (rnd(z + r) - 0.5) * 0.1, r * 0.34, z + r * 0.2, 0.5, 0.36, 0.56);
    if (kind === "harvest") for (let i = 0; i < 90; i++) { const s = i % 2 ? 1 : -1, x = 15 + s * (15.5 + rnd(i) * 7), z = rnd(i * 3) * 26, o = add(new THREE.ConeGeometry(0.2, 1, 4), ["#e2b84e", "#d3a63f", "#efcc6b"][i % 3], x, 0.5, z, i); o.rotation.z = (rnd(i * 5) - 0.5) * 0.25; }
  }
  if (kind === "palace") {
    for (let i = 0; i < 9; i++) { const x = -1 + i * 4; box("#efe0c2", x, 0, -2.5, 3.96, 6.4, 1.2); box("#e8b93e", x, 6.3, -2.45, 4, 0.4, 1.4); if (i !== 4) { box("#c9a877", x, 0.5, -1.86, 2.2, 3.9, 0.1); const a = add(new THREE.CylinderGeometry(1.1, 1.1, 0.1, 12), "#c9a877", x, 4.4, -1.86); a.rotation.x = Math.PI / 2; box("#6b3fa0", x - 0.62, 0.7, -1.76, 0.62, 3.9, 0.14); box("#7a4db2", x + 0.62, 0.7, -1.76, 0.62, 3.9, 0.14); box("#e8b93e", x, 4.5, -1.74, 2.1, 0.14, 0.16); } }
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const x = 15 + s * 15.5, z = 0.5 + i * 4.6; box("#efe0c2", x, 0, z, 1.1, 0.9, 4.5); box("#e8b93e", x, 0.86, z, 1.24, 0.16, 4.5); add(new THREE.CylinderGeometry(0.4, 0.46, 4.6, 8), "#f7eedb", x, 3.2, z - 2.2); box("#e8b93e", x, 5.4, z - 2.2, 1.1, 0.35, 1.1); }
    for (const s of [-1, 1]) for (const z of [1, 9.5, 22.5]) { box("#c0563b", 15 + s * 12.4, 0, z, 1.1, 0.8, 1.1); for (let k = 0; k < 3; k++) add(new THREE.IcosahedronGeometry(0.52 - k * 0.1, 0), ["#4f8f4a", "#64a657", "#7fbb66"][k], 15 + s * 12.4 + (k - 1) * 0.2, 1.05 + k * 0.4, z, k); }
  }
  if (kind === "babylon") {
    // A glazed blue wall with a gold frieze of rosettes, battlements on top.
    for (let i = 0; i < 12; i++) { const x = -3 + i * 3.3, tower = i % 4 === 1, h = tower ? 7.4 : 5.6, d = tower ? 2.2 : 1.2; box(i % 2 ? "#2f6fb5" : "#3579c0", x, 0, -2.6, 3.28, h, d); const f = -2.6 + d / 2; box("#e8b93e", x, 0.5, f, 3.3, 0.2, 0.14); box("#e8b93e", x, 3.3, f, 3.3, 0.2, 0.14); box("#e8b93e", x, 4.5, f, 3.3, 0.2, 0.14); for (const q of [-1, 0, 1]) { const o = add(new THREE.CylinderGeometry(0.32, 0.32, 0.1, 8), "#fff3d6", x + q * 1, 4.02, f + 0.03); o.rotation.x = Math.PI / 2; const e = add(new THREE.CylinderGeometry(0.13, 0.13, 0.14, 8), "#e8b93e", x + q * 1, 4.02, f + 0.05); e.rotation.x = Math.PI / 2; } for (const q of [-1.1, 0, 1.1]) box("#e8b93e", x + q, h, -2.6, 0.66, 0.6, d); }
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const x = 15 + s * 16, z = 1 + i * 5.4, h = 2.6 + rnd(i + s) * 1.6; add(tapered(3, h, 4.6, 0.92), ["#dcbb86", "#e6c896", "#cfab74"][i % 3], x, h / 2, z); box("#2f6fb5", x - s * 1.45, h - 0.55, z, 0.12, 0.3, 4.2); box("#5a3a26", x - s * 1.48, 0, z + 0.4, 0.1, 1.4, 0.9); for (let k = 0; k < 4; k++) add(new THREE.IcosahedronGeometry(0.42, 0), k % 2 ? "#5f9e4c" : "#78b35b", x - s * 1.2, h + 0.1 - (k % 2) * 0.3, z - 1.6 + k * 1, k); }
  }
  if (kind === "den") {
    // Rock walls close in, with a shaft of light where the stone was rolled back.
    for (let r = 0; r < 2; r++) for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2, far = 14.5 + r * 3.5 + rnd(i + r * 30) * 1.2, x = 15 + Math.cos(a) * far, z = 12 + Math.sin(a) * far * 0.92; if (r === 0 && Math.abs(x - 15) < 3 && z > 20) continue; const h = 4 + r * 3 + rnd(i * 3 + r) * 2.4; add(tapered(4.6, h, 3, 0.62), ["#8f7a66", "#7f6b58", "#9d8872"][(i + r) % 3], x, h / 2, z, -a + 1.57 + (rnd(i) - 0.5) * 0.4); }
    for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1; rock(15 + s * (5 + rnd(i) * 7), rnd(i * 3) * 24, 0.15 + rnd(i * 5) * 0.32, ["#a5917c", "#b5a28d"][i % 2], i); }
    const m = new THREE.MeshBasicMaterial({ color: "#fff0c0", transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }); for (const r of [1.4, 2.1]) { const o = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.45, r, 12, 12, 1, true), m); o.position.set(14.6, 6, 7.4); g.add(o); }
  }
  return g;
}
