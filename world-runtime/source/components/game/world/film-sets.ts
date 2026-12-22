/** Sets, hand props and crowds for the films. Everything is carved low poly: no plain cubes. */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { sceneLand, sceneTiles } from "@/game/core/bible-walk";
import type { WorldMap } from "@/game/core/world";
import { personOf } from "../../../../walk-cast";
import { buildLand } from "./lands3d";
import type { Film, Place, Rank } from "@/game/core/film";
import type { StoryChapter, StoryProp } from "@/game/core/ltbs-stories";
import { look, type Avatar } from "@/game/core/cosmetics";
import { CHARACTERS } from "@/game/core/story-cast";
import { carved, tapered } from "../soft-shapes";
import { buildCharacter, npcLook, type Character3D } from "../kairos-human3d";
import { buildFigure } from "../biblical-figure3d";
import { buildStoryLand } from "./story-land3d";
import { buildStoryScene } from "./story-scene3d";
import { prop } from "./props3d";

const loader = new GLTFLoader();
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
export function maker(g: THREE.Object3D) {
  const mats = new Map<string, THREE.MeshStandardMaterial>();
  const mat = (c: string, glow = 0) => { const k = c + glow; let m = mats.get(k); if (!m) mats.set(k, m = new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.86, emissive: glow ? c : "#000", emissiveIntensity: glow })); return m; };
  const add = (geo: THREE.BufferGeometry, c: string, x: number, y: number, z: number, o: { ry?: number; rx?: number; rz?: number; glow?: number; in?: THREE.Object3D } = {}) => { const m = new THREE.Mesh(geo, mat(c, o.glow)); m.position.set(x, y, z); m.rotation.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0); m.castShadow = m.receiveShadow = true; (o.in ?? g).add(m); return m; };
  /** A carved block standing on y. */
  const box = (c: string, w: number, h: number, d: number, x: number, y: number, z: number, o: { ry?: number; glow?: number; in?: THREE.Object3D } = {}) => add(carved(w, h, d, Math.min(w, h, d) * 0.18), c, x, y + h / 2, z, o);
  return { add, box, mat };
}

/** A small low-poly car, for the scenes that need one. */
export function filmCar(color: string) {
  const g = new THREE.Group(), { add, box } = maker(g); box(color, 1.5, 0.46, 3.1, 0, 0.28, 0); add(tapered(1.32, 0.52, 1.7, 0.78), color, 0, 0.98, -0.15); add(tapered(1.36, 0.36, 1.5, 0.82), "#26314a", 0, 0.98, -0.15); add(carved(1.0, 0.34, 1.74, 0.05), "#26314a", 0, 0.96, -0.15);
  for (const [x, z] of [[-0.74, 0.95], [0.74, 0.95], [-0.74, -0.98], [0.74, -0.98]]) { add(new THREE.CylinderGeometry(0.31, 0.31, 0.2, 10), "#1d1b26", x, 0.31, z, { rz: Math.PI / 2 }); add(new THREE.CylinderGeometry(0.15, 0.15, 0.22, 7), "#d9dce4", x, 0.31, z, { rz: Math.PI / 2 }); }
  for (const s of [-1, 1]) { box("#fff3c4", 0.3, 0.14, 0.06, s * 0.5, 0.52, 1.56, { glow: 0.9 }); box("#e0413a", 0.26, 0.13, 0.06, s * 0.52, 0.52, -1.56, { glow: 0.5 }); } return g;
}

/** What people hold. Sized for the hand of a 1.8-unit body. */
/** Hands are small, so what they hold is drawn a little larger than life. */
const LARGER: Record<string, number> = { burger: 1.7, sandwich: 1.6, apple: 1.7, loaf: 1.6, bowl: 1.35, can: 1.6, cup: 1.6, brush: 1.9, trowel: 1.6, spanner: 1.6, hammer: 1.6, dumbbell: 1.5, bottle: 1.4, camera: 1.2 };
export function handProp(kind: string) {
  const g = new THREE.Group(), { add, box } = maker(g), cyl = (c: string, r1: number, r2: number, h: number, x: number, y: number, z: number, o = {}) => add(new THREE.CylinderGeometry(r1, r2, h, 8), c, x, y, z, o);
  switch (kind) {
    case "burger": cyl("#d9964a", 0.1, 0.1, 0.045, 0, -0.01, 0.07); cyl("#5fae4c", 0.115, 0.115, 0.018, 0, 0.025, 0.07); cyl("#6d3f2a", 0.105, 0.105, 0.035, 0, 0.05, 0.07); cyl("#f2c14a", 0.112, 0.112, 0.014, 0, 0.075, 0.07); add(new THREE.SphereGeometry(0.105, 8, 4, 0, 7, 0, Math.PI / 2), "#e0a052", 0, 0.08, 0.07); break;
    case "sandwich": for (const [c, y] of [["#f0d6a4", 0], ["#5fae4c", 0.035], ["#ef8fa0", 0.055], ["#f0d6a4", 0.08]] as const) box(c, 0.22, y ? 0.028 : 0.032, 0.15, 0, y, 0.07); break;
    case "apple": add(new THREE.IcosahedronGeometry(0.085, 1), "#d9402f", 0, 0.03, 0.05); box("#6d4a2c", 0.014, 0.06, 0.014, 0, 0.13, 0.05); box("#5fae4c", 0.06, 0.012, 0.03, 0.035, 0.14, 0.05); break;
    case "loaf": add(new THREE.CapsuleGeometry(0.07, 0.17, 3, 8), "#d79a52", 0, 0.03, 0.07, { rz: 1.57 }); for (let i = 0; i < 3; i++) box("#f2d2a0", 0.014, 0.02, 0.09, -0.06 + i * 0.06, 0.1, 0.07, { ry: 0.5 }); break;
    case "bowl": cyl("#4a9ad9", 0.14, 0.08, 0.085, 0, 0.01, 0.1); cyl("#f2a53e", 0.122, 0.122, 0.012, 0, 0.055, 0.1); for (let i = 0; i < 3; i++) add(new THREE.IcosahedronGeometry(0.025, 0), ["#5fae4c", "#fff4dc", "#d9402f"][i], Math.cos(i * 2) * 0.06, 0.065, 0.1 + Math.sin(i * 2) * 0.06); break;
    case "can": cyl("#3f7fd9", 0.045, 0.045, 0.15, 0, 0.05, 0.03); cyl("#d9dce4", 0.04, 0.045, 0.02, 0, 0.135, 0.03); box("#f2c14a", 0.03, 0.09, 0.012, 0, 0.05, 0.075); break;
    case "pan": cyl("#3a3548", 0.17, 0.14, 0.05, 0, 0, 0.26); box("#6d4a2c", 0.035, 0.03, 0.2, 0, 0, 0.02); cyl("#fffaf0", 0.075, 0.09, 0.015, -0.03, 0.03, 0.26); add(new THREE.IcosahedronGeometry(0.035, 0), "#f2b53e", -0.03, 0.045, 0.26); break;
    case "mixing": cyl("#fff4dc", 0.17, 0.1, 0.13, 0.12, -0.06, 0.16); cyl("#e8c98f", 0.15, 0.15, 0.01, 0.12, 0, 0.16); cyl("#b57a45", 0.014, 0.014, 0.28, 0.06, 0.08, 0.13, { rz: 0.4 }); break;
    case "brush": cyl("#b57a45", 0.012, 0.016, 0.24, 0, 0.1, 0.03); cyl("#d9dce4", 0.018, 0.014, 0.04, 0, 0.23, 0.03); add(new THREE.ConeGeometry(0.024, 0.07, 6), "#8f5bc9", 0, 0.28, 0.03); break;
    case "rod": cyl("#6d4a2c", 0.016, 0.008, 1.5, 0, -0.62, 0.36, { rx: -0.52 }); cyl("#3a3548", 0.035, 0.035, 0.05, 0.03, -0.12, 0.05, { rz: 1.57 }); cyl("#eaf4fa", 0.004, 0.004, 1, 0, -1.26, 0.22, { rx: 1.57 }); add(new THREE.IcosahedronGeometry(0.045, 0), "#d9402f", 0, -1.26, -0.28); break;
    case "dumbbell": cyl("#d9dce4", 0.018, 0.018, 0.26, 0, 0, 0.03, { rz: 1.57 }); for (const s of [-1, 1]) cyl("#3a3548", 0.075, 0.075, 0.07, s * 0.13, 0, 0.03, { rz: 1.57 }); break;
    case "trowel": cyl("#b57a45", 0.02, 0.02, 0.12, 0, 0, 0.03); box("#b9c2cc", 0.09, 0.17, 0.02, 0, -0.14, 0.03); break;
    case "spanner": box("#b9c2cc", 0.035, 0.26, 0.022, 0, 0.08, 0.03); for (const s of [-1, 1]) box("#b9c2cc", 0.03, 0.07, 0.024, s * 0.03, 0.23, 0.03); break;
    case "hammer": cyl("#b57a45", 0.015, 0.018, 0.28, 0, 0.07, 0.03); box("#5f6673", 0.17, 0.065, 0.06, 0, 0.22, 0.03); break;
    case "broom": cyl("#c98f55", 0.016, 0.016, 1.15, 0, -0.15, 0.06); add(tapered(0.1, 0.24, 0.24, 1.7), "#e8c24a", 0, -0.78, 0.06, { rx: Math.PI }); break;
    case "bag": box("#3b4a6b", 0.34, 0.26, 0.18, 0, -0.3, 0); add(new THREE.TorusGeometry(0.1, 0.014, 5, 10, Math.PI), "#26314a", 0, -0.04, 0); break;
    case "shopping": for (const [x, c] of [[-0.05, "#e8b04a"], [0.09, "#69a96b"]] as const) box(c, 0.2, 0.26, 0.13, x, -0.32, x); break;
    case "phone": box("#1d1b26", 0.1, 0.19, 0.022, 0, 0, 0.02); box("#8fd0ff", 0.082, 0.16, 0.006, 0, 0.015, 0.035, { glow: 0.9 }); break;
    case "tablet": box("#1d1b26", 0.3, 0.22, 0.02, 0, 0, 0.04); box("#ffd66b", 0.26, 0.18, 0.006, 0, 0.02, 0.054, { glow: 0.8 }); break;
    case "bottle": cyl("#4f9a63", 0.045, 0.05, 0.2, 0, 0.08, 0); cyl("#4f9a63", 0.018, 0.034, 0.09, 0, 0.22, 0); cyl("#f4e6c4", 0.052, 0.052, 0.07, 0, 0.07, 0); break;
    case "cup": cyl("#fff7e3", 0.06, 0.044, 0.13, 0, 0.04, 0.03); cyl("#b5623f", 0.063, 0.063, 0.02, 0, 0.11, 0.03); break;
    case "book": case "bible": box(kind === "bible" ? "#5b2a3a" : "#3f7f8c", 0.24, 0.05, 0.31, 0, 0, 0.09); box("#fff7e3", 0.215, 0.034, 0.3, 0.01, 0.008, 0.095); if (kind === "bible") { box("#e8b93e", 0.03, 0.056, 0.13, 0, -0.002, 0.1); box("#e8b93e", 0.1, 0.057, 0.03, 0, -0.002, 0.12); } break;
    case "letter": box("#fff7e3", 0.21, 0.28, 0.012, 0, -0.05, 0.05); box("#d0483e", 0.15, 0.022, 0.014, 0, 0.16, 0.052); for (let i = 0; i < 4; i++) box("#b9b0c4", 0.14, 0.012, 0.014, 0, 0.1 - i * 0.045, 0.052); break;
    case "mic": cyl("#2a2730", 0.022, 0.018, 0.2, 0, 0.05, 0); add(new THREE.IcosahedronGeometry(0.045, 1), "#8d93a5", 0, 0.18, 0); break;
    case "money": for (let i = 0; i < 3; i++) box(["#7fb069", "#97c480", "#6b9a58"][i], 0.2, 0.012, 0.11, i * 0.012, i * 0.016, 0.05, { ry: i * 0.12 }); break;
    case "coin": cyl("#f2c14a", 0.05, 0.05, 0.016, 0, 0.03, 0.05, { rx: 1.4 }); break;
    case "plate": cyl("#ffffff", 0.17, 0.11, 0.03, 0, 0, 0.1); for (let i = 0; i < 5; i++) add(new THREE.IcosahedronGeometry(0.042, 0), i % 2 ? "#4f9a4b" : "#6fbb5c", Math.cos(i * 1.3) * 0.07, 0.05, 0.1 + Math.sin(i * 1.3) * 0.07); break;
    case "pizza": box("#e9d3a6", 0.36, 0.05, 0.36, 0, 0, 0.14); box("#d0483e", 0.2, 0.054, 0.2, 0, 0, 0.14); break;
    case "cake": cyl("#c98a4e", 0.13, 0.13, 0.1, 0, 0.05, 0.1); cyl("#fff0f3", 0.135, 0.135, 0.035, 0, 0.11, 0.1); add(new THREE.IcosahedronGeometry(0.03, 0), "#d23a34", 0, 0.15, 0.1); break;
    case "ring": box("#5b2a5e", 0.11, 0.07, 0.11, 0, 0, 0.05); add(new THREE.TorusGeometry(0.034, 0.009, 5, 12), "#f2c14a", 0, 0.1, 0.05); add(new THREE.OctahedronGeometry(0.02), "#d8f3ff", 0, 0.145, 0.05, { glow: 0.5 }); break;
    case "cards": for (let i = 0; i < 4; i++) box(i % 2 ? "#6b3fa0" : "#8f5bc9", 0.1, 0.16, 0.008, (i - 1.5) * 0.05, 0.02, 0.04 + i * 0.004, { ry: (i - 1.5) * 0.18 }); break;
    case "trophy": cyl("#f2c14a", 0.09, 0.045, 0.15, 0, 0.12, 0.03, {}); cyl("#f2c14a", 0.02, 0.02, 0.08, 0, 0.02, 0.03); box("#6d4a2c", 0.13, 0.05, 0.13, 0, -0.06, 0.03); break;
    case "baby": add(new THREE.CapsuleGeometry(0.1, 0.2, 3, 8), "#fff0d8", 0.12, 0.06, 0.14, { rz: 1.35 }); add(new THREE.IcosahedronGeometry(0.092, 1), "#8a5a3c", 0.28, 0.12, 0.15); add(new THREE.IcosahedronGeometry(0.1, 1), "#ffd66b", 0.3, 0.14, 0.13); break;
    case "camera": box("#2a2730", 0.18, 0.17, 0.34, 0, 0.12, 0.05); cyl("#15131c", 0.07, 0.08, 0.14, 0, 0.2, 0.28, { rx: Math.PI / 2 }); box("#e0413a", 0.03, 0.03, 0.02, 0.05, 0.27, 0.2, { glow: 1 }); break;
    case "ball": add(new THREE.IcosahedronGeometry(0.13, 1), "#fff7e3", 0, -0.1, 0.1); break;
    case "keys": add(new THREE.TorusGeometry(0.035, 0.008, 5, 10), "#d9dce4", 0, 0, 0.05); box("#f2c14a", 0.025, 0.11, 0.014, 0, -0.13, 0.05); break;
    case "box": box("#d2a066", 0.36, 0.28, 0.28, 0.12, -0.04, 0.2); box("#f0e2c4", 0.06, 0.284, 0.284, 0.12, -0.04, 0.2); break;
    case "guitar": add(new THREE.CapsuleGeometry(0.15, 0.13, 3, 8), "#c9803f", 0.14, 0.02, 0.18, { rz: 1.2 }); box("#6d4a2c", 0.05, 0.5, 0.04, 0.42, 0.06, 0.18); break;
    case "pills": box("#ffffff", 0.12, 0.012, 0.09, 0, 0.01, 0.05); for (let i = 0; i < 3; i++) cyl("#e05a8a", 0.014, 0.014, 0.014, -0.03 + i * 0.03, 0.03, 0.05); break;
    case "vape": cyl("#46b6e6", 0.018, 0.018, 0.15, 0, 0.05, 0.03, {}); add(new THREE.IcosahedronGeometry(0.07, 0), "#e6edf5", 0, 0.24, 0.05); break;
    case "sweets": box("#e05a8a", 0.13, 0.16, 0.06, 0, -0.02, 0.05); for (let i = 0; i < 4; i++) add(new THREE.IcosahedronGeometry(0.026, 0), ["#f2c14a", "#46b6e6", "#69c46b", "#d0483e"][i], -0.045 + i * 0.03, 0.15, 0.05); break;
    case "vase": cyl("#46a0b6", 0.03, 0.08, 0.1, 0, 0, 0.07, { rz: 0.7 }); cyl("#3a8aa0", 0.07, 0.02, 0.09, 0.08, -0.12, 0.07, { rz: -0.9 }); break;
    case "syringe": cyl("#eaf4fa", 0.016, 0.016, 0.12, 0, 0.03, 0.06, { rx: 1.4 }); cyl("#8fd0ff", 0.02, 0.02, 0.02, 0, 0.03, 0.0, { rx: 1.4 }); break;
    case "umbrella": add(new THREE.ConeGeometry(0.62, 0.28, 8, 1, true), "#e8b04a", 0, 1.0, 0); cyl("#4d4542", 0.012, 0.012, 1.05, 0, 0.46, 0); break;
    case "lamp": cyl("#d9a441", 0.05, 0.08, 0.07, 0, 0, 0.05); add(new THREE.ConeGeometry(0.03, 0.09, 6), "#ffd66b", 0, 0.09, 0.05, { glow: 1.3 }); break;
    case "sceptre": cyl("#f2c14a", 0.02, 0.026, 0.8, 0, 0.18, 0.05); add(new THREE.OctahedronGeometry(0.075), "#ffdd80", 0, 0.64, 0.05, { glow: 0.5 }); break;
    case "cloth": box("#7a4a86", 0.24, 0.3, 0.02, 0, -0.06, 0.07); box("#e0ab3c", 0.24, 0.03, 0.024, 0, -0.07, 0.07); break;
    case "bread": add(new THREE.CapsuleGeometry(0.06, 0.16, 3, 7), "#d79a52", 0, 0.03, 0.08, { rz: 1.57 }); add(new THREE.CapsuleGeometry(0.055, 0.14, 3, 7), "#c78743", 0.02, 0.12, 0.08, { rz: 1.4 }); break;
    case "lamb": { const c = "#fff7e8"; add(new THREE.IcosahedronGeometry(0.14, 1), c, 0.16, -0.12, 0.12).scale.set(1.35, 1, 1); add(new THREE.IcosahedronGeometry(0.075, 1), "#3a3240", 0.34, -0.02, 0.16); for (const x of [0.08, 0.16, 0.24]) cyl("#3a3240", 0.018, 0.018, 0.12, x, -0.28, 0.14); break; }
  }
  const b = LARGER[kind]; if (b) { const w = new THREE.Group(); g.scale.setScalar(b); g.position.y = -0.05 * b; w.add(g); return w; } return g;
}

const KIT: Partial<Record<Place, string>> = { hospital: "hospital", home: "home", bedroom: "home", school: "classroom", office: "office", park: "park", alley: "alley", cafe: "cafe", church: "church", nursery: "nursery" };
const SKY: Record<Place, string> = { home: "#f6e6cf", bedroom: "#2a2550", school: "#eef0dc", hospital: "#e2eff5", office: "#e4e9f3", park: "#a9dcf2", alley: "#1d1430", cafe: "#f2dfc2", church: "#efe0c6", nursery: "#ffeccf", street: "#a9d6f2", shop: "#f4ead6", playground: "#a9dcf2", hall: "#f3dfb4", land: "#9fd6f0" };
export interface FilmSet { object: THREE.Group; ready: Promise<unknown>; update: (t: number) => void; sky: string }

function tree(m: ReturnType<typeof maker>, x: number, z: number, s = 1, i = 0) { m.add(new THREE.CylinderGeometry(0.1 * s, 0.17 * s, 1.2 * s, 6), "#8a5f3b", x, 0.6 * s, z); for (let k = 0; k < 3; k++) m.add(new THREE.IcosahedronGeometry((0.72 - k * 0.14) * s, 0), ["#5f9e4c", "#73b158", "#8cc566"][k], x + (rnd(i + k) - 0.5) * 0.3 * s, (1.4 + k * 0.5) * s, z, { ry: i + k }); }
const SHOPS = ["#c8664a", "#e2b25a", "#4f8fa6", "#8a5fb0", "#6aa36c", "#d98a9a"], NAMES = ["#fff3d6", "#2a2540"];
function street(g: THREE.Group, night: boolean) {
  const m = maker(g); m.box("#b9b4bd", 44, 0.14, 7.2, 0, -0.14, -1.2); for (let i = -14; i < 15; i++) for (let k = 0; k < 3; k++) if ((i + k) % 2) m.box("#c9c4cb", 1.42, 0.02, 1.42, i * 1.5, -0.005, -3.6 + k * 1.6); m.box("#54505e", 44, 0.08, 7, 0, -0.2, 5.9); m.box("#e6e0d4", 44, 0.12, 0.24, 0, -0.08, 2.44); for (let i = -8; i < 9; i++) m.box("#f4e9b8", 1.2, 0.02, 0.14, i * 2.6, -0.11, 5.8);
  // A parade of shops: brick above, a painted front below, awnings and lit windows.
  for (let i = -5; i <= 5; i++) { const x = i * 3.5, c = SHOPS[(i + 10) % 6], h = 3.6 + rnd(i * 3) * 1.8, brick = ["#c98f6b", "#d8b48a", "#b97a5e"][(i + 9) % 3]; m.box(brick, 3.44, h, 2.6, x, 2.5, -6); m.box(c, 3.44, 2.56, 2.7, x, 0, -6); m.box("#fff3d6", 3.1, 0.42, 0.1, x, 2.12, -4.62); for (let k = 0; k < 5; k++) m.box(NAMES[1], 0.24 + rnd(i + k) * 0.18, 0.14, 0.05, x - 1.0 + k * 0.48, 2.26, -4.56); m.box(night ? "#ffd98a" : "#bfe6f2", 1.9, 1.4, 0.08, x - 0.45, 0.45, -4.62, { glow: night ? 0.8 : 0.12 }); m.box("#3d3550", 0.8, 1.9, 0.08, x + 1.12, 0, -4.62); m.box("#ffd66b", 0.07, 0.07, 0.08, x + 0.86, 0.9, -4.57, { glow: 0.4 });
    for (let k = 0; k < 6; k++) m.add(carved(0.54, 0.07, 1.0, 0.02), k % 2 ? c : "#fff7e6", x - 1.36 + k * 0.544, 2.02, -4.22, { rx: 0.42 }); for (const k of [-0.9, 0.9]) { m.box("#fff3d6", 1.06, 1.26, 0.1, x + k, 3.02, -4.72); m.box(night && rnd(i * k) > 0.4 ? "#ffd98a" : "#8fc4de", 0.84, 1.04, 0.12, x + k, 3.13, -4.7, { glow: night ? 0.7 : 0.05 }); } m.add(tapered(3.6, 0.9, 2.8, 0.62), "#7a5a72", x, 2.5 + h + 0.44, -6); if (i % 2) m.box("#a86a52", 0.5, 0.9, 0.5, x + 1, 2.5 + h + 0.3, -6); }
  for (const x of [-6.2, 6.2]) prop(g, "street-lamp", x, 1.7, { scale: 0.9 }); prop(g, "postbox", 4.1, -3.4, { scale: 0.85 }); prop(g, "bin", -4.6, -3.5, { scale: 0.8 }); prop(g, "bench", -2.9, -3.8, { scale: 0.9 }); prop(g, "planter", 2.5, -3.9, { scale: 0.9 }); prop(g, "round-tree", -7.6, -2.6, { scale: 0.9 }); prop(g, "round-tree", 7.8, -2.6, { scale: 0.9 });
}
function shop(g: THREE.Group) {
  const m = maker(g); m.box("#efe4d0", 16, 0.12, 14, 0, -0.12, 0); for (let i = -5; i < 6; i++) for (let k = -4; k < 5; k++) if ((i + k) % 2) m.box("#e2d4ba", 1.36, 0.02, 1.36, i * 1.4, -0.005, k * 1.4); m.box("#f7ecd6", 16, 4.2, 0.3, 0, 0, -4); m.box("#69a96b", 16, 0.5, 0.36, 0, 2.9, -3.96);
  const goods = ["#d0483e", "#f2c14a", "#46a0b6", "#8a5fb0", "#69a96b", "#e8894a", "#e05a8a"]; const shelf = (x: number, z: number, w: number, ry = 0) => { const s = new THREE.Group(); s.position.set(x, 0, z); s.rotation.y = ry; g.add(s); m.box("#8d7f9a", w, 1.95, 0.42, 0, 0, 0, { in: s }); for (let r = 0; r < 4; r++) { m.box("#fff7e6", w + 0.04, 0.05, 0.62, 0, 0.16 + r * 0.46, 0.06, { in: s }); for (let i = 0; i < w / 0.24 - 1; i++) { const k = rnd(i * 7 + r * 3 + x); m.box(goods[Math.floor(k * 7)], 0.17, 0.2 + k * 0.12, 0.16, -w / 2 + 0.2 + i * 0.24, 0.21 + r * 0.46, 0.24, { in: s }); } } };
  shelf(-3.6, -3.3, 3.2); shelf(0, -3.3, 3.2); shelf(3.6, -3.3, 3.2); shelf(-5.4, -0.4, 3.4, Math.PI / 2);
  m.box("#c9803f", 2.6, 0.95, 0.8, 3.3, 0, -1.1); m.box("#fff7e6", 2.7, 0.08, 0.9, 3.3, 0.95, -1.1); m.box("#2a2540", 0.42, 0.36, 0.3, 3.9, 1.03, -1.1); m.box("#8fd0ff", 0.34, 0.2, 0.04, 3.9, 1.14, -0.94, { glow: 0.7 }); for (let i = 0; i < 6; i++) m.add(new THREE.IcosahedronGeometry(0.1, 0), ["#d0483e", "#e8894a", "#69a96b"][i % 3], 2.4 + (i % 3) * 0.2, 1.08 + Math.floor(i / 3) * 0.13, -1.1); for (const x of [-3, 3]) m.box("#fff7dd", 3, 0.08, 0.3, x, 3.7, -1.6, { glow: 1 });
}
function playground(g: THREE.Group) {
  const m = maker(g); m.box("#7fbf6a", 60, 0.12, 50, 0, -0.14, 0); m.add(new THREE.CylinderGeometry(6.2, 6.3, 0.05, 9), "#e0a07a", 0, -0.02, -1); m.add(new THREE.CylinderGeometry(3.2, 3.3, 0.06, 8), "#edb98f", 0.6, 0, -1.4);
  for (const x of [-0.9, 0.9]) for (const s of [-1, 1]) m.add(new THREE.CylinderGeometry(0.06, 0.07, 2.5, 6), "#d0483e", -3.4 + x * 1.35, 1.2, -3.4 + s * 0.5, { rx: -s * 0.36 }); m.add(new THREE.CylinderGeometry(0.06, 0.06, 2.7, 6), "#f2c14a", -3.4, 2.35, -3.4, { rz: Math.PI / 2 }); for (const x of [-0.55, 0.55]) { for (const k of [-0.18, 0.18]) m.add(new THREE.CylinderGeometry(0.014, 0.014, 1.65, 4), "#4d4542", -3.4 + x + k, 1.52, -3.4); m.box("#46a0b6", 0.46, 0.07, 0.24, -3.4 + x, 0.66, -3.4); }
  for (const x of [-0.42, 0.42]) for (const z of [-0.42, 0.42]) m.add(new THREE.CylinderGeometry(0.06, 0.06, 2.3, 6), "#f2c14a", 3.1 + x, 1.15, -3.9 + z); m.box("#46a0b6", 1.05, 0.1, 1.05, 3.1, 1.35, -3.9); m.add(new THREE.ConeGeometry(0.95, 0.7, 4), "#d0483e", 3.1, 2.62, -3.9, { ry: Math.PI / 4 }); m.add(carved(0.66, 0.08, 2.1, 0.02), "#ffd66b", 3.1, 0.72, -2.55, { rx: 0.72 }); for (let i = 0; i < 4; i++) m.box("#8a5f3b", 0.7, 0.06, 0.1, 3.1, 0.3 + i * 0.3, -4.5);
  for (let i = -9; i < 10; i++) { m.box("#fff3d6", 0.13, 1.0, 0.09, i * 0.9, 0, -6.4); m.box("#fff3d6", 0.13, 1.0, 0.09, i * 0.9 + 0.45, 0, -6.4); } for (const y of [0.35, 0.75]) m.box("#e9dcc0", 17, 0.09, 0.07, 0, y, -6.45); for (let i = 0; i < 9; i++) tree(m, -9 + i * 2.3, -8 - rnd(i) * 2, 1.1 + rnd(i * 3) * 0.7, i); m.box("#c98f6b", 9, 3.4, 3, -7, 0, -13); m.box("#fff3d6", 9.2, 0.3, 3.2, -7, 3.4, -13); prop(g, "bench", -5, -0.6, { turn: 1.2 });
}
function hall(g: THREE.Group) {
  const m = maker(g); m.box("#b5473f", 30, 0.12, 24, 0, -0.14, 0); m.box("#d9a441", 3.2, 0.03, 20, 0, -0.02, 0); m.box("#8f2f3a", 2.7, 0.04, 20, 0, -0.01, 0); m.box("#fff0d2", 24, 6, 0.4, 0, 0, -5); for (let i = -3; i <= 3; i++) { m.add(new THREE.CylinderGeometry(0.28, 0.33, 4.8, 9), "#fffaf0", i * 3, 2.4, -4.2); m.box("#e8b93e", 0.8, 0.3, 0.8, i * 3, 4.8, -4.2); m.box("#e8b93e", 0.8, 0.2, 0.8, i * 3, 0, -4.2); if (i < 3) { m.box("#a9d6f2", 1.3, 2.6, 0.1, i * 3 + 1.5, 1.2, -4.78, { glow: 0.3 }); for (const s of [-1, 1]) m.box("#8f2f3a", 0.36, 3, 0.16, i * 3 + 1.5 + s * 0.8, 1.05, -4.7); } }
  for (const x of [-3.2, 3.2]) { m.add(new THREE.CylinderGeometry(0.02, 0.02, 1.4, 4), "#d9a441", x, 5, -1); for (let i = 0; i < 6; i++) m.add(new THREE.OctahedronGeometry(0.13), "#fff0b8", x + Math.cos(i * 1.05) * 0.5, 4.3, -1 + Math.sin(i * 1.05) * 0.5, { glow: 1.1 }); }
}
export function buildFilmSet(film: Film, reduced: boolean): FilmSet {
  const g = new THREE.Group(), movers: ((t: number) => void)[] = [], p = film.place, night = film.mood === "night"; let ready: Promise<unknown> = Promise.resolve(), sky = SKY[p]; if (night && (p === "street" || p === "park" || p === "playground")) sky = "#20264e"; if (film.mood === "gold") sky = "#ffd79a"; if (film.mood === "night" && p === "land") sky = "#232a55";
  if (p === "walk") {
    const l = sceneLand(film.scene ?? "hills"), made = buildLand(g, { land: l, tiles: sceneTiles(film.scene ?? "hills"), cols: 30, rows: 20 } as unknown as WorldMap, { bend: () => {}, light: false, film: true }); sky = l.pal.sky; movers.push((t) => made.update(t, reduced));
  } else if (p === "land") {
    buildStoryLand(g, film.land ?? "hills");
    const fake = (film.props ?? []) as StoryProp[], m = maker(g); const s = buildStoryScene(g, { set: fake, cast: [], talk: [] } as unknown as StoryChapter, { colour: "#e8b93e", person: () => ({ root: new THREE.Group(), play() {} }), box: (o, c, x0, y0, z0, x1, y1, z1) => m.box(c, x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, y0, (z0 + z1) / 2, { in: o }), cyl: (o, c, x, z, y0, y1, r, seg = 8, r2) => m.add(new THREE.CylinderGeometry(r2 ?? r, r, y1 - y0, seg), c, x, (y0 + y1) / 2, z, { in: o }) }); movers.push((t) => s.update(t, { x: -99, z: -99 }, new Set()));
  } else if (p === "street") street(g, night); else if (p === "shop") shop(g); else if (p === "playground") playground(g); else if (p === "hall") hall(g);
  else {
    const m = maker(g), floor = m.box(p === "park" ? "#7fb069" : p === "alley" ? "#2d2140" : "#d9c9a8", 60, 0.1, 60, 0, -0.12, 0); floor.receiveShadow = true;
    ready = loader.loadAsync(`/world3d/cut-${KIT[p]}.glb`).then((k) => { k.scene.traverse((o) => { const x = o as THREE.Mesh; if (!x.isMesh) return; x.castShadow = x.receiveShadow = true; const mt = x.material as THREE.MeshStandardMaterial; if (p === "alley" && !reduced && mt?.emissive?.getHex()) { const f = Math.random() * 6; movers.push((t) => { mt.emissiveIntensity = 0.85 + Math.sin(t * 2.4 + f) * 0.3; }); } }); g.add(k.scene); }).catch(() => {});
    if (p === "park") for (let i = 0; i < 7; i++) tree(m, -11 + i * 3.7, -9 - rnd(i) * 3, 1.6 + rnd(i * 5) * 0.7, i);
  }
  return { object: g, ready, sky, update: (t) => movers.forEach((f) => f(t)) };
}

// ── Crowds: each look is posed once, frozen, and drawn many times in a single batch ──
export interface Crowd { play: (pose: string) => void; update: (t: number, reduced: boolean) => void; dispose: () => void }
function freeze(c: Character3D) {
  c.object.updateMatrixWorld(true); const back = c.object.matrixWorld.clone().invert(), out: { geo: THREE.BufferGeometry; mat: THREE.Material }[] = [], v = new THREE.Vector3();
  c.object.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh) return; const geo = m.geometry.clone(), pos = geo.attributes.position as THREE.BufferAttribute, to = new Float32Array(pos.count * 3); for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); m.applyBoneTransform(i, v); v.applyMatrix4(m.matrixWorld).applyMatrix4(back); to.set([v.x, v.y, v.z], i * 3); } geo.setAttribute("position", new THREE.BufferAttribute(to, 3)); geo.deleteAttribute("skinIndex"); geo.deleteAttribute("skinWeight"); geo.computeVertexNormals(); out.push({ geo, mat: m.material as THREE.Material }); });
  return out;
}
export async function buildCrowd(parent: THREE.Object3D, r: Rank, poses: string[], alive: () => boolean): Promise<Crowd | null> {
  const [x0, z0, x1, z1] = r.area, spots: { x: number; z: number; s: number; f: number }[] = [], cols = Math.max(1, Math.round(Math.sqrt(r.n * Math.max(0.4, Math.abs(x1 - x0)) / Math.max(0.4, Math.abs(z1 - z0))))), rows = Math.ceil(r.n / cols);
  for (let i = 0; i < r.n; i++) { const j = r.rows ? 0.1 : 0.55, u = cols > 1 ? (i % cols) / (cols - 1) : 0.5, w = rows > 1 ? Math.floor(i / cols) / (rows - 1) : 0.5; spots.push({ x: x0 + (x1 - x0) * u + (rnd(i * 3 + r.n) - 0.5) * j, z: z0 + (z1 - z0) * w + (rnd(i * 5 + r.n) - 0.5) * j, s: 0.93 + rnd(i * 7) * 0.13, f: rnd(i * 11) * 6 }); }
  const people: Character3D[] = [], batches: { pose: string; mesh: THREE.InstancedMesh; mine: typeof spots }[] = [], dummy = new THREE.Object3D();
  for (const [k, who] of r.who.entries()) {
    const mine = spots.filter((_, i) => i % r.who.length === k); if (!mine.length) continue;
    const c = personOf(who) ? await buildFigure(personOf(who)!.costume, (personOf(who)!.height ?? 1.15) * (r.h ?? 1), "felt") : await buildCharacter(lookFor(who), r.h ?? 1.6, null, "felt"); if (!alive()) { c.dispose(); return null; } people.push(c);
    for (const pose of poses) { c.play(pose); for (let i = 0; i < 24; i++) c.update(0.045, false); for (const { geo, mat } of freeze(c)) { const mesh = new THREE.InstancedMesh(geo, mat, mine.length); mesh.castShadow = false; mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.visible = false; parent.add(mesh); batches.push({ pose, mesh, mine }); } }
  }
  let now = r.pose ?? "idle", since = 0, at = 0;
  const lay = (t: number, still: boolean) => { const amp = /cheer|roar|wave|leap/.test(now) ? 0.13 : /worship|clap/.test(now) ? 0.035 : 0.008, sp = amp > 0.1 ? 9 : amp > 0.03 ? 4 : 1.8, run = /run|walk/.test(now) ? (t - since) * (now === "run" ? 3.2 : 1.1) : 0; for (const b of batches) { b.mesh.visible = b.pose === now; if (!b.mesh.visible) continue; b.mine.forEach((s, i) => { const yaw = Math.atan2(r.face[0] - s.x, r.face[1] - s.z) + (rnd(s.f) - 0.5) * 0.25 + (run ? Math.PI : 0); dummy.position.set(s.x + (run ? Math.sin(yaw) * run : 0), still ? 0 : Math.abs(Math.sin(t * sp + s.f)) * (run ? 0.08 : amp), s.z + (run ? Math.cos(yaw) * run : 0)); dummy.rotation.set(0, yaw, still ? 0 : Math.sin(t * sp * 0.5 + s.f) * amp * 0.25); dummy.scale.setScalar(s.s); dummy.updateMatrix(); b.mesh.setMatrixAt(i, dummy.matrix); }); b.mesh.instanceMatrix.needsUpdate = true; } };
  lay(0, true); return { play(p) { if (batches.some((b) => b.pose === p)) { now = p; since = at; } }, update(t, reduced) { at = t; lay(t, reduced); }, dispose() { batches.forEach((b) => { b.mesh.geometry.dispose(); b.mesh.dispose(); b.mesh.removeFromParent(); }); people.forEach((p) => p.dispose()); } };
}
/** "npc:12", "pack:nurse", "npc:12@9" (aged 9). */
export function lookFor(who: string): Avatar { const [, kind, id, age] = /^(npc|pack):([^@]+)(?:@(\d+))?$/.exec(who) ?? [null, "npc", "31", undefined]; const base = (kind === "npc" ? npcLook(Number(id)) : { ...look({}) }) as Avatar & { lifeAge?: number; skinUrl?: string }; if (kind === "pack") base.skinUrl = `/skins/${id}.png`; if (age) base.lifeAge = Number(age); else if (kind === "pack") base.lifeAge = 35; return base; }
