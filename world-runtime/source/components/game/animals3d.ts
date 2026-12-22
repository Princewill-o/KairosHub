/**
 * Low-poly animals for the films, the Bible stories and the streets. One builder makes any
 * four-legged animal from its proportions, so they share a style; birds have their own.
 * All original. Sheep and lions are the sculpted props (props3d.ts).
 */
import * as THREE from "three";
import { prop } from "./world/props3d";
import { carved } from "./soft-shapes";

export type AnimalKind = "sheep" | "lamb" | "lion" | "bear" | "donkey" | "goat" | "camel" | "horse" | "ox" | "dog" | "puppy" | "cat" | "pigeon" | "dove" | "duck" | "hen" | "squirrel" | "giraffe" | "zebra";
export interface Animal { object: THREE.Group; play: (mode: "idle" | "walk" | "run" | "eat" | "roar" | "sit" | "fly") => void; update: (t: number) => void; dispose: () => void }
interface Four { body: [number, number, number]; leg: number; thick: number; coat: string; dark: string; muzzle: string; neck: [number, number]; head: [number, number, number]; ears: "up" | "flop" | "round" | "long"; tail: "tuft" | "bush" | "stub" | "curl" | "long"; horns?: "goat" | "ox"; hump?: boolean; mane?: string; load?: string; patch?: string }
const FOUR: Partial<Record<AnimalKind, Four>> = {
  bear: { body: [0.62, 0.6, 1.05], leg: 0.36, thick: 0.2, coat: "#7a5236", dark: "#5c3b26", muzzle: "#b98d62", neck: [0.12, 0.2], head: [0.4, 0.36, 0.36], ears: "round", tail: "stub" },
  donkey: { body: [0.36, 0.38, 0.86], leg: 0.52, thick: 0.1, coat: "#9a9089", dark: "#6d645f", muzzle: "#e6ddd2", neck: [0.36, 0.2], head: [0.2, 0.22, 0.42], ears: "long", tail: "tuft", mane: "#4d4542", load: "#b5623f" },
  goat: { body: [0.28, 0.3, 0.56], leg: 0.34, thick: 0.07, coat: "#efe6d6", dark: "#8a6a4c", muzzle: "#d9c6ab", neck: [0.2, 0.13], head: [0.16, 0.18, 0.27], ears: "flop", tail: "stub", horns: "goat", patch: "#9b7350" },
  camel: { body: [0.46, 0.5, 1.02], leg: 0.86, thick: 0.12, coat: "#d9ae74", dark: "#b0834c", muzzle: "#ecd0a2", neck: [0.72, 0.2], head: [0.21, 0.22, 0.42], ears: "round", tail: "tuft", hump: true, load: "#8f2f4a" },
  horse: { body: [0.42, 0.46, 1.02], leg: 0.72, thick: 0.12, coat: "#a4643a", dark: "#6b3d22", muzzle: "#5a3520", neck: [0.5, 0.25], head: [0.22, 0.25, 0.5], ears: "up", tail: "long", mane: "#3d2418" },
  ox: { body: [0.54, 0.54, 1.06], leg: 0.44, thick: 0.14, coat: "#b9845a", dark: "#8a5c3a", muzzle: "#efd9bd", neck: [0.14, 0.27], head: [0.29, 0.28, 0.4], ears: "flop", tail: "tuft", horns: "ox" },
  dog: { body: [0.22, 0.22, 0.46], leg: 0.23, thick: 0.065, coat: "#d9a05c", dark: "#a36d36", muzzle: "#fbeedb", neck: [0.13, 0.12], head: [0.2, 0.18, 0.2], ears: "flop", tail: "curl", patch: "#fbeedb" },
  puppy: { body: [0.17, 0.17, 0.3], leg: 0.13, thick: 0.055, coat: "#f1e3cb", dark: "#8a5c3a", muzzle: "#ffffff", neck: [0.08, 0.1], head: [0.2, 0.18, 0.18], ears: "flop", tail: "curl", patch: "#8a5c3a" },
  cat: { body: [0.16, 0.17, 0.36], leg: 0.17, thick: 0.045, coat: "#6f6a78", dark: "#4b4754", muzzle: "#f4efe8", neck: [0.09, 0.09], head: [0.18, 0.16, 0.15], ears: "up", tail: "long" },
  giraffe: { body: [0.44, 0.52, 0.95], leg: 1.05, thick: 0.12, coat: "#f0c063", dark: "#a8682f", muzzle: "#fbe6bd", neck: [1.55, 0.2], head: [0.21, 0.22, 0.44], ears: "round", tail: "tuft", mane: "#a8682f", patch: "#c98a3f" },
  zebra: { body: [0.4, 0.44, 0.92], leg: 0.6, thick: 0.11, coat: "#fbfaf5", dark: "#2f2a35", muzzle: "#3a3440", neck: [0.44, 0.23], head: [0.21, 0.24, 0.44], ears: "up", tail: "tuft", mane: "#2f2a35", patch: "#4a4452" },
  squirrel: { body: [0.1, 0.12, 0.19], leg: 0.06, thick: 0.03, coat: "#b8683a", dark: "#8f4a26", muzzle: "#f7e7d3", neck: [0.05, 0.06], head: [0.11, 0.1, 0.12], ears: "up", tail: "bush" },
};
const mats = new Map<string, THREE.MeshStandardMaterial>();
const mat = (c: string) => { let m = mats.get(c); if (!m) mats.set(c, m = new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.88 })); return m; };
const put = (g: THREE.Object3D, geo: THREE.BufferGeometry, c: string, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
/** A barrel body: rounder in the middle, sitting low, never a plain box. */
const barrel = (w: number, h: number, d: number) => { const g = new THREE.CylinderGeometry(0.5, 0.5, 1, 8, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = p.getY(i) * 2, s = 1 - 0.26 * k ** 4 - (k < 0 ? 0.05 : 0); p.setX(i, p.getX(i) * s); p.setZ(i, p.getZ(i) * s); } g.rotateX(Math.PI / 2); g.scale(w, h, d); g.computeVertexNormals(); return g; };
const wedge = (w: number, h: number, d: number, tip: number) => { const g = carved(w, h, d, Math.min(w, h, d) * 0.28), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = p.getZ(i) / d + 0.5, s = 1 - (1 - tip) * k; p.setX(i, p.getX(i) * s); p.setY(i, p.getY(i) * s - (1 - s) * h * 0.22); } g.computeVertexNormals(); return g; };

function fourLegs(k: Four): Animal {
  const g = new THREE.Group(), root = new THREE.Group(), [w, h, d] = k.body, y = k.leg + h * 0.5; g.add(root);
  put(root, barrel(w, h, d), k.coat, 0, y, 0); if (k.patch) put(root, barrel(w * 1.02, h * 0.72, d * 0.4), k.patch, 0, y - h * 0.1, -d * 0.12);
  if (k.hump) { put(root, new THREE.IcosahedronGeometry(0.26, 1), k.dark, 0, y + h * 0.5, -0.08).scale.set(0.8, 1.25, 1); }
  if (k.load) { put(root, carved(w * 1.12, 0.07, d * 0.46), k.load, 0, y + h * 0.49, k.hump ? 0.2 : 0); for (const s of [-1, 1]) { put(root, carved(0.12, h * 0.62, d * 0.4), "#d9b272", s * w * 0.6, y, 0.02); put(root, carved(0.13, 0.05, d * 0.42), k.load, s * w * 0.6, y + h * 0.14, 0.02); } }
  const legs = ([[1, 1], [-1, 1], [1, -1], [-1, -1]] as const).map(([sx, sz]) => { const l = new THREE.Group(); l.position.set(sx * (w * 0.5 - k.thick * 0.62), k.leg + h * 0.2, sz * (d * 0.5 - k.thick * 1.05)); const long = k.leg + h * 0.2; put(l, new THREE.CylinderGeometry(k.thick * 0.72, k.thick * 0.46, long * 0.9, 6), k.coat, 0, -long * 0.45, 0); put(l, new THREE.CylinderGeometry(k.thick * 0.52, k.thick * 0.6, long * 0.14, 6), k.dark, 0, -long * 0.93, 0.01); root.add(l); return l; });
  const neck = new THREE.Group(); neck.position.set(0, y + h * 0.22, d * 0.42); root.add(neck); const [nl, nw] = k.neck, tilt = nl > 0.3 ? 0.55 : 0.9; put(neck, new THREE.CylinderGeometry(nw * 0.42, nw * 0.72, nl + 0.12, 7), k.coat, 0, nl * 0.5 * Math.cos(tilt), nl * 0.5 * Math.sin(tilt), tilt);
  if (k.mane) for (let i = 0; i < 5; i++) put(neck, carved(0.05, 0.13, 0.11), k.mane, 0, nl * (0.15 + i * 0.2) * Math.cos(tilt) + 0.07, nl * (0.15 + i * 0.2) * Math.sin(tilt) - nw * 0.4, tilt);
  const head = new THREE.Group(), [hw, hh, hd] = k.head; head.position.set(0, nl * Math.cos(tilt) + hh * 0.2, nl * Math.sin(tilt) + 0.02); neck.add(head);
  put(head, wedge(hw, hh, hd, 0.66), k.coat, 0, 0, hd * 0.34); put(head, carved(hw * 0.68, hh * 0.52, hd * 0.3), k.muzzle, 0, -hh * 0.2, hd * 0.8); put(head, new THREE.OctahedronGeometry(hw * 0.11), "#2a1d22", 0, -hh * 0.06, hd * 0.97);
  for (const s of [-1, 1]) {
    put(head, carved(hw * 0.13, hh * 0.24, 0.02), "#1b1322", s * hw * 0.41, hh * 0.12, hd * 0.44, 0, s * 0.9);
    if (k.ears === "up") put(head, new THREE.ConeGeometry(hw * 0.2, hh * 0.52, 4), k.dark, s * hw * 0.32, hh * 0.62, hd * 0.08); else if (k.ears === "round") put(head, new THREE.IcosahedronGeometry(hw * 0.19, 0), k.dark, s * hw * 0.4, hh * 0.52, hd * 0.05); else if (k.ears === "long") put(head, new THREE.ConeGeometry(hw * 0.2, hh * 1.4, 5), k.dark, s * hw * 0.34, hh * 0.98, 0, 0, 0, -s * 0.22); else put(head, carved(hw * 0.14, hh * 0.52, hw * 0.34), k.dark, s * hw * 0.55, hh * 0.12, hd * 0.06, 0, 0, s * 0.35);
    if (k.horns === "goat") for (let i = 0; i < 3; i++) put(head, new THREE.CylinderGeometry(0.018 - i * 0.004, 0.024 - i * 0.004, 0.1, 5), "#cbb894", s * hw * 0.26, hh * 0.6 + i * 0.07, -i * 0.055 + 0.02, -0.4 - i * 0.35); if (k.horns === "ox") { put(head, new THREE.CylinderGeometry(0.03, 0.042, 0.2, 6), "#eadfc8", s * hw * 0.7, hh * 0.52, 0, 0, 0, -s * 1.25); put(head, new THREE.ConeGeometry(0.03, 0.2, 6), "#d8c8a8", s * hw * 1.05, hh * 0.86, 0, 0, 0, -s * 0.25); }
  }
  const tail = new THREE.Group(); tail.position.set(0, y + h * 0.24, -d * 0.48); root.add(tail);
  if (k.tail === "stub") put(tail, new THREE.IcosahedronGeometry(w * 0.13, 0), k.coat, 0, 0.02, -0.03); else if (k.tail === "curl") { for (let i = 0; i < 4; i++) put(tail, new THREE.IcosahedronGeometry(w * (0.16 - i * 0.018), 0), i > 2 ? k.muzzle : k.coat, 0, 0.03 + i * w * 0.2, -0.03 - Math.sin(i * 0.9) * w * 0.22); } else if (k.tail === "bush") { for (let i = 0; i < 4; i++) put(tail, new THREE.IcosahedronGeometry(0.075 + i * 0.012, 0), i % 2 ? k.coat : k.dark, 0, 0.03 + i * 0.075, -0.06 - Math.sin(i * 1) * 0.03); } else { put(tail, new THREE.CylinderGeometry(0.02, 0.03, h * 0.75, 5), k.coat, 0, -h * 0.28, -0.07, 0.25); put(tail, k.tail === "long" ? new THREE.ConeGeometry(0.07, h * 0.8, 5) : new THREE.IcosahedronGeometry(0.05, 0), k.mane ?? k.dark, 0, -h * 0.66, -0.17, k.tail === "long" ? Math.PI + 0.2 : 0); }
  const phase = Math.random() * 6; let mode = "idle", nod = 0;
  return { object: g, play: (m) => { mode = m; }, dispose: () => { g.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); g.removeFromParent(); },
    update(t) {
      const go = mode === "walk" || mode === "run", sp = mode === "run" ? 13 : 7.5, am = mode === "run" ? 0.75 : 0.42, a = t * sp + phase;
      legs.forEach((l, i) => { l.rotation.x = go ? Math.sin(a + (mode === "run" ? (i < 2 ? 0 : 2.4) : i === 0 || i === 3 ? 0 : Math.PI)) * am : mode === "sit" && i > 1 ? -1.1 : 0; });
      root.position.y = go ? Math.abs(Math.sin(a)) * (mode === "run" ? 0.07 : 0.025) * (0.5 + h) : 0; root.rotation.x = mode === "roar" ? -0.62 * Math.min(1, 0.6 + Math.abs(Math.sin(t * 1.5)) * 0.4) : mode === "sit" ? -0.38 : mode === "run" ? Math.sin(a) * 0.07 : 0; if (mode === "roar") root.position.y = d * 0.27; if (mode === "sit") root.position.y = -k.leg * 0.24;
      nod += ((mode === "eat" || mode === "idle" && Math.sin(t * 0.6 + phase) > 0.72 && k.horns ? 1.05 : 0) - nod) * 0.06; neck.rotation.x = nod + Math.sin(t * 1.4 + phase) * 0.035 + (go ? Math.sin(a * 2) * 0.05 : 0); head.rotation.y = Math.sin(t * 0.55 + phase) * 0.35; head.rotation.x = nod * 0.3 + (mode === "roar" ? Math.sin(t * 16) * 0.05 - 0.15 : 0); tail.rotation.y = Math.sin(t * (k.tail === "curl" ? 11 : 2.2) + phase) * 0.45; root.scale.y = 1 + Math.sin(t * 1.9 + phase) * 0.012;
    } };
}
const BIRD: Partial<Record<AnimalKind, { s: number; body: string; head: string; wing: string; beak: string; crest?: string }>> = { pigeon: { s: 0.11, body: "#8d93a5", head: "#5f6b86", wing: "#aab0c0", beak: "#e0a24a" }, dove: { s: 0.12, body: "#ffffff", head: "#ffffff", wing: "#eef1f7", beak: "#f0b04a" }, duck: { s: 0.14, body: "#b98d5e", head: "#2f7a55", wing: "#8f6a44", beak: "#f2b134" }, hen: { s: 0.17, body: "#c86b3a", head: "#d9824a", wing: "#a34f28", beak: "#f2c14a", crest: "#d23a34" } };
function bird(k: NonNullable<(typeof BIRD)[AnimalKind]>): Animal {
  const g = new THREE.Group(), r = new THREE.Group(), s = k.s; g.add(r); put(r, new THREE.IcosahedronGeometry(s, 1), k.body, 0, s * 1.35, 0).scale.set(0.82, 0.85, 1.25); put(r, new THREE.ConeGeometry(s * 0.5, s * 1.1, 4), k.wing, 0, s * 1.5, -s * 1.4, -1.9);
  const head = new THREE.Group(); head.position.set(0, s * 2.3, s * 0.85); r.add(head); put(head, new THREE.IcosahedronGeometry(s * 0.5, 1), k.head, 0, 0, 0); put(head, new THREE.ConeGeometry(s * 0.17, s * 0.5, 4), k.beak, 0, -s * 0.04, s * 0.6, 1.57); for (const e of [-1, 1]) put(head, new THREE.OctahedronGeometry(s * 0.1), "#1b1322", e * s * 0.4, s * 0.1, s * 0.24); if (k.crest) for (let i = 0; i < 3; i++) put(head, new THREE.IcosahedronGeometry(s * 0.16, 0), k.crest, 0, s * 0.5, s * (0.22 - i * 0.2));
  const wings = [-1, 1].map((e) => { const w = new THREE.Group(); w.position.set(e * s * 0.62, s * 1.7, 0); put(w, carved(s * 1.05, s * 0.16, s * 1.35), k.wing, e * s * 0.42, 0, -s * 0.1); w.rotation.z = -e * 1.2; r.add(w); return w; }); for (const e of [-1, 1]) put(r, new THREE.CylinderGeometry(s * 0.07, s * 0.07, s * 0.7, 4), k.beak, e * s * 0.3, s * 0.32, 0);
  const phase = Math.random() * 6; let mode = "idle";
  return { object: g, play: (m) => { mode = m; }, dispose: () => { g.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); g.removeFromParent(); }, update(t) { const fly = mode === "fly", a = t * 15 + phase; wings.forEach((w, i) => { const e = i ? 1 : -1; w.rotation.z = fly ? e * Math.sin(a) * 0.85 : -e * 1.2; }); r.position.y = fly ? Math.sin(t * 2 + phase) * 0.08 - Math.sin(a) * 0.02 : 0; const peck = !fly && Math.sin(t * 1.1 + phase) > 0.45; head.rotation.x += ((peck ? 0.9 + Math.sin(t * 12) * 0.3 : 0) - head.rotation.x) * 0.2; head.position.z = s * (0.85 + (mode === "walk" ? Math.sin(t * 9) * 0.2 : 0)); } };
}
/** Any animal, ready to place. */
export function animal(kind: AnimalKind): Animal {
  const f = FOUR[kind], b = BIRD[kind]; if (f) return fourLegs(f); if (b) return bird(b);
  const g = new THREE.Group(), phase = Math.random() * 6; let head: THREE.Object3D | undefined, tail: THREE.Object3D | undefined, mode = "idle";
  prop(g, kind === "lion" ? "lion" : "sheep", 0, 0, { scale: kind === "lion" ? 0.78 : kind === "lamb" ? 0.58 : 0.88, ready: (a) => { head = a.getObjectByName("head"); tail = a.getObjectByName("tail"); } });
  return { object: g, play: (m) => { mode = m; }, dispose: () => { g.removeFromParent(); }, update(t) { const go = mode === "walk" || mode === "run", a = t * (mode === "run" ? 13 : 8) + phase, body = g.children[0]; if (body) { body.position.y = go ? Math.abs(Math.sin(a)) * 0.07 : 0; body.rotation.x = mode === "roar" ? -0.3 : go ? Math.sin(a) * 0.05 : 0; } if (head) { head.rotation.y = Math.sin(t * 0.4 + phase) * 0.35; head.rotation.x += (((mode === "eat" || kind !== "lion" && mode === "idle" && Math.sin(t * 0.8 + phase) > 0.6) ? 0.5 : mode === "roar" ? -0.35 : 0) - head.rotation.x) * 0.08; } if (tail) tail.rotation.y = Math.sin(t * 1.8 + phase) * 0.4; } };
}
export const ANIMALS = [...Object.keys(FOUR), ...Object.keys(BIRD), "sheep", "lamb", "lion"] as AnimalKind[];
