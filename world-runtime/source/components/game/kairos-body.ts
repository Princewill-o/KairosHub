/**
 * The Kairos person, sculpted in code: one low-poly body with natural
 * proportions, a modelled face, real hair volumes and draped clothes.
 *
 * Everything here is original geometry. Each person becomes a single skinned
 * mesh with baked vertex colours (one draw call), bound to the joint names the
 * existing walk / run / idle clips drive.
 *
 * Authoring space: metres, 1.8 tall, sole at y=0, facing +Z, the person's
 * right hand at -X. Vertices are turned to the rig's -Z facing as they land.
 */
import * as THREE from "three";

export const BODY_HEIGHT = 1.8;
export const BONES = ["root", "pelvis", "left_leg_upper", "left_leg_lower", "left_foot", "right_leg_upper", "right_leg_lower", "right_foot", "waist", "chest", "left_arm_upper", "left_arm_lower", "left_hand", "right_arm_upper", "right_arm_lower", "right_hand", "neck", "head"] as const;
export type BoneName = (typeof BONES)[number];
const B = Object.fromEntries(BONES.map((b, i) => [b, i])) as Record<BoneName, number>;
/** Joint positions in authoring space. */
export const JOINT: Record<BoneName, [number, number, number]> = {
  root: [0, 0, 0], pelvis: [0, 0.93, 0], waist: [0, 1.05, 0], chest: [0, 1.2, 0], neck: [0, 1.475, -0.005], head: [0, 1.55, 0],
  left_leg_upper: [0.088, 0.9, 0], left_leg_lower: [0.092, 0.49, 0.004], left_foot: [0.095, 0.08, -0.012],
  right_leg_upper: [-0.088, 0.9, 0], right_leg_lower: [-0.092, 0.49, 0.004], right_foot: [-0.095, 0.08, -0.012],
  left_arm_upper: [0.185, 1.415, 0], left_arm_lower: [0.205, 1.145, 0], left_hand: [0.212, 0.9, 0.01],
  right_arm_upper: [-0.185, 1.415, 0], right_arm_lower: [-0.205, 1.145, 0], right_hand: [-0.212, 0.9, 0.01],
};
const PARENT: Record<BoneName, BoneName | null> = {
  root: null, pelvis: "root", waist: "pelvis", chest: "waist", neck: "chest", head: "neck",
  left_leg_upper: "pelvis", left_leg_lower: "left_leg_upper", left_foot: "left_leg_lower",
  right_leg_upper: "pelvis", right_leg_lower: "right_leg_upper", right_foot: "right_leg_lower",
  left_arm_upper: "chest", left_arm_lower: "left_arm_upper", left_hand: "left_arm_lower",
  right_arm_upper: "chest", right_arm_lower: "right_arm_upper", right_hand: "right_arm_lower",
};

export type Outfit = "tshirt" | "stripes" | "polo" | "jersey" | "vest" | "shirt" | "check" | "hoodie" | "jacket" | "varsity" | "puffer" | "raincoat" | "coat" | "suit" | "uniform" | "scrubs" | "hivis" | "labcoat" | "chef" | "apron" | "overalls" | "tracksuit" | "jumpsuit" | "dress" | "skirt" | "abaya" | "gown" | "robe" | "tunic" | "armour" | "spacesuit" | "cape";
export type Hat = "none" | "cap" | "beanie" | "hijab" | "hardhat" | "scrubcap" | "police" | "chef" | "fire" | "crown" | "helmet" | "roman" | "mortar" | "fedora" | "headset" | "mask" | "band" | "veil" | "veil-crown" | "wrap" | "turban" | "tall-hat" | "bubble";
export interface PersonSpec {
  skin: string; hair: string; hairColor: string; eyes?: string; beard?: "none" | "short" | "full"; freckles?: boolean;
  outfit: Outfit; top: string; under?: string; accent?: string; legs: string; shoe: string; shorts?: boolean;
  hat?: Hat; hatColor?: string; glasses?: boolean; shades?: boolean; scarf?: boolean; backpack?: boolean; cross?: boolean;
  frame?: "masc" | "fem"; build?: "slim" | "standard" | "broad"; sandals?: boolean;
  sash?: string; trim?: string; mantle?: string; prop?: "staff" | "spear" | "scroll" | "jar" | "sheaf" | "sling" | "basket";
}

type W = [number, number][];
type V = [number, number, number];
type Ring = { y: number; x?: number; z?: number; rx: number; f: number; b?: number; n?: number; col?: string; fold?: number };
type ColorFn = (v: V, ring: number, theta: number) => [string, number] | string;
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ss = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const bump = (d: number, w: number) => Math.exp(-(d * d) / (w * w));
export const shade = (hex: string, by: number) => { const c = new THREE.Color(hex); const h = { h: 0, s: 0, l: 0 }; c.getHSL(h); return "#" + c.setHSL(h.h, clamp(h.s * (by < 0 ? 1.06 : 0.96)), clamp(h.l + by)).getHexString(); };
const noise = (a: number, b = 0, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };

class Clay {
  pos: number[] = []; col: number[] = []; ji: number[] = []; jw: number[] = []; idx: number[] = [];
  private cache = new Map<string, THREE.Color>();
  vert(v: V, w: W, col: string, ao = 1) {
    this.pos.push(-v[0], v[1], -v[2]);
    let c = this.cache.get(col); if (!c) this.cache.set(col, (c = new THREE.Color(col)));
    this.col.push(c.r * ao, c.g * ao, c.b * ao);
    const four = [...w].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = four.reduce((s, x) => s + x[1], 0) || 1;
    for (let i = 0; i < 4; i++) { this.ji.push(four[i]?.[0] ?? 0); this.jw.push((four[i]?.[1] ?? 0) / sum); }
    return this.pos.length / 3 - 1;
  }
  tri(a: number, b: number, c: number) { this.idx.push(a, b, c); }
  /** A grid of points; `wrap` closes it round. */
  grid(rows: number, cols: number, at: (r: number, c: number) => V, w: (v: V) => W, col: (v: V, r: number, c: number) => [string, number] | string, wrap = true, flip = false) {
    const start = this.pos.length / 3;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const v = at(r, c), k = col(v, r, c); typeof k === "string" ? this.vert(v, w(v), k) : this.vert(v, w(v), k[0], k[1]); }
    const n = wrap ? cols : cols - 1;
    for (let r = 0; r < rows - 1; r++) for (let c = 0; c < n; c++) {
      const a = start + r * cols + c, b = start + r * cols + ((c + 1) % cols), d = a + cols, e = b + cols;
      if (flip) { this.tri(a, b, d); this.tri(b, e, d); } else { this.tri(a, d, b); this.tri(b, d, e); }
    }
    return start;
  }
  /** Horizontal rings, top to bottom, around a vertical-ish limb. */
  loft(rings: Ring[], seg: number, w: (v: V) => W, col: string | ColorFn, o: { capTop?: boolean; capBottom?: boolean; folds?: number; from?: number; to?: number } = {}) {
    const open = o.from !== undefined;
    const cols = open ? seg + 1 : seg;
    const theta = (c: number) => open ? lerp(o.from!, o.to!, c / seg) : (c / seg) * Math.PI * 2;
    const at = (r: number, c: number): V => {
      const R = rings[r], t = theta(c), s = Math.sin(t), k = Math.cos(t), n = 2 / (R.n ?? 2.15);
      const fold = 1 + (R.fold ?? 0) * Math.sin(t * (o.folds ?? 9) + 0.6 + (R.y) * 1.4);
      const px = Math.sign(s) * Math.abs(s) ** n * R.rx * fold, pz = Math.sign(k) * Math.abs(k) ** n * (k >= 0 ? R.f : R.b ?? R.f) * fold;
      return [(R.x ?? 0) + px, R.y, (R.z ?? 0) + pz];
    };
    const paint = (v: V, r: number, c: number): [string, number] => {
      const R = rings[r], t = theta(c), k = typeof col === "function" ? col(v, r, t) : R.col ?? col;
      const groove = 1 - (R.fold ?? 0) * 3.2 * (0.5 - 0.5 * Math.sin(t * (o.folds ?? 9) + 0.6 + R.y * 1.4));
      return typeof k === "string" ? [k, groove] : [k[0], k[1] * groove];
    };
    const start = this.grid(rings.length, cols, at, w, paint, !open);
    const cap = (r: number, up: boolean) => {
      const R = rings[r], v: V = [R.x ?? 0, R.y, (R.z ?? 0) + (R.f - (R.b ?? R.f)) / 2], k = paint([v[0], v[1], v[2] + R.f], r, 0);
      const m = this.vert(v, w(v), k[0], k[1]), s = start + r * cols;
      for (let c = 0; c < seg; c++) { const a = s + c, b = s + ((c + 1) % cols); up ? this.tri(m, a, b) : this.tri(m, b, a); }
    };
    if (o.capTop) cap(0, true);
    if (o.capBottom) cap(rings.length - 1, false);
  }
  /** A ball or part of one. */
  ball(c: V, r: V, w: W, col: string | ((v: V) => [string, number] | string), seg = 10, rows = 6, from = 0, to = Math.PI, wob = 0, tilt = 0) {
    const ct = Math.cos(tilt), st = Math.sin(tilt);
    this.grid(rows + 1, seg, (i, j) => {
      const p = lerp(from, to, i / rows), t = (j / seg) * Math.PI * 2, k = 1 + (wob ? (noise(i * 1.7 + c[0] * 9, j * 2.3, c[1] * 5) - 0.5) * wob : 0);
      const y = Math.cos(p) * r[1] * k, z = Math.sin(p) * Math.cos(t) * r[2] * k;
      return [c[0] + Math.sin(p) * Math.sin(t) * r[0] * k, c[1] + y * ct - z * st, c[2] + y * st + z * ct];
    }, () => w, (v) => typeof col === "function" ? col(v) : col);
  }
  /** A round rod between two points. */
  rod(a: V, b: V, ra: number, rb: number, w: W, col: string, seg = 6) {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), u = new THREE.Vector3(0, 0, 1).cross(d); if (u.lengthSq() < 0.01) u.set(1, 0, 0).cross(d); u.normalize();
    const q = d.clone().cross(u);
    const P = [[a, 0], [a, ra], [b, rb], [b, 0]] as [V, number][];
    this.grid(4, seg, (i, j) => { const [p, r] = P[i], t = (j / seg) * Math.PI * 2, c = Math.cos(t) * r, s = Math.sin(t) * r; return [p[0] + u.x * c + q.x * s, p[1] + u.y * c + q.y * s, p[2] + u.z * c + q.z * s]; }, () => w, () => col);
  }
  box(c: V, h: V, w: W | ((v: V) => W), col: string) {
    const at = typeof w === "function" ? w : () => w;
    for (const [ax, s] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]] as const) {
      const u = (ax + 1) % 3, q = (ax + 2) % 3, ids: number[] = [];
      for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const v: V = [...c]; v[ax] += h[ax] * s; v[u] += h[u] * i * s; v[q] += h[q] * j; ids.push(this.vert(v, at(v), col)); }
      this.tri(ids[0], ids[1], ids[2]); this.tri(ids[0], ids[2], ids[3]);
    }
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(this.ji, 4));
    g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(this.jw, 4));
    g.setIndex(this.idx); g.computeVertexNormals();
    return g;
  }
}

// ── The head as a surface: [y above chin, half width, front z, back z] ──
const HEAD0 = 1.532;
const HEAD: number[][] = [
  [-0.006, 0.012, 0.066, 0.03], [0.004, 0.034, 0.088, 0.004], [0.024, 0.053, 0.094, -0.02], [0.05, 0.068, 0.093, -0.052], [0.076, 0.078, 0.092, -0.074], [0.104, 0.085, 0.093, -0.088],
  [0.134, 0.09, 0.093, -0.099], [0.164, 0.093, 0.096, -0.106], [0.194, 0.092, 0.095, -0.107], [0.222, 0.084, 0.084, -0.1], [0.246, 0.067, 0.062, -0.082], [0.263, 0.044, 0.035, -0.056], [0.274, 0.018, 0.006, -0.026],
];
const HEAD_TOP = 0.274;
function headRow(y: number) {
  const v = clamp(y, HEAD[0][0], HEAD_TOP); let i = 0; while (i < HEAD.length - 2 && HEAD[i + 1][0] < v) i++;
  const a = HEAD[i], b = HEAD[i + 1], t = (v - a[0]) / (b[0] - a[0]);
  return [lerp(a[1], b[1], t), lerp(a[2], b[2], t), lerp(a[3], b[3], t)];
}
const EYE_Y = 0.133, EYE_X = 0.0365;
/** Soft modelling of the face: sockets, brow, cheeks, muzzle and chin. */
const relief = (x: number, y: number) => -0.0065 * bump((Math.abs(x) - EYE_X) / 0.024, 1) * bump((y - EYE_Y) / 0.017, 1) + 0.005 * bump((Math.abs(x) - 0.032) / 0.03, 1) * bump((y - 0.16) / 0.014, 1)
  + 0.0045 * bump((Math.abs(x) - 0.05) / 0.022, 1) * bump((y - 0.094) / 0.02, 1) + 0.006 * bump(x / 0.032, 1) * bump((y - 0.052) / 0.024, 1) + 0.005 * bump(x / 0.022, 1) * bump((y - 0.012) / 0.014, 1);
/** Head surface at an angle (0 = nose, + = the person's left) and height, pushed out by `out`. */
function onHead(t: number, y: number, out = 0): V {
  const [rx, zf, zb] = headRow(y), cz = (zf + zb) / 2, hz = (zf - zb) / 2, s = Math.sin(t), k = Math.cos(t), n = 2 / 2.25;
  const x = Math.sign(s) * Math.abs(s) ** n * rx, z = cz + Math.sign(k) * Math.abs(k) ** n * hz + (k > 0 ? relief(x, y) : 0);
  const nv = new THREE.Vector3(x / rx, y > 0.15 ? (y - 0.15) / 0.13 : 0, (z - cz) / hz).normalize();
  return [x + nv.x * out, HEAD0 + y + nv.y * out, z + nv.z * out];
}
/** Front-of-face z for features placed by x and y. */
function faceZ(x: number, y: number) { const [rx, zf, zb] = headRow(y), cz = (zf + zb) / 2, hz = (zf - zb) / 2; return cz + hz * Math.max(0, 1 - Math.abs(x / rx) ** 2.25) ** (1 / 2.25) + relief(x, y); }

// ── Skin weights ──
const spineW = (y: number): W => y < 1.05 ? [[B.pelvis, 1 - ss(0.96, 1.08, y)], [B.waist, ss(0.96, 1.08, y)]] : [[B.waist, 1 - ss(1.08, 1.24, y)], [B.chest, ss(1.08, 1.24, y)]];
const armW = (side: 1 | -1) => (v: V): W => {
  const U = side > 0 ? B.left_arm_upper : B.right_arm_upper, L = side > 0 ? B.left_arm_lower : B.right_arm_lower, H = side > 0 ? B.left_hand : B.right_hand;
  const y = v[1];
  if (y > 1.3) { const t = ss(1.455, 1.36, y); return [[B.chest, (1 - t) * 0.85], [U, 0.15 + t * 0.85]]; }
  if (y > 1.0) { const t = ss(1.2, 1.09, y); return [[U, 1 - t], [L, t]]; }
  const t = ss(0.93, 0.885, y); return [[L, 1 - t], [H, t]];
};
const legW = (side: 1 | -1) => (v: V): W => {
  const U = side > 0 ? B.left_leg_upper : B.right_leg_upper, L = side > 0 ? B.left_leg_lower : B.right_leg_lower, F = side > 0 ? B.left_foot : B.right_foot;
  const y = v[1];
  if (y > 0.7) { const t = ss(0.98, 0.84, y); return [[B.pelvis, 1 - t], [U, t]]; }
  if (y > 0.2) { const t = ss(0.56, 0.42, y); return [[U, 1 - t], [L, t]]; }
  const t = ss(0.1, 0.06, y); return [[L, 1 - t], [F, t]];
};
/** Cloth hanging from the waist follows both legs, softly split down the middle. */
const clothW = (v: V): W => {
  const y = v[1]; if (y > 0.98) return spineW(y);
  const hang = ss(0.98, 0.78, y) * 0.86, l = ss(-0.1, 0.1, v[0]), low = ss(0.58, 0.34, y) * 0.75;
  return [[B.pelvis, 1 - hang], [B.left_leg_upper, hang * l * (1 - low)], [B.right_leg_upper, hang * (1 - l) * (1 - low)], [B.left_leg_lower, hang * l * low], [B.right_leg_lower, hang * (1 - l) * low]].filter((x) => x[1] > 0.001) as W;
};
const headW: W = [[B.head, 1]];
/** Veils and long hair: head, then neck, then chest. */
const drapeW = (v: V): W => v[1] > 1.56 ? headW : v[1] > 1.46 ? [[B.head, ss(1.46, 1.56, v[1])], [B.chest, 1 - ss(1.46, 1.56, v[1])]] : [[B.chest, 1]];

const TORSO: [number, number, number, number][] = [ // y, half width, front, back
  [1.485, 0.06, 0.05, 0.062], [1.462, 0.112, 0.062, 0.078], [1.435, 0.158, 0.08, 0.092], [1.39, 0.176, 0.098, 0.1], [1.32, 0.176, 0.113, 0.104], [1.22, 0.166, 0.112, 0.098], [1.12, 0.15, 0.1, 0.088], [1.04, 0.147, 0.097, 0.09], [0.97, 0.156, 0.099, 0.104], [0.9, 0.164, 0.1, 0.114],
];

export function sculptPerson(p: PersonSpec, detail: 0 | 1 = 1) {
  const g = new Clay();
  const S = detail ? { body: 16, limb: 9, face: 20, faceRows: 15 } : { body: 12, limb: 7, face: 14, faceRows: 11 };
  const fem = p.frame === "fem", wide = p.build === "broad" ? 1.1 : p.build === "slim" ? 0.92 : 1;
  const skinDark = shade(p.skin, -0.07), lip = "#" + new THREE.Color(p.skin).lerp(new THREE.Color("#a2433f"), 0.42).getHexString();
  const o = p.outfit, under = p.under ?? "#f2efe6", accent = p.accent ?? shade(p.top, 0.18);
  const robed = ["robe", "gown", "abaya", "dress", "cape", "armour"].includes(o);
  const longCloth = robed || o === "skirt";

  // ── Torso surface, shared by skin, clothes and everything pinned to them ──
  const bodyRow = (y: number) => {
    let i = 0; while (i < TORSO.length - 2 && TORSO[i + 1][0] > y) i++;
    const a = TORSO[i], b = TORSO[i + 1], t = clamp((a[0] - y) / (a[0] - b[0]));
    const waistIn = fem ? 1 - 0.1 * bump(y - 1.1, 0.09) : 1, hip = fem ? 1 + 0.06 * bump(y - 0.92, 0.09) : 1, sh = fem ? 1 - 0.07 * ss(1.28, 1.42, y) : 1;
    return [lerp(a[1], b[1], t) * wide * waistIn * hip * sh, lerp(a[2], b[2], t) * lerp(1, wide, 0.7) + (fem ? 0.012 * bump(y - 1.3, 0.05) : 0), lerp(a[3], b[3], t) * lerp(1, wide, 0.5)];
  };
  const loose: Partial<Record<Outfit, number>> = { hoodie: 0.022, puffer: 0.034, raincoat: 0.026, coat: 0.024, labcoat: 0.018, jacket: 0.02, varsity: 0.02, tracksuit: 0.014, hivis: 0.016, suit: 0.013, jumpsuit: 0.014, tunic: 0.012, robe: 0.014, gown: 0.016, abaya: 0.018, cape: 0.012, scrubs: 0.014, chef: 0.014, spacesuit: 0.04, armour: 0.012, overalls: 0.008, dress: 0.006 };
  const ease = loose[o] ?? 0.008;
  const bodyAt = (x: number, y: number, out = 0) => { const [rx, f] = bodyRow(y), R = rx + ease; return (f + ease) * Math.max(0, 1 - Math.abs(x / R) ** 2.3) ** (1 / 2.3) + out + 0.003; };
  const seg = S.body;
  /** A panel lying on the chest: rows of [y, x left, x right]. */
  const panel = (given: [number, number, number][], col: string, out = 0.004, n = 3, w: (v: V) => W = (v) => spineW(v[1])) => {
    // Follow the body closely: no row more than 3 cm from the next, so nothing sinks into the chest.
    const rows = given.flatMap((r, i) => { const next = given[i + 1]; if (!next) return [r]; const k = Math.max(1, Math.ceil(Math.abs(r[0] - next[0]) / 0.03)); return Array.from({ length: k }, (_, j) => r.map((v, q) => lerp(v, next[q], j / k)) as [number, number, number]); });
    g.grid(rows.length, n + 1, (r, c) => { const [y, a, b] = rows[r], x = lerp(a, b, c / n); return [x, y, bodyAt(x, y, out + 0.004 + (o === "puffer" ? 0.008 : 0))]; }, w, () => col, false, true); };
  const band = (y0: number, y1: number, col: string, out: number, w: (v: V) => W = (v) => spineW(v[1])) => { const a = bodyRow(y0), b = bodyRow(y1), e = ease + out; g.loft([{ y: y0, rx: a[0] + e - 0.004, f: a[1] + e - 0.004, b: a[2] + e - 0.004 }, { y: y0 - 0.004, rx: a[0] + e, f: a[1] + e, b: a[2] + e }, { y: y1 + 0.004, rx: b[0] + e, f: b[1] + e, b: b[2] + e }, { y: y1, rx: b[0] + e - 0.004, f: b[1] + e - 0.004, b: b[2] + e - 0.004 }], seg, w, col); };

  // ── Neck and head ──
  g.loft([{ y: 1.605, rx: 0.052, f: 0.046, b: 0.055, z: -0.014 }, { y: 1.54, rx: 0.052, f: 0.047, b: 0.055, z: -0.012 }, { y: 1.495, rx: 0.057, f: 0.049, b: 0.058, z: -0.006 }, { y: 1.462, rx: 0.085, f: 0.056, b: 0.066 }, { y: 1.43, rx: 0.125, f: 0.076, b: 0.08 }], S.limb + 1, (v) => v[1] > 1.58 ? headW : v[1] > 1.51 ? [[B.head, 0.35], [B.neck, 0.65]] : v[1] > 1.48 ? [[B.neck, 0.6], [B.chest, 0.4]] : [[B.chest, 1]], (v) => [p.skin, v[1] > 1.53 ? 0.8 : 0.93]);
  const rows = S.faceRows;
  const headY = (r: number) => { const t = r / (rows - 1); return HEAD_TOP - (HEAD_TOP + 0.006) * (0.5 - 0.5 * Math.cos(Math.PI * (0.06 + t * 0.94))) / (0.5 - 0.5 * Math.cos(Math.PI)); };
  const blush = (v: V): [string, number] => {
    const y = v[1] - HEAD0, x = Math.abs(v[0]), front = v[2] > 0.03;
    const ao = 1 - (front ? 0.13 * bump((x - EYE_X) / 0.02, 1) * bump((y - EYE_Y) / 0.013, 1) : 0) - 0.14 * ss(0.012, -0.006, y);
    return [front && bump((x - 0.052) / 0.02, 1) * bump((y - 0.088) / 0.018, 1) > 0.45 ? "#" + new THREE.Color(p.skin).lerp(new THREE.Color("#c4544a"), 0.09).getHexString() : p.skin, ao];
  };
  // Denser columns at the front where the face is.
  const faceT = (c: number) => { const u = (c / S.face) * 2 - 1; return Math.PI * (u * 0.55 + u * u * u * 0.45); };
  g.grid(rows, S.face, (r, c) => onHead(faceT(c), headY(r)), () => headW, blush);
  { const top = onHead(0, HEAD_TOP), m = g.vert([0, top[1] + 0.001, -0.01], headW, p.skin), s0 = m - rows * S.face; for (let c = 0; c < S.face; c++) g.tri(m, s0 + c, s0 + ((c + 1) % S.face)); }
  // Nose: bridge, tip and nostril wings.
  const nose: [number, number, number][] = [[0.14, 0.006, 0.001], [0.126, 0.0085, 0.006], [0.11, 0.0115, 0.012], [0.097, 0.0175, 0.0185], [0.087, 0.019, 0.0155], [0.082, 0.0135, 0.003]];
  g.grid(nose.length, 7, (r, c) => { const [y, w, d] = nose[r], t = lerp(-Math.PI / 2, Math.PI / 2, c / 6), x = Math.sin(t) * w; return [x, HEAD0 + y, faceZ(x, y) - 0.003 + Math.cos(t) ** 0.8 * (d + 0.003)]; }, () => headW, (v, r) => r >= 4 ? [skinDark, 0.94] : p.skin, false);
  // Mouth.
  const lips = (y0: number, y1: number, half: number, out: number, col: string, ao: number) => g.grid(3, 7, (r, c) => { const u = c / 3 - 1, taper = Math.sqrt(Math.max(0, 1 - u * u * 0.96)), y = lerp(y0, y0 + (y1 - y0) * taper, r / 2) + 0.0022 * u * u, x = u * half; return [x, HEAD0 + y, faceZ(x, y) + (r === 1 ? out : 0.0006)]; }, () => headW, () => [col, ao], false, y1 > y0);
  lips(0.053, 0.0615, 0.0235, 0.0042, lip, 0.86); lips(0.0525, 0.0425, 0.0215, 0.0052, lip, 1);
  g.grid(2, 7, (r, c) => { const u = c / 3 - 1, x = u * 0.0235, y = 0.0532 - r * 0.0014 + 0.0024 * u * u; return [x, HEAD0 + y, faceZ(x, y) + 0.0036 * (1 - u * u) + 0.0012]; }, () => headW, () => shade(lip, -0.2), false, true);
  // Ears.
  const earsShown = !["hijab", "veil", "veil-crown", "wrap", "mask", "bubble"].includes(p.hat ?? "none") && !["bob", "long"].includes(p.hair);
  if (earsShown) for (const s of [1, -1]) { g.ball([s * 0.092, HEAD0 + 0.12, -0.012], [0.011, 0.028, 0.017], headW, (v) => [p.skin, Math.abs(v[0]) > 0.099 ? 0.86 : 1], 7, 5, 0, Math.PI, 0, -0.18); }
  // Eyes: white, iris, pupil, light, upper lid and lash line.
  const shape = p.eyes ?? "round", eh = shape === "wide" ? 0.0145 : shape === "relaxed" ? 0.0102 : shape === "almond" ? 0.0108 : shape === "smile" ? 0.0104 : 0.0128, ew = shape === "almond" ? 0.0205 : 0.0192;
  const iris = new THREE.Color(p.skin).getHSL({ h: 0, s: 0, l: 0 }).l > 0.6 && noise(p.hairColor.charCodeAt(2), p.skin.charCodeAt(3)) > 0.45 ? ["#4f7f9c", "#5f7d4c", "#6e4a2b"][Math.floor(noise(p.skin.charCodeAt(4), 3) * 3)] : "#4a2c1a";
  for (const s of [1, -1]) {
    const ex = s * EYE_X, z = faceZ(ex, EYE_Y) - 0.0035, ey = HEAD0 + EYE_Y;
    g.ball([ex, ey, z], [ew, eh, 0.0095], headW, "#f4efe8", 9, 6);
    g.ball([ex - s * 0.0008, ey, z + 0.0055], [0.0098, Math.min(0.0106, eh * 0.95), 0.0052], headW, iris, 9, 4);
    g.ball([ex - s * 0.0008, ey, z + 0.0083], [0.0054, 0.0058, 0.0031], headW, "#120d0b", 7, 4);
    if (detail) g.ball([ex + 0.0028, ey + 0.0032, z + 0.0112], [0.0022, 0.0023, 0.0009], headW, "#ffffff", 5, 3);
    // Lid: a slim shell over the top of the eye with a dark lower edge.
    const lidDrop = shape === "relaxed" ? 0.1 : shape === "wide" ? 0.62 : 0.38;
    g.grid(4, 8, (r, c) => { const t = lerp(-1.5, 1.5, c / 7), f = [1.15, 0.85, lidDrop, lidDrop - 0.1][r], cy = Math.sin(f), cr = Math.cos(f); return [ex + Math.sin(t) * (ew + 0.0022) * (0.35 + 0.65 * cr), ey + cy * (eh + 0.0022) - 0.0016 * Math.abs(Math.sin(t)), z + Math.cos(t) * 0.0118 * cr + (r === 3 ? 0.0006 : 0)]; }, () => headW, (_v, r) => r >= 2 ? "#1c1412" : [p.skin, 0.9], false);
    // Brow.
    const brow = p.hairColor === "#d8d5cb" ? "#b9b4a8" : shade(p.hairColor, -0.02);
    g.grid(3, 6, (r, c) => { const u = c / 5, x = lerp(0.015, 0.061, u) * s, y = 0.159 + 0.006 * Math.sin(u * 2.5) - u * 0.004 + (1 - r) * (fem ? 0.0026 : 0.0044) * (1 - u * 0.65); return [x, HEAD0 + y, faceZ(x, y) + (r === 1 ? 0.0048 : 0.001)]; }, () => headW, () => brow, false, s > 0);
  }
  if (p.freckles && detail) for (let i = 0; i < 14; i++) { const x = (noise(i, 1) - 0.5) * 0.1, y = 0.088 + noise(i, 2) * 0.022; if (Math.abs(x) < 0.014) continue; g.ball([x, HEAD0 + y, faceZ(x, y)], [0.0015, 0.0015, 0.0008], headW, skinDark, 4, 2); }

  // ── Hair ──
  const HC = p.hairColor, hat = p.hat ?? "none";
  const covered = ["hijab", "wrap", "veil", "veil-crown", "turban", "scrubcap", "chef", "mask", "bubble", "helmet", "fire", "roman", "beanie", "hardhat"].includes(hat);
  const capped = covered || ["cap", "police", "fedora", "mortar", "tall-hat"].includes(hat);
  /** Hairline height above the chin at an angle round the head. */
  const line = (t: number, nape: number, front = 0.212) => { const a = Math.abs(t); return a < 0.55 ? front - 0.004 * a : a < 1.05 ? lerp(front, 0.178, (a - 0.55) / 0.5) : a < 1.38 ? lerp(0.178, 0.1, (a - 1.05) / 0.33) : a < 1.75 ? lerp(0.1, 0.13, (a - 1.38) / 0.37) : lerp(0.13, nape, ss(1.75, 2.5, a)); };
  const strand = (t: number, r: number, k = 11): [string, number] => [HC, 0.8 + 0.2 * Math.abs(Math.sin(t * k + r * 0.35)) + 0.06 * noise(t * 5, r)];
  const shell = (thick: (t: number, h: number) => number, nape = 0.045, front = 0.212, k = 11, wob = 0) => {
    const cols = S.face + 4, hr = detail ? 8 : 6;
    const T = (c: number) => (c / cols) * Math.PI * 2 - Math.PI;
    g.grid(hr, cols, (r, c) => { const t = T(c), low = line(t, nape, front), h = r / (hr - 1), y = lerp(HEAD_TOP, low, Math.sin(h * Math.PI / 2)); const e = r === hr - 1 ? -0.003 : 1; return onHead(t, y, e < 0 ? e : (thick(t, 1 - h) + wob * (noise(r * 3.1, c * 1.7) - 0.5)) * (h > 0.8 ? 0.75 : 1)); }, () => headW, (_v, r, c) => strand(T(c), r, k), true, true);
    g.ball([0, onHead(0, HEAD_TOP, thick(Math.PI, 1))[1] - 0.001, -0.01], [0.02 + thick(Math.PI, 1) * 0.6, 0.004, 0.022 + thick(Math.PI, 1) * 0.6], headW, HC, cols > 16 ? 10 : 7, 3, 0, Math.PI / 2);
  };
  /** Clumps of curls sitting over the scalp. */
  const curls = (count: number, size: number, out: number, nape: number) => { for (let i = 0; i < count; i++) { const h = (i + 0.5) / count, t = ((i * 2.39996) % (Math.PI * 2)) - Math.PI, low = line(t, nape); const y = lerp(HEAD_TOP - 0.004, low + 0.006, Math.sqrt(h)), c = onHead(t, y, out), r = size * (0.8 + noise(i, 7) * 0.45); g.ball(c, [r, r * 0.9, r], headW, [HC, shade(HC, 0.025), shade(HC, -0.015)][i % 3], 6, 4, 0, Math.PI, 0.3); } };
  /** Hair or cloth falling behind and beside the face to `to` (height above the chin). */
  const fall = (to: number, out: number, half: number, col: (t: number, r: number) => [string, number], w = drapeW) => {
    const hr = detail ? 8 : 6, cols = detail ? 20 : 14;
    for (const layer of [0, 1]) g.grid(hr, cols + 1, (r, c) => {
      const t = Math.PI + lerp(-half, half, c / cols), y = lerp(0.2, to, r / (hr - 1)), edge = 1 - Math.abs(c / cols - 0.5) * 2;
      const v = onHead(t, Math.max(y, 0.09), out * (0.55 + 0.45 * ss(0, 0.25, edge)) - layer * 0.012);
      const drop = ss(0.09, -0.12, y); return [v[0] * (1 + drop * 0.12), HEAD0 + y + (y > 0.15 ? v[1] - HEAD0 - y : 0), Math.min(v[2], 0.05) - drop * (Math.abs(t - Math.PI) < 1 ? 0.03 : 0.01)];
    }, w, (_v, r, c) => col((c / cols) * 6, r), false, layer === 1);
  };
  const style = covered ? (["hijab", "wrap", "veil", "veil-crown", "turban", "scrubcap", "mask", "bubble", "chef"].includes(hat) ? "none" : "crop") : p.hair;
  const flat = capped ? 0.55 : 1;
  if (style === "crop") shell(() => 0.009 * flat, 0.05);
  else if (style === "swoop") { shell((t, h) => (0.014 + 0.016 * h * bump(t - 0.35, 0.9)) * flat, 0.04, 0.206, 9); if (!capped) for (let i = 0; i < 5; i++) { const u = i / 4, t = lerp(-0.62, 0.55, u); const c = onHead(t, 0.215 + 0.012 * Math.sin(u * 3), 0.013); g.ball(c, [0.026, 0.0145, 0.02], headW, i % 2 ? HC : shade(HC, 0.03), 7, 4, 0, Math.PI, 0, 0.35); } }
  else if (style === "curly") { shell(() => 0.011 * flat, 0.035); curls(capped ? 0 : detail ? 48 : 30, detail ? 0.0195 : 0.025, 0.014, 0.05); if (capped) curls(14, 0.014, 0.004, 0.03); }
  else if (style === "afro") shell((_t, h) => (0.04 + 0.03 * ss(0, 0.5, h)) * (capped ? 0.3 : 1), 0.05, 0.214, 17, 0.012);
  else if (style === "braids") { shell(() => 0.009 * flat, 0.05, 0.212, 16); const n = detail ? 9 : 7; for (let i = 0; i < n; i++) { const t = Math.PI + lerp(-1.45, 1.45, i / (n - 1)); let a = onHead(t, 0.09, 0.006); for (let k = 0; k < 6; k++) { const b: V = [a[0] * (1 + 0.012 * k), a[1] - 0.04, a[2] - (k < 3 ? 0.004 : -0.002)]; g.ball([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [0.0105 - k * 0.0006, 0.024, 0.0105 - k * 0.0006], drapeW(a), k % 2 ? HC : shade(HC, 0.035), 5, 4); a = b; } } }
  else if (style === "bob") { shell(() => 0.018 * flat, 0.05, 0.208, 10); fall(0.012, 0.022, 1.9, (t, r) => strand(t * 2.4, r), () => headW); }
  else if (style === "long") { shell(() => 0.017 * flat, 0.05, 0.21, 10); fall(-0.17, 0.021, 1.85, (t, r) => strand(t * 2.4, r)); }
  else if (style === "puffs") { shell(() => 0.008 * flat, 0.05, 0.212, 14); for (const s of [1, -1]) { g.ball([s * 0.088, HEAD0 + 0.242, -0.03], [0.05, 0.05, 0.05], headW, (v) => [HC, 0.84 + noise(v[0] * 90, v[1] * 90) * 0.25], detail ? 11 : 8, detail ? 7 : 5, 0, Math.PI, 0.16); g.ball([s * 0.066, HEAD0 + 0.222, -0.022], [0.017, 0.017, 0.017], headW, p.top, 6, 4); } }

  // ── Beard ──
  if (p.beard && p.beard !== "none") {
    const full = p.beard === "full", th = full ? 0.017 : 0.0065, cols = detail ? 20 : 14;
    const top = (a: number) => a < 0.3 ? 0.037 : a < 0.62 ? lerp(0.037, 0.066, (a - 0.3) / 0.32) : lerp(0.066, 0.118, ss(0.62, 1.4, a));
    g.grid(6, cols + 1, (r, c) => {
      const t = lerp(-1.42, 1.42, c / cols), a = Math.abs(t), y = lerp(top(a), -0.006, r / 5), edge = r === 0 || c === 0 || c === cols;
      const v = onHead(t, y, edge ? 0.0004 : th * (0.7 + 0.5 * noise(r * 2.2, c * 1.3)) * (1 - 0.35 * ss(0.8, 1.42, a)));
      if (full && r >= 3) { v[1] -= (r - 2) * 0.016 * Math.exp(-a * a * 1.4); v[2] += 0.004 * (5 - r); }
      return v;
    }, () => headW, (_v, r, c) => strand(c * 0.9, r, 3), false, true);
    for (const s of [1, -1]) g.ball([s * 0.0145, HEAD0 + 0.069, faceZ(0.0145, 0.069) + 0.0005], [0.0165, 0.0052, full ? 0.0065 : 0.004], headW, HC, 7, 4);
  }

  // ── Hats and head coverings ──
  const HT = p.hatColor ?? p.top, dome = (col: string, out: number, low: number, k = 0, lowBack = low) => { const cols = S.face; g.grid(7, cols, (r, c) => { const t = (c / cols) * Math.PI * 2 - Math.PI, y0 = lerp(low, lowBack, 0.5 - 0.5 * Math.cos(t)), h = r / 6; return r === 6 ? onHead(t, y0, out - 0.008) : onHead(t, lerp(HEAD_TOP, y0, Math.sin((h * 6 / 5) * Math.PI / 2)), out); }, () => headW, (_v, r, c) => [col, k ? 0.86 + 0.14 * Math.abs(Math.sin(c * k)) : r === 5 ? 0.9 : 1], true, true); g.ball([0, onHead(0, HEAD_TOP, out)[1] - 0.001, -0.01], [0.02 + out * 0.6, 0.004, 0.022 + out * 0.6], headW, col, 9, 3, 0, Math.PI / 2); };
  const peak = (col: string, y: number, len: number, wideBy = 0.078, drop = 0.018) => { for (const u of [0, 1]) g.grid(3, 9, (r, c) => { const t = lerp(-1.15, 1.15, c / 8), k = r / 2; return [Math.sin(t) * wideBy * (1 + k * 0.08), HEAD0 + y - k * k * drop - u * 0.004 - Math.abs(t) * 0.004, 0.02 + Math.cos(t) * (0.078 + len * k)]; }, () => headW, () => u ? shade(col, -0.08) : col, false, !!u); };
  const brimRing = (col: string, y: number, r0: number, r1: number, dip = 0) => { for (const u of [0, 1]) g.grid(2, 16, (r, c) => { const t = (c / 16) * Math.PI * 2, k = r ? r1 : r0; return [Math.sin(t) * k * 0.92, HEAD0 + y - u * 0.005 - (r ? dip * Math.abs(Math.cos(t)) : 0), -0.008 + Math.cos(t) * k * 1.1]; }, () => headW, () => u ? shade(col, -0.08) : col, true, !!u); };
  const crown = (y: number) => { const gold = "#e2b13a"; g.loft([{ y: HEAD0 + y + 0.045, rx: 0.1, f: 0.106, b: 0.114, z: -0.006, col: gold }, { y: HEAD0 + y, rx: 0.098, f: 0.104, b: 0.113, z: -0.006, col: shade(gold, -0.1) }], 16, () => headW, (_v, r) => r ? shade(gold, -0.12) : gold); for (let i = 0; i < 8; i++) { const t = (i / 8) * Math.PI * 2; g.rod([Math.sin(t) * 0.099, HEAD0 + y + 0.04, -0.008 + Math.cos(t) * 0.108], [Math.sin(t) * 0.106, HEAD0 + y + 0.088, -0.008 + Math.cos(t) * 0.116], 0.016, 0.001, headW, gold, 4); g.ball([Math.sin(t) * 0.103, HEAD0 + y + 0.022, -0.008 + Math.cos(t) * 0.111], [0.006, 0.006, 0.006], headW, i % 2 ? "#b3263a" : "#2f63b8", 5, 3); } };
  /** Cloth over the hair, open at the face, resting on the shoulders. */
  const veil = (col: string, low: number, open = 0.98, out = 0.02, close = false) => {
    const tops = [HEAD_TOP, 0.262, 0.244, 0.224, 0.206], vr = tops.length + (detail ? 8 : 5), cols = detail ? 22 : 16;
    g.grid(vr, cols + 1, (r, c) => {
      const u = c / cols, y = r < tops.length ? tops[r] : lerp(0.206, low, (r - tops.length + 1) / (vr - tops.length)), gap = y > 0.2 ? open * ss(0.224, 0.206, y) : y > 0.02 ? open : close ? open * ss(-0.045, 0.02, y) : lerp(open, 0.85, ss(0.02, -0.12, y));
      const t = lerp(gap, Math.PI * 2 - gap, u), f = Math.sin(u * Math.PI * 11) * 0.006 * ss(0.12, -0.1, y);
      const v = onHead(t, Math.max(y, 0.1), out + f); const d = ss(0.1, -0.12, y);
      const [bx, bf, bb] = bodyRow(clamp(HEAD0 + y, 0.95, 1.46)), s = Math.sin(t), k = Math.cos(t);
      return [lerp(v[0], s * (bx + 0.045 + f), d), y > 0.16 ? v[1] : HEAD0 + y, lerp(v[2], k * ((k > 0 ? bf : bb) + 0.04 + f), d)];
    }, drapeW, (_v, r, c) => [col, 0.84 + 0.16 * Math.abs(Math.sin((c / cols) * Math.PI * 5.5 + r * 0.12))], false);
    g.ball([0, onHead(0, HEAD_TOP, out)[1] - 0.001, -0.01], [0.02 + out * 0.6, 0.004, 0.022 + out * 0.6], headW, col, 10, 3, 0, Math.PI / 2);
  };
  if (hat === "cap") { dome(HT, 0.016, 0.188, 0, 0.15); peak(HT, 0.196, 0.06); g.ball([0, HEAD0 + HEAD_TOP + 0.014, -0.01], [0.008, 0.005, 0.008], headW, shade(HT, -0.1), 6, 3); }
  else if (hat === "beanie") { dome(HT, 0.02, 0.182, 3.1, 0.12); g.loft([{ y: HEAD0 + 0.214, rx: 0.111, f: 0.114, b: 0.123, z: -0.004 }, { y: HEAD0 + 0.172, rx: 0.113, f: 0.118, b: 0.128, z: -0.004 }], 18, () => headW, (_v, _r, t) => [shade(HT, 0.04), 0.86 + 0.14 * Math.abs(Math.sin(t * 13))]); }
  else if (hat === "hardhat" || hat === "fire") { dome(HT, 0.03, 0.18, 0, 0.16); brimRing(HT, 0.182, 0.09, hat === "fire" ? 0.15 : 0.128); g.loft([{ y: HEAD0 + 0.3, x: 0, rx: 0.014, f: 0.05, b: 0.06 }, { y: HEAD0 + 0.27, rx: 0.018, f: 0.1, b: 0.11 }], 8, () => headW, shade(HT, 0.06), { capTop: true }); if (hat === "fire") g.ball([0, HEAD0 + 0.225, 0.115], [0.02, 0.025, 0.008], headW, "#f0c64a", 7, 4); }
  else if (hat === "scrubcap") { dome(HT, 0.018, 0.196, 2.3, 0.08); }
  else if (hat === "police") { g.loft([{ y: HEAD0 + 0.285, rx: 0.13, f: 0.135, b: 0.135, z: -0.004 }, { y: HEAD0 + 0.262, rx: 0.138, f: 0.145, b: 0.142, z: -0.004 }, { y: HEAD0 + 0.232, rx: 0.106, f: 0.112, b: 0.118, z: -0.004 }, { y: HEAD0 + 0.19, rx: 0.103, f: 0.109, b: 0.117, z: -0.004 }], 18, () => headW, (_v, r) => r < 2 ? HT : "#e9ebf0", { capTop: true }); g.loft([{ y: HEAD0 + 0.224, rx: 0.1075, f: 0.114, b: 0.12, z: -0.004 }, { y: HEAD0 + 0.196, rx: 0.1055, f: 0.112, b: 0.119, z: -0.004 }], 18, () => headW, (_v, _r, t) => Math.floor((t / Math.PI) * 9) % 2 ? "#e9ebf0" : "#14161c"); peak("#14161c", 0.198, 0.04, 0.08, 0.028); g.ball([0, HEAD0 + 0.238, 0.124], [0.014, 0.017, 0.007], headW, "#d9dde4", 7, 4); }
  else if (hat === "chef") { g.loft([{ y: HEAD0 + 0.38, rx: 0.1, f: 0.1, z: -0.008 }, { y: HEAD0 + 0.355, rx: 0.14, f: 0.14, z: -0.008, fold: 0.05 }, { y: HEAD0 + 0.3, rx: 0.136, f: 0.136, z: -0.008, fold: 0.06 }, { y: HEAD0 + 0.262, rx: 0.103, f: 0.106, b: 0.112, z: -0.006 }, { y: HEAD0 + 0.196, rx: 0.102, f: 0.107, b: 0.114, z: -0.006 }], 18, () => headW, HT, { capTop: true, folds: 9 }); }
  else if (hat === "crown") crown(0.205);
  else if (hat === "helmet") { dome(HT, 0.032, 0.17, 0, 0.14); for (const x of [-0.05, 0, 0.05]) g.rod([x, HEAD0 + 0.3 - Math.abs(x) * 0.35, 0.04], [x, HEAD0 + 0.27 - Math.abs(x) * 0.3, -0.1], 0.011, 0.009, headW, "#f4c51b", 5); for (const s of [1, -1]) g.rod([s * 0.094, HEAD0 + 0.17, 0.01], [s * 0.03, HEAD0 - 0.012, 0.05], 0.004, 0.004, headW, "#1b1b1b", 4); }
  else if (hat === "roman") { dome("#a08d5f", 0.022, 0.176, 0, 0.07); for (const s of [1, -1]) g.grid(4, 4, (r, c) => onHead(s * lerp(1.0, 1.55, c / 3), lerp(0.17, 0.045 + (c === 0 ? 0.03 : 0), r / 3), 0.013), () => headW, () => "#8d7b50", false, s < 0); brimRing("#8d7b50", 0.18, 0.1, 0.118, 0); g.rod([0, HEAD0 + 0.3, -0.01], [0, HEAD0 + 0.33, -0.01], 0.012, 0.01, headW, "#8d7b50"); g.grid(3, 9, (r, c) => { const t = lerp(-0.9, 2.1, c / 8); return [[-0.016, 0, 0.016][r], HEAD0 + 0.17 + Math.cos(t) * (0.17 + (r === 1 ? 0.045 : 0)), -0.01 - Math.sin(t) * (0.15 + (r === 1 ? 0.04 : 0))]; }, () => headW, (_v, r, c) => [r === 1 ? "#a8322a" : "#7a2a24", 0.85 + 0.15 * (c % 2)], false); }
  else if (hat === "mortar") { dome(HT, 0.014, 0.2, 0, 0.15); g.box([0, HEAD0 + 0.298, -0.005], [0.13, 0.005, 0.13], headW, HT); g.rod([0, HEAD0 + 0.305, 0], [0.125, HEAD0 + 0.306, 0.06], 0.003, 0.003, headW, "#e2b13a", 4); g.rod([0.128, HEAD0 + 0.306, 0.06], [0.132, HEAD0 + 0.2, 0.062], 0.003, 0.009, headW, "#e2b13a", 5); }
  else if (hat === "fedora") { g.loft([{ y: HEAD0 + 0.318, rx: 0.056, f: 0.075, z: -0.008 }, { y: HEAD0 + 0.31, rx: 0.076, f: 0.09, z: -0.008 }, { y: HEAD0 + 0.24, rx: 0.1, f: 0.108, b: 0.116, z: -0.006 }, { y: HEAD0 + 0.192, rx: 0.103, f: 0.11, b: 0.118, z: -0.006 }], 16, () => headW, (_v, r) => r === 3 ? "#1c1a1a" : HT, { capTop: true }); brimRing(HT, 0.198, 0.1, 0.165, 0.012); }
  else if (hat === "headset") { g.grid(9, 4, (r, c) => { const t = lerp(-1.62, 1.62, r / 8), k = 0.128 + (c === 1 || c === 2 ? 0.008 : 0); return [Math.sin(t) * k * 0.92, HEAD0 + 0.155 + Math.cos(t) * k * 1.12, [-0.026, -0.024, 0.004, 0.006][c]]; }, () => headW, () => "#17181d", false); for (const s of [1, -1]) { g.ball([s * 0.106, HEAD0 + 0.128, -0.008], [0.019, 0.038, 0.034], headW, "#1f2026", 9, 5); g.ball([s * 0.12, HEAD0 + 0.128, -0.008], [0.008, 0.02, 0.018], headW, HT, 8, 4); } g.rod([0.108, HEAD0 + 0.11, 0.015], [0.05, HEAD0 + 0.05, 0.116], 0.003, 0.003, headW, "#17181d", 4); g.ball([0.048, HEAD0 + 0.05, 0.118], [0.009, 0.006, 0.006], headW, "#17181d", 5, 3); }
  else if (hat === "mask") { dome(HT, 0.012, 0.166, 0, -0.02); g.grid(5, 15, (r, c) => onHead(lerp(-1.75, 1.75, c / 14), lerp(0.108, -0.006, r / 4), r === 0 ? 0.002 : 0.0085 + (c === 7 && r === 1 ? 0.022 : 0)), () => headW, () => HT, false, true); g.rod([0.02, HEAD0 + 0.17, -0.12], [0.06, HEAD0 + 0.07, -0.16], 0.012, 0.004, headW, HT, 4); }
  else if (hat === "band") g.loft([{ y: HEAD0 + 0.212, rx: 0.1, f: 0.1, b: 0.112, z: -0.004 }, { y: HEAD0 + 0.186, rx: 0.103, f: 0.105, b: 0.116, z: -0.004 }], 18, () => headW, HT);
  else if (hat === "hijab") { veil(HT, -0.2, 0.92, 0.017, true); g.loft([{ y: 1.572, rx: 0.062, f: 0.072, b: 0.07, z: -0.004 }, { y: 1.53, rx: 0.08, f: 0.082, b: 0.082 }, { y: 1.47, rx: 0.115, f: 0.095, b: 0.09, fold: 0.04 }, { y: 1.4, rx: 0.14, f: 0.13, b: 0.11, fold: 0.05 }, { y: 1.36, rx: 0.12, f: 0.134, b: 0.1, fold: 0.05 }], seg, drapeW, shade(HT, 0.015), { folds: 7 }); }
  else if (hat === "veil" || hat === "veil-crown") { veil(HT, -0.5, 0.98, 0.021); if (hat === "veil-crown") crown(0.212); else g.loft([{ y: HEAD0 + 0.222, rx: 0.112, f: 0.112, b: 0.124, z: -0.004 }, { y: HEAD0 + 0.207, rx: 0.115, f: 0.117, b: 0.128, z: -0.004 }], 18, () => headW, p.trim ?? shade(HT, -0.18)); }
  else if (hat === "wrap") { veil(HT, -0.24, 1.08, 0.022); g.loft([{ y: HEAD0 + 0.234, rx: 0.111, f: 0.111, b: 0.122, z: -0.004 }, { y: HEAD0 + 0.222, rx: 0.121, f: 0.122, b: 0.132, z: -0.004 }, { y: HEAD0 + 0.208, rx: 0.113, f: 0.115, b: 0.126, z: -0.004 }], 18, () => headW, (_v, _r, t) => [p.sash ?? "#4a3324", 0.8 + 0.2 * Math.abs(Math.sin(t * 14))]); }
  else if (hat === "turban") { dome(HT, 0.03, 0.2, 0, 0.14); for (let i = 0; i < 4; i++) { const y = 0.196 + i * 0.022, tilt = (i % 2 ? 1 : -1) * 0.02; g.grid(5, 18, (r, c) => { const t = (c / 18) * Math.PI * 2, a = (r / 4) * Math.PI, k = 0.1 - i * 0.004 + Math.sin(a) * 0.03; return [Math.sin(t) * k * 0.98, HEAD0 + y + Math.cos(a) * 0.017 + Math.cos(t) * -0.012 + Math.sin(t) * tilt, -0.008 + Math.cos(t) * k * 1.08]; }, () => headW, (_v, r) => [HT, r === 0 || r === 4 ? 0.76 : 1]); } }
  else if (hat === "tall-hat") g.loft([{ y: HEAD0 + 0.42, rx: 0.07, f: 0.07, z: -0.01 }, { y: HEAD0 + 0.3, rx: 0.1, f: 0.1, b: 0.106, z: -0.008 }, { y: HEAD0 + 0.2, rx: 0.106, f: 0.11, b: 0.118, z: -0.006 }], 16, () => headW, (_v, r) => r === 2 ? "#e2b13a" : HT, { capTop: true });
  if (p.glasses || p.shades) {
    const rim = p.shades ? "#15161b" : "#2b2320", y = HEAD0 + EYE_Y - 0.001;
    for (const s of [1, -1]) {
      const z = faceZ(EYE_X, EYE_Y) + 0.017;
      if (p.shades) g.ball([s * EYE_X, y, z - 0.002], [0.0235, 0.0165, 0.004], headW, "#1c1f29", 10, 4);
      g.grid(4, 12, (r, c) => { const t = (c / 12) * Math.PI * 2, a = (r / 3) * Math.PI * 2, k = 1 + Math.cos(a) * 0.08; return [s * EYE_X + Math.sin(t) * 0.0245 * k, y + Math.cos(t) * 0.0185 * k, z + Math.sin(a) * 0.002]; }, () => headW, () => rim);
      g.rod([s * 0.06, y + 0.004, z], [s * 0.096, y + 0.004, -0.01], 0.002, 0.002, headW, rim, 4);
    }
    g.rod([-0.013, y + 0.002, faceZ(0, EYE_Y) + 0.02], [0.013, y + 0.002, faceZ(0, EYE_Y) + 0.02], 0.0022, 0.0022, headW, rim, 4);
  }

  // ── Arms and hands ──
  const sleeve: "none" | "cap" | "short" | "long" | "wide" = o === "vest" || o === "overalls" && false ? "none" : ["tshirt", "stripes", "polo", "jersey", "scrubs", "apron"].includes(o) ? "short" : ["dress"].includes(o) ? "short" : o === "armour" ? "short" : ["robe", "gown", "abaya", "cape"].includes(o) ? "wide" : "long";
  for (const s of [1, -1] as const) {
    const w = armW(s), at = (y: number) => y > 1.145 ? s * lerp(0.205, 0.176, clamp((y - 1.145) / 0.29)) * (fem ? 0.95 : 1) * lerp(1, wide, 0.8) : s * lerp(0.212, 0.205, (y - 0.9) / 0.245) * lerp(1, wide, 0.8);
    const th = (fem ? 0.9 : 1) * lerp(1, wide, 0.7), cz = (y: number) => lerp(0.012, 0, clamp((y - 0.9) / 0.25));
    const arm: [number, number][] = [[1.428, 0.02], [1.405, 0.042], [1.34, 0.049], [1.25, 0.045], [1.17, 0.039], [1.12, 0.038], [1.05, 0.038], [0.97, 0.031], [0.905, 0.0255], [0.885, 0.026]];
    if (sleeve !== "long" || detail) g.loft(arm.filter(([y]) => sleeve === "long" || sleeve === "wide" ? y < 1.13 : true).map(([y, r]) => ({ y, x: at(y), z: cz(y), rx: r * th, f: r * th * 1.04 })), S.limb, w, (v) => [p.skin, v[1] < 0.9 ? 0.96 : 1], { capTop: true });
    // Hand: palm, four curled fingers, thumb.
    const hw: W = [[s > 0 ? B.left_hand : B.right_hand, 1]], hx = at(0.88), hz = 0.014;
    g.loft([{ y: 0.9, rx: 0.02, f: 0.026 }, { y: 0.872, rx: 0.0185, f: 0.036 }, { y: 0.83, rx: 0.018, f: 0.042 }, { y: 0.808, rx: 0.015, f: 0.038 }].map((r) => ({ ...r, x: hx, z: hz })), 8, () => hw, p.skin, { capBottom: true });
    if (detail) { for (let i = 0; i < 4; i++) { const z = hz + 0.03 - i * 0.0195, len = [0.05, 0.058, 0.055, 0.043][i], x = hx - s * 0.002; g.rod([x, 0.815, z], [x - s * 0.008, 0.815 - len * 0.6, z + 0.001], 0.0098, 0.0088, hw, p.skin, 5); g.rod([x - s * 0.008, 0.818 - len * 0.6, z + 0.001], [x - s * 0.024, 0.812 - len, z + 0.001], 0.0088, 0.0066, hw, p.skin, 5); } }
    else g.loft([{ y: 0.82, x: hx, z: hz, rx: 0.014, f: 0.037 }, { y: 0.785, x: hx - s * 0.006, z: hz, rx: 0.012, f: 0.035 }, { y: 0.755, x: hx - s * 0.018, z: hz, rx: 0.008, f: 0.026 }], 7, () => hw, p.skin, { capBottom: true });
    g.rod([hx - s * 0.004, 0.872, hz + 0.03], [hx - s * 0.018, 0.835, hz + 0.056], 0.0125, 0.0105, hw, p.skin, 5); g.rod([hx - s * 0.018, 0.837, hz + 0.055], [hx - s * 0.026, 0.808, hz + 0.058], 0.0105, 0.0075, hw, p.skin, 5);
    // Sleeve.
    const puff = o === "puffer" ? 0.02 : o === "spacesuit" ? 0.022 : ["hoodie", "raincoat", "coat", "varsity", "jacket", "hivis", "labcoat"].includes(o) ? 0.013 : 0.008;
    const slCol: ColorFn = (v, r) => o === "varsity" ? under : o === "uniform" && p.accent === "#ffffff" ? "#ffffff" : o === "overalls" || o === "apron" ? under : o === "stripes" ? (r % 2 ? p.top : under) : p.top;
    if (sleeve === "short") g.loft([[1.44, 0.018], [1.429, 0.037], [1.4, 0.053], [1.36, 0.06], [1.31, 0.064], [1.25, 0.066], [1.246, 0.055]].map(([y, r]) => ({ y, x: at(y), rx: (r + 0.002) * th, f: (r + 0.004) * th })), S.limb, w, slCol, { capTop: true });
    else if (sleeve === "long") {
      const lr: [number, number][] = [[1.44, 0.016], [1.429, 0.034], [1.4, 0.049], [1.36, 0.055], [1.32, 0.056], [1.25, 0.052], [1.19, 0.049], [1.145, 0.049], [1.09, 0.047], [1.02, 0.043], [0.95, 0.037], [0.915, 0.034], [0.908, 0.027]];
      g.loft(lr.map(([y, r], i) => ({ y, x: at(y), z: cz(y), rx: (r + puff * (o === "puffer" ? 0.6 + 0.6 * (i % 2) : 1)) * th, f: (r + 0.003 + puff * (o === "puffer" ? 0.6 + 0.6 * (i % 2) : 1)) * th })), S.limb, w, (v, r, t) => { const k = slCol(v, r, t); return r === 6 || r === 8 ? [k as string, 0.88] : k; }, { capTop: true });
      if (["hoodie", "varsity", "tracksuit", "jacket"].includes(o)) g.loft([{ y: 0.94, x: at(0.94), z: 0.01, rx: 0.041 * th, f: 0.044 * th }, { y: 0.905, x: at(0.905), z: 0.012, rx: 0.036 * th, f: 0.039 * th }], S.limb, w, o === "tracksuit" ? accent : shade(p.top, -0.05));
      if (o === "hivis" || p.outfit === "uniform") g.loft([{ y: 1.27, x: at(1.27), rx: (0.056 + puff) * th, f: (0.059 + puff) * th }, { y: 1.235, x: at(1.235), rx: (0.055 + puff) * th, f: (0.058 + puff) * th }], S.limb, w, o === "hivis" ? "#dfe7e8" : shade(p.top, 0.1));
      if (o === "suit") g.loft([{ y: 0.918, x: at(0.915), z: 0.012, rx: 0.033 * th, f: 0.036 * th }, { y: 0.897, x: at(0.9), z: 0.012, rx: 0.031 * th, f: 0.034 * th }], S.limb, w, under);
      if (o === "tracksuit") g.grid(6, 2, (r, c) => { const y = lerp(1.4, 0.96, r / 5); return [at(y) + s * 0.068 * th, y, (c - 0.5) * 0.022]; }, w, () => accent, false, s > 0);
    } else if (sleeve === "wide") {
      const k = o === "abaya" || o === "gown" ? 1.15 : 1, lr: [number, number, number][] = [[1.444, 0.02, 0], [1.432, 0.039, 0], [1.403, 0.055, 0], [1.36, 0.063, 0.01], [1.3, 0.066, 0.02], [1.2, 0.066, 0.03], [1.12, 0.069, 0.04], [1.04, 0.075, 0.055], [0.97, 0.082 * k, 0.07], [0.945, 0.083 * k, 0.07], [0.947, 0.07 * k, 0.05]];
      g.loft(lr.map(([y, r, fold], i) => ({ y, x: at(y), z: cz(y) - (i > 6 ? 0.006 : 0), rx: r * th * 0.86, f: r * th * 1.05, fold })), detail ? 13 : 9, w, (_v, r) => r === 9 ? p.trim ?? p.top : r === 10 ? [p.top, 0.6] : p.top, { folds: 6, capTop: true });
    }
  }

  // ── Legs and feet ──
  const hem = o === "skirt" ? 0.2 : o === "dress" ? 0.36 : robed ? (o === "armour" ? 0.44 : o === "cape" ? 0.1 : 0.075) : o === "tunic" ? 0.62 : 0;
  const trousers = !longCloth;
  for (const s of [1, -1] as const) {
    const w = legW(s), lx = (y: number) => s * lerp(0.094, 0.086, clamp(y / 0.9)) * lerp(1, wide, 0.6), lz = (y: number) => 0.006 * bump(y - 0.55, 0.2) - 0.012 * ss(0.3, 0.05, y), th = lerp(1, wide, 0.7) * (fem ? 0.97 : 1);
    const bare: [number, number, number][] = [[0.84, 0.078, 0.082], [0.72, 0.072, 0.076], [0.6, 0.06, 0.063], [0.5, 0.05, 0.053], [0.44, 0.047, 0.049], [0.35, 0.049, 0.052], [0.24, 0.041, 0.043], [0.14, 0.032, 0.034], [0.085, 0.033, 0.037]];
    if (p.shorts || (longCloth && hem > 0.05)) g.loft(bare.filter(([y]) => longCloth ? y < hem + 0.16 : y < 0.66).map(([y, rx, f]) => ({ y, x: lx(y), z: lz(y), rx: rx * th, f: f * th, b: f * th * (y < 0.4 && y > 0.18 ? 1.16 : 1) })), S.limb, w, (v) => (p.shorts && ["jersey"].includes(o) && v[1] < 0.36) ? p.top : p.skin);
    if (trousers) {
      const wideLeg = ["tracksuit", "jumpsuit", "hoodie", "hivis", "scrubs", "spacesuit"].includes(o) ? 0.008 : 0, low = p.shorts ? 0.52 : 0.06;
      const tr: [number, number, number][] = [[0.95, 0.07, 0.09], [0.88, 0.083, 0.1], [0.8, 0.084, 0.092], [0.7, 0.078, 0.082], [0.6, 0.07, 0.073], [0.52, 0.066, 0.07], [0.47, 0.061, 0.063], [0.38, 0.06, 0.062], [0.25, 0.056, 0.059], [0.13, 0.054, 0.058], [0.075, 0.054, 0.06], [0.062, 0.046, 0.05]];
      const col = o === "jumpsuit" || o === "spacesuit" ? p.top : p.legs;
      g.loft(tr.filter(([y]) => y >= low).map(([y, rx, f], i, all) => ({ y, x: lx(y) * (y > 0.85 ? 0.86 : 1), z: lz(y), rx: (rx + wideLeg + (p.shorts && y < 0.7 ? 0.014 : 0) - (p.shorts && i === all.length - 1 ? 0.002 : 0)) * th, f: (f + wideLeg + (p.shorts && y < 0.7 ? 0.014 : 0)) * th, b: (f + wideLeg + (y > 0.75 ? 0.014 : 0)) * th })), S.limb + 2, w, (v, r) => [col, r >= 9 && !p.shorts ? 0.86 : v[1] < 0.5 && v[1] > 0.44 ? 0.9 : 1]);
      if (o === "tracksuit") g.grid(7, 2, (r, c) => { const y = lerp(0.88, 0.1, r / 6); return [lx(y) + s * 0.094 * th * lerp(0.72, 1, y), y, (c - 0.5) * 0.02 + lz(y)]; }, w, () => accent, false, s > 0);
      if (o === "hivis") g.loft([{ y: 0.31, x: lx(0.3), rx: 0.07 * th, f: 0.073 * th }, { y: 0.27, x: lx(0.27), z: -0.001, rx: 0.069 * th, f: 0.072 * th }], S.limb + 2, w, "#dfe7e8");
    }
    // Foot: sandal or shoe.
    const fw: W = [[s > 0 ? B.left_foot : B.right_foot, 1]], fx = s * 0.1;
    const foot = (grow: number, top: number, col: string, base = 0.014) => { const F: [number, number, number, number][] = [[-0.075, 0.026, 0.05, 0], [-0.06, 0.034, 0.072, 0], [-0.02, 0.036, 0.085, 0.001], [0.03, 0.038, 0.066, 0.003], [0.08, 0.045, 0.046, 0.005], [0.12, 0.043, 0.036, 0.006], [0.148, 0.03, 0.028, 0.004], [0.158, 0.012, 0.02, 0.002]]; g.grid(F.length, 9, (r, c) => { const [z, wd, h, out] = F[r], a = lerp(-0.2, Math.PI + 0.2, c / 8); return [fx + s * out + Math.cos(a) * (wd + grow), base + Math.max(0, Math.sin(a)) ** 0.8 * (h * top + grow), z + (r === 0 ? -grow : r === 7 ? grow : 0)]; }, () => fw, () => col, false); g.ball([fx, base + 0.022, -0.068], [0.028 + grow, 0.03 * top + grow, 0.018 + grow], fw, col, 8, 4); };
    const sole = (col: string, h: number, grow: number) => { const O: [number, number, number][] = [[-0.09, 0.02, 0], [-0.075, 0.034, 0], [0, 0.036, 0.002], [0.08, 0.049, 0.005], [0.13, 0.043, 0.006], [0.158, 0.026, 0.004], [0.168, 0.008, 0.002]]; g.grid(O.length, 6, (r, c) => { const [z, wd, out] = O[r], k = [[-1, 0], [-1, 1], [0, 1], [1, 1], [1, 0], [0, 0]][c]; return [fx + s * out + k[0] * (wd + grow), 0.001 + k[1] * h, z + (r === 0 ? -grow : r === 6 ? grow : 0)]; }, () => fw, () => col, true, true); };
    if (p.sandals) { foot(0, 1, p.skin); sole(shade(p.shoe, -0.06), 0.014, 0.005); for (const [z, h, wd] of [[0.075, 0.052, 0.05], [0.02, 0.078, 0.043]] as const) g.grid(9, 2, (r, c) => { const a = (r / 8) * Math.PI; return [fx + s * 0.004 + Math.cos(a) * wd, 0.012 + Math.sin(a) ** 0.8 * h, z + (c - 0.5) * 0.024 - Math.sin(a) * 0.006]; }, () => fw, () => p.shoe, false, true); g.loft([{ y: 0.108, x: lx(0.1), z: -0.012, rx: 0.037, f: 0.04 }, { y: 0.09, x: lx(0.1), z: -0.011, rx: 0.039, f: 0.044 }], 9, w, p.shoe); }
    else { foot(0.007, 1.04, p.shoe, 0.02); const pale = new THREE.Color(p.shoe).getHSL({ h: 0, s: 0, l: 0 }).l > 0.35; sole(pale ? "#f3efe6" : ["suit", "uniform"].includes(o) ? "#15141a" : "#4a4650", 0.024, 0.011); if (detail && !["suit", "uniform", "gown", "robe", "abaya"].includes(o)) for (let i = 0; i < 3; i++) g.box([fx + s * 0.003, 0.097 - i * 0.014, 0.018 + i * 0.022], [0.019, 0.0028, 0.0045], fw, pale ? "#ffffff" : "#d8d5cb"); }
  }

  // ── Top half ──
  const topCol: ColorFn = (_v, r, t) => {
    if (o === "stripes") return Math.floor(r / 2) % 2 ? p.top : under;
    if (o === "check") return [Math.floor(r / 2) % 2 ? p.top : accent, 0.9 + 0.1 * (Math.floor((t / (Math.PI * 2)) * seg) % 2)];
    if (o === "overalls" || o === "apron") return under;
    return p.top;
  };
  const top0 = ["robe", "cape", "armour"].includes(o) ? 1.468 : o === "vest" ? 1.45 : 1.482, bottom = trousers ? (["tshirt", "polo", "hoodie", "stripes", "jersey", "puffer", "varsity", "jacket", "tracksuit", "check", "shirt"].includes(o) ? 0.885 : 0.9) : 0.9;
  const ys = o === "stripes" || o === "check" ? Array.from({ length: 28 }, (_, i) => lerp(top0, bottom, Math.ceil(i / 2) / 14) - (i % 2 ? 0 : i ? 0.0008 : 0)) : [top0, 1.462, 1.436, 1.395, 1.33, 1.26, 1.19, 1.12, 1.05, 0.98, 0.93, bottom].filter((y, i, a) => i === 0 || y < a[i - 1]);
  if (!robed) g.loft(ys.map((y, i) => { const [rx, f, b] = bodyRow(y), e = y > 1.475 ? 0.004 : ease * ss(1.48, 1.42, y) + 0.002 + (o === "puffer" ? 0.011 * (i % 2) : 0) + (y < 0.93 && ["hoodie", "varsity", "jacket", "tracksuit"].includes(o) ? -0.006 : 0); return { y, rx: rx + e, f: f + e, b: b + e, n: 2.3, fold: detail && y < 1.12 && y > 0.95 && !["puffer", "spacesuit"].includes(o) ? 0.012 : 0 }; }), seg, trousers ? (v) => spineW(v[1]) : clothW, topCol, { folds: 5, capBottom: trousers });
  if (trousers) { const [rx, f, b] = bodyRow(0.93); g.loft([{ y: 0.985, rx: rx - 0.004, f: f - 0.002, b: b - 0.004 }, { y: 0.93, rx: rx + 0.004, f: f + 0.004, b }, { y: 0.87, rx: rx + 0.002, f: f, b: b + 0.004 }, { y: 0.82, rx: rx * 0.72, f: 0.07, b: 0.082 }, { y: 0.795, rx: rx * 0.3, f: 0.04, b: 0.05 }], seg, (v) => v[1] > 0.86 ? [[B.pelvis, 1]] : [[B.pelvis, 0.6], [v[0] > 0 ? B.left_leg_upper : B.right_leg_upper, 0.4]], o === "jumpsuit" || o === "spacesuit" ? p.top : p.legs, { capBottom: true }); }
  const collar = (col: string, h = 0.03, open = 0.32, flare = 0.014) => g.loft([{ y: 1.488 + h * 0.4, rx: 0.056, f: 0.05, b: 0.061, z: -0.004 }, { y: 1.488 + h * 0.5, rx: 0.062, f: 0.056, b: 0.066, z: -0.004 }, { y: 1.468, rx: 0.074 + flare, f: 0.062 + flare, b: 0.075 + flare * 0.6, z: 0 }, { y: 1.458, rx: 0.07 + flare, f: 0.058 + flare, b: 0.072, z: 0 }], seg, () => [[B.chest, 1]], col, { from: open, to: Math.PI * 2 - open });
  const vneck = (depth: number, half: number, col: string, out = 0.003) => panel([[1.468, -half, half], [1.44, -half * 0.86, half * 0.86], [1.44 - depth * 0.5, -half * 0.45, half * 0.45], [1.44 - depth, -0.002, 0.002]], col, out, 4);
  const lapel = (col: string, depth: number, w0: number) => { for (const s of [1, -1]) panel([[1.466, s * 0.052, s * 0.075], [1.42, s * 0.043, s * (0.052 + w0)], [1.385, s * 0.034, s * (0.03 + w0)], [1.44 - depth, s * 0.001, s * 0.012]].map((r) => s > 0 ? r : [r[0], r[2], r[1]]) as [number, number, number][], col, 0.009, 2); };
  const buttons = (n: number, y0: number, y1: number, col: string, x = 0) => { for (let i = 0; i < n; i++) { const y = lerp(y0, y1, n > 1 ? i / (n - 1) : 0); g.ball([x, y, bodyAt(x, y, 0.005)], [0.006, 0.006, 0.0035], spineW(y), col, 6, 3); } };
  const pocket = (x: number, y: number, w2: number, h: number, col: string) => panel([[y, x - w2, x + w2], [y - h, x - w2, x + w2]], col, 0.005, 2);
  const skirtLoft = (col: string, flare: number, fold: number, from = 1.0, low = hem, trim?: string, colFn?: ColorFn) => { const [rx, f, b] = bodyRow(from), n = detail ? 9 : 7; const list: Ring[] = Array.from({ length: n }, (_, i) => { const t = i / (n - 1), y = lerp(from, low, t), e = ease + 0.004, k = flare * t ** 0.85; return { y, rx: rx + e + k * 0.8, f: f + e + k * 0.9, b: b + e + k, fold: fold * ss(0.02, 0.6, t), n: 2.1 }; }); const L = list[n - 1]; if (trim) { list.splice(n - 1, 0, { ...L, y: low + 0.034 }, { ...L, y: low + 0.033 }); } const last = list.length; list.push({ ...L, y: low + 0.004, rx: L.rx - 0.012, f: L.f - 0.012, b: (L.b ?? L.f) - 0.012 }); g.loft(list, detail ? 26 : 18, clothW, colFn ?? ((_v, r) => r === last ? [col, 0.5] : trim && r >= last - 2 ? trim : col), { folds: detail ? 8 : 6 }); };
  const upper = (col: string, extra = 0) => g.loft([top0, 1.45, 1.425, 1.38, 1.32, 1.24, 1.16, 1.08, 0.995].map((y) => { const [rx, f, b] = bodyRow(y), e = y > 1.462 ? 0.006 : ease * ss(1.475, 1.41, y) + 0.004 + extra; return { y, rx: rx + e, f: f + e, b: b + e, fold: detail ? 0.022 * ss(1.4, 1.1, y) : 0 }; }), seg + 4, (v) => spineW(v[1]), col, { folds: 7 });
  const sash = (col: string, y = 1.055, h = 0.055) => { band(y + h / 2, y - h / 2, col, 0.012); if (detail) { g.ball([0.05, y, bodyAt(0.05, y, 0.016)], [0.022, 0.024, 0.014], spineW(y), shade(col, 0.04), 7, 4); for (const [dx, len] of [[0, 0.2], [0.026, 0.16]]) g.grid(4, 3, (r, c) => { const yy = y - 0.01 - (r / 3) * len; return [0.04 + dx + (c - 1) * 0.011, yy, bodyAt(0.05, Math.max(yy, 0.93), 0.024 + (0.98 - Math.min(0.98, yy)) * 0.14)]; }, (v) => clothW(v), (_v, r) => [col, 1 - r * 0.05], false, true); } };

  switch (o) {
    case "tshirt": case "stripes": case "jersey": g.loft([{ y: 1.492, rx: 0.062, f: 0.054, b: 0.066 }, { y: 1.476, rx: 0.076, f: 0.06, b: 0.074 }], seg, () => [[B.chest, 1]], o === "jersey" ? under : shade(o === "stripes" ? under : p.top, -0.05)); if (o === "jersey") { panel([[1.33, -0.028, 0.028], [1.21, -0.028, 0.028]], under, 0.004, 2); for (const s of [1, -1]) panel([[1.4, s * 0.12 - 0.012, s * 0.12 + 0.012], [0.93, s * 0.12 - 0.012, s * 0.12 + 0.012]], under, 0.004, 1); } break;
    case "vest": for (const s of [1, -1]) panel([[1.44, s * 0.13 - 0.008, s * 0.13 + 0.008], [0.93, s * 0.125 - 0.008, s * 0.125 + 0.008]], accent, 0.004, 1); if (p.accent) panel([[1.33, -0.035, 0.035], [1.23, -0.035, 0.035]], accent, 0.004, 2); break;
    case "polo": case "shirt": case "check": collar(o === "polo" ? shade(p.top, -0.04) : p.top, 0.03, 0.3); vneck(0.05, 0.03, p.skin); panel([[1.42, -0.011, 0.011], [o === "polo" ? 1.32 : 0.93, -0.011, 0.011]], shade(p.top, -0.05), 0.004, 2); buttons(o === "polo" ? 2 : 6, 1.38, o === "polo" ? 1.34 : 0.95, "#f3efe6"); if (o !== "polo") pocket(0.075, 1.35, 0.03, 0.055, shade(p.top, -0.05)); break;
    case "hoodie": {
      g.loft([{ y: 1.53, rx: 0.075, f: 0.05, b: 0.1, z: -0.012 }, { y: 1.512, rx: 0.1, f: 0.076, b: 0.128, z: -0.012 }, { y: 1.47, rx: 0.12, f: 0.094, b: 0.135, z: -0.006 }, { y: 1.42, rx: 0.115, f: 0.098, b: 0.128 }], seg, () => [[B.chest, 1]], (_v, r) => r === 0 ? [p.top, 0.68] : [p.top, 0.96], { folds: 5 });
      for (const s of [1, -1]) g.rod([s * 0.026, 1.455, bodyAt(0.026, 1.43, 0.012)], [s * 0.03, 1.35, bodyAt(0.03, 1.35, 0.007)], 0.0028, 0.0036, [[B.chest, 1]], "#f3efe6", 4);
      panel([[1.1, -0.062, 0.062], [1.05, -0.09, 0.09], [0.955, -0.092, 0.092]], shade(p.top, -0.045), 0.009, 4); band(0.93, 0.885, shade(p.top, -0.05), 0.0); break;
    }
    case "jacket": case "varsity": case "raincoat": case "puffer": case "coat": case "labcoat": {
      const inner = o === "varsity" ? "#efe9dc" : under, open = o === "raincoat" || o === "puffer" ? 0.012 : 0.034;
      if (open > 0.02) panel([[1.468, -0.045, 0.045], [1.4, -open * 1.5, open * 1.5], [1.2, -open, open], [bottom + 0.012, -open, open]], inner, 0.004, 3); else panel([[1.45, -0.008, 0.008], [0.9, -0.008, 0.008]], shade(p.top, -0.14), 0.006, 1);
      if (["coat", "labcoat"].includes(o)) lapel(shade(p.top, o === "labcoat" ? -0.03 : 0.05), 0.2, 0.05); else collar(o === "varsity" ? inner : shade(p.top, -0.03), 0.045, 0.35, 0.02);
      for (const s of [1, -1]) panel([[bottom + 0.16, s * 0.1 - 0.03, s * 0.1 + 0.03], [bottom + 0.075, s * 0.1 - 0.034, s * 0.1 + 0.034]], shade(p.top, -0.05), 0.006, 2);
      if (o === "varsity") { band(0.93, 0.885, inner, 0); panel([[1.36, 0.05, 0.1], [1.3, 0.05, 0.1]], inner, 0.005, 2); }
      if (o === "raincoat") g.loft([{ y: 1.525, rx: 0.07, f: 0.05, b: 0.1, z: -0.012 }, { y: 1.51, rx: 0.1, f: 0.074, b: 0.13, z: -0.012 }, { y: 1.45, rx: 0.118, f: 0.09, b: 0.134 }], seg, () => [[B.chest, 1]], (_v, r) => [p.top, r ? 0.95 : 0.65]);
      if (o === "coat" || o === "labcoat" || o === "raincoat") { const low = o === "raincoat" ? 0.7 : 0.5, [rx, f, b] = bodyRow(0.93); g.loft(Array.from({ length: 6 }, (_, i) => { const t = i / 5; return { y: lerp(0.93, low, t), rx: rx + ease + 0.01 + t * 0.045, f: f + ease + 0.01 + t * 0.04, b: b + ease + 0.008 + t * 0.045, fold: 0.03 * t }; }), 18, clothW, p.top, { from: 0.16, to: Math.PI * 2 - 0.16, folds: 7 }); if (o === "coat") band(1.06, 1.025, shade(p.top, -0.14), 0.005); }
      if (o === "labcoat" && p.accent) panel([[1.4, -0.012, 0.012], [1.18, -0.014, 0.014], [1.15, -0.002, 0.002]], p.accent, 0.008, 2);
      break;
    }
    case "suit": vneck(0.22, 0.052, under, 0.004); collar(under, 0.034, 0.3, 0.004); if (p.accent) { panel([[1.462, -0.011, 0.011], [1.435, -0.008, 0.008], [1.3, -0.016, 0.016], [1.24, -0.012, 0.012]], p.accent, 0.011, 2); } lapel(shade(p.top, 0.045), 0.23, 0.05); buttons(2, 1.18, 1.1, shade(p.top, -0.12)); panel([[1.36, 0.066, 0.104], [1.348, 0.066, 0.104]], under, 0.008, 1); break;
    case "uniform": collar(p.accent === "#ffffff" ? "#ffffff" : p.top, 0.032, 0.3); panel([[1.47, -0.01, 0.01], [1.44, -0.008, 0.008], [1.24, -0.014, 0.014]], p.accent && p.accent !== "#ffffff" ? p.accent : "#14161c", 0.009, 2); band(1.0, 0.955, "#14161c", 0.008); g.box([0, 0.978, bodyAt(0, 0.978, 0.014)], [0.018, 0.015, 0.003], spineW(0.978), "#cfd4dc"); for (const s of [1, -1]) { g.box([s * 0.14, 1.462, -0.004], [0.036, 0.005, 0.022], [[B.chest, 1]], shade(p.top, -0.08)); g.box([s * 0.125, 0.96, bodyAt(0.125, 0.96, 0.014)], [0.02, 0.03, 0.014], spineW(0.95), "#1b1d24"); pocket(s * 0.075, 1.35, 0.032, 0.055, shade(p.top, -0.05)); } g.ball([0.075, 1.375, bodyAt(0.075, 1.375, 0.006)], [0.013, 0.016, 0.004], [[B.chest, 1]], "#e2c04a", 6, 3); break;
    case "scrubs": vneck(0.09, 0.05, p.skin); pocket(0.075, 1.34, 0.033, 0.06, shade(p.top, -0.05)); pocket(0.08, 1.02, 0.036, 0.075, shade(p.top, -0.05)); pocket(-0.08, 1.02, 0.036, 0.075, shade(p.top, -0.05)); if (p.accent) { panel([[1.405, 0.05, 0.098], [1.36, 0.05, 0.098]], "#ffffff", 0.007, 1); } break;
    case "hivis": band(1.25, 1.21, "#dfe7e8", 0.004); band(1.1, 1.06, "#dfe7e8", 0.004); for (const s of [1, -1]) panel([[1.45, s * 0.1 - 0.018, s * 0.1 + 0.018], [1.25, s * 0.1 - 0.018, s * 0.1 + 0.018]], "#dfe7e8", 0.006, 1); panel([[1.45, -0.005, 0.005], [0.92, -0.005, 0.005]], shade(p.top, -0.2), 0.005, 1); collar(shade(p.top, -0.05), 0.03, 0.3); break;
    case "chef": collar(p.top, 0.035, 0.22); buttons(4, 1.36, 1.06, "#2c2c2c", 0.036); buttons(4, 1.36, 1.06, "#2c2c2c", -0.036); band(0.97, 0.94, "#e8e4da", 0.006); break;
    case "apron": collar(under, 0.03, 0.3); panel([[1.36, -0.07, 0.07], [1.2, -0.085, 0.085], [1.06, -0.12, 0.12], [0.92, -0.125, 0.125]], p.top, 0.008, 4); g.grid(5, 6, (r, c) => { const y = lerp(0.94, 0.58, r / 4), x = lerp(-0.125, 0.125, c / 5); return [x, y, bodyAt(x, 0.94, 0.012) + (0.94 - y) * 0.09]; }, clothW, (_v, _r, c) => [p.top, 0.92 + 0.08 * (c % 2)], false, true); for (const s of [1, -1]) panel([[1.468, s * 0.066 - 0.007, s * 0.066 + 0.007], [1.35, s * 0.06 - 0.007, s * 0.06 + 0.007]], p.top, 0.008, 1); band(1.075, 1.055, shade(p.top, -0.05), 0.009); break;
    case "overalls": { const bib = p.legs; panel([[1.34, -0.07, 0.07], [1.2, -0.078, 0.078], [1.06, -0.13, 0.13], [0.93, -0.14, 0.14]], bib, 0.007, 4); for (const s of [1, -1]) { panel([[1.462, s * 0.082 - 0.013, s * 0.082 + 0.013], [1.32, s * 0.058 - 0.013, s * 0.058 + 0.013]], bib, 0.009, 1); g.ball([s * 0.058, 1.325, bodyAt(0.058, 1.325, 0.012)], [0.008, 0.008, 0.004], [[B.chest, 1]], "#d8b45a", 6, 3); } band(1.05, 0.9, bib, 0.004); pocket(0, 1.27, 0.036, 0.06, shade(bib, -0.05)); break; }
    case "tracksuit": collar(accent, 0.05, 0.2, 0.006); panel([[1.46, -0.005, 0.005], [0.9, -0.005, 0.005]], accent, 0.005, 1); break;
    case "jumpsuit": collar(p.top, 0.03, 0.3); panel([[1.46, -0.006, 0.006], [0.93, -0.006, 0.006]], shade(p.top, -0.12), 0.005, 1); band(1.04, 1.01, shade(p.top, -0.07), 0.004); panel([[1.38, 0.045, 0.11], [1.345, 0.045, 0.11]], "#f2efe6", 0.006, 1); break;
    case "spacesuit": g.loft([{ y: 1.52, rx: 0.1, f: 0.1, b: 0.105 }, { y: 1.5, rx: 0.115, f: 0.115, b: 0.12 }, { y: 1.47, rx: 0.115, f: 0.112, b: 0.12 }], seg, () => [[B.chest, 1]], "#aab4c2"); panel([[1.32, -0.07, 0.07], [1.2, -0.07, 0.07]], "#c9d2dd", 0.014, 2); buttons(3, 1.29, 1.23, accent, -0.035); g.box([0, 1.25, -0.18], [0.12, 0.17, 0.055], [[B.chest, 1]], "#dfe4ea"); band(1.03, 1.0, "#aab4c2", 0.006); break;
    case "tunic": vneck(0.09, 0.034, p.skin); skirtLoft(p.top, 0.045, 0.045, 1.0, hem, p.trim); panel([[1.44, -0.05, -0.036], [1.34, -0.012, 0]], accent, 0.006, 1); panel([[1.44, 0.036, 0.05], [1.34, 0, 0.012]], accent, 0.006, 1); band(1.06, 1.03, shade(p.top, -0.12), 0.006); break;
    case "skirt": vneck(0.05, 0.05, p.skin); skirtLoft(p.legs, 0.13, 0.06); band(1.03, 0.99, shade(p.legs, -0.05), 0.006); break;
    case "dress": upper(p.top); vneck(0.055, 0.056, p.skin, 0.008); skirtLoft(p.top, 0.15, 0.065, 1.0, hem, p.trim); band(1.065, 1.03, accent, 0.015); break;
    case "gown": upper(p.top); vneck(0.13, 0.05, under, 0.008); skirtLoft(p.top, 0.13, 0.055, 1.0, hem, p.trim); if (p.accent) for (const s of [1, -1]) panel([[1.468, s * 0.066 - 0.022, s * 0.066 + 0.022], [1.3, s * 0.056 - 0.022, s * 0.056 + 0.022], [1.0, s * 0.052 - 0.022, s * 0.052 + 0.022]], p.accent, 0.012, 2); break;
    case "abaya": upper(p.top); skirtLoft(p.top, 0.11, 0.05, 1.0, hem, p.trim ?? shade(p.top, 0.1)); break;
    default: { // robe, cape, armour: the clothes of the Bible stories.
      upper(p.top); vneck(0.12, 0.048, p.under ?? shade(p.top, 0.16), 0.007);
      for (const s of [1, -1]) panel(([[1.47, s * 0.05, s * 0.066], [1.41, s * 0.036, s * 0.054], [1.315, s * 0.0, s * 0.018]] as [number, number, number][]).map((r) => s > 0 ? r : [r[0], r[2], r[1]]) as [number, number, number][], p.trim ?? shade(p.top, -0.12), 0.01, 2);
      skirtLoft(p.top, o === "armour" ? 0.07 : 0.1, 0.075, 1.0, hem, p.trim);
      if (o === "armour") {
        const plate = p.accent ?? "#9a8b6a";
        g.loft([1.452, 1.42, 1.34, 1.24, 1.14, 1.06].map((y, i) => { const [rx, f, b] = bodyRow(y), e = 0.024 + (i === 2 ? 0.006 : 0); return { y, rx: rx + e - (i ? 0 : 0.02), f: f + e, b: b + e, col: i % 2 ? shade(plate, -0.05) : plate }; }), seg, (v) => spineW(v[1]), plate);
        for (let i = 0; i < 9; i++) { const x = lerp(-0.13, 0.13, i / 8); g.grid(3, 2, (r, c) => { const y = 1.01 - r * 0.11; return [x + (c - 0.5) * 0.026, y, bodyAt(x, 0.97, 0.034 + r * 0.02)]; }, clothW, () => i % 2 ? "#6d4a2c" : "#7d5734", false, true); }
        for (const s of [1, -1]) g.ball([s * 0.192, 1.425, 0], [0.074, 0.05, 0.078], armW(s as 1 | -1)([0, 1.4, 0]), plate, 10, 4, 0, Math.PI / 2);
      }
      sash(p.sash ?? "#7a4a2a");
      if (p.mantle) {
        // A long mantle over the left shoulder and down the back, gathered at the chest.
        const m = p.mantle, edge = p.trim ?? shade(m, 0.16), n = detail ? 12 : 9, cols = detail ? 24 : 16;
        const mw = (v: V): W => v[1] > 0.98 ? (v[0] > 0.13 && v[1] < 1.44 && v[1] > 1.1 ? [[B.chest, 0.7], [B.left_arm_upper, 0.3]] : spineW(v[1])) : clothW(v);
        g.grid(n, cols + 1, (r, c) => {
          const y = r === 0 ? 1.492 : r === 1 ? 1.47 : r === 2 ? 1.43 : lerp(1.43, 0.3, ((r - 2) / (n - 3)) ** 0.96), u = c === 0 ? 0 : c === cols ? 1 : lerp(0.012, 0.988, (c - 1) / (cols - 2));
          // Open across the person's right side at the front.
          const from = lerp(0.02, 0.62, ss(1.45, 0.95, y)), to = lerp(Math.PI * 2 - 0.35, Math.PI * 1.32, ss(1.46, 1.2, y));
          const t = lerp(from, to, u), [rx, f, b] = bodyRow(Math.max(y, 0.93)), low = clamp((0.97 - y) / 0.7), e = (r === 0 ? 0.012 : 0.036) + low * 0.112, wave = (0.004 + low * 0.016) * Math.sin(u * Math.PI * 13 + y * 2);
          const s2 = Math.sin(t), k = Math.cos(t), arm = y < 1.44 && y > 0.9 && s2 > 0.2 ? 0.055 * ss(1.44, 1.36, y) * ss(0.2, 0.9, s2) : 0;
          return [s2 * (rx + e + wave + arm), y, k * ((k > 0 ? f : b) + e + wave)];
        }, mw, (_v, r, c) => c <= 0 || c >= cols || r === n - 1 ? edge : [m, 0.78 + 0.22 * Math.abs(Math.sin((c / cols) * Math.PI * 6.5 + r * 0.1))], false);
        // The gathered roll: from the left shoulder, across the chest, under the right arm.
        const roll = (k: number): V => { const t = lerp(1.05, -2.0, k), y = lerp(1.462, 1.1, ss(0, 1, k * 0.9 + 0.05)), [rx, f, b] = bodyRow(y), q = Math.cos(t); return [Math.sin(t) * (rx + 0.03), y, q * ((q > 0 ? f : b) + 0.03)]; };
        const rr = detail ? 15 : 10;
        g.grid(rr, 8, (r, c) => { const h = r / (rr - 1), a = roll(h), t = (c / 8) * Math.PI * 2, k = 0.034 + 0.016 * Math.sin(h * Math.PI) + 0.004 * Math.sin(t * 3 + r * 0.8), n = Math.hypot(a[0], a[2]) || 1; return [a[0] + (a[0] / n) * Math.cos(t) * k * 0.55, a[1] + Math.sin(t) * k * 1.15, a[2] + (a[2] / n) * Math.cos(t) * k * 0.55]; }, (v) => spineW(v[1]), (_v, _r, c) => [m, 0.78 + 0.22 * ((c % 3) / 2)]);
      }
    }
  }
  if (p.cross) { panel([[1.33, -0.009, 0.009], [1.2, -0.009, 0.009]], accent, 0.007, 1); panel([[1.3, -0.034, 0.034], [1.281, -0.034, 0.034]], accent, 0.008, 2); }
  if (p.scarf) { const c = p.accent && !["suit", "uniform"].includes(o) ? p.accent : "#e0ab3c"; for (const [y, r] of [[1.515, 0.076], [1.488, 0.088]]) g.grid(6, 16, (i, j) => { const t = (j / 16) * Math.PI * 2, a = (i / 5) * Math.PI * 2; return [Math.sin(t) * (r + Math.cos(a) * 0.016), y + Math.sin(a) * 0.017 + Math.cos(t) * -0.006, -0.002 + Math.cos(t) * (r * 0.94 + Math.cos(a) * 0.016)]; }, () => [[B.chest, 0.7], [B.neck, 0.3]], (_v, _i, j) => [c, 0.84 + 0.16 * (j % 2)]); g.grid(5, 3, (r, k) => { const y = 1.48 - r * 0.048; return [0.045 + (k - 1) * 0.021, y, bodyAt(0.045, Math.min(y, 1.43), 0.022)]; }, (v) => spineW(v[1]), (_v, r) => r === 4 ? shade(c, -0.12) : c, false, true); }
  if (p.backpack) { const c = "#4d5a7a"; g.loft([{ y: 1.42, rx: 0.07, f: 0.03, b: 0.045 }, { y: 1.4, rx: 0.1, f: 0.04, b: 0.07 }, { y: 1.28, rx: 0.115, f: 0.04, b: 0.085 }, { y: 1.1, rx: 0.115, f: 0.04, b: 0.09 }, { y: 1.05, rx: 0.1, f: 0.035, b: 0.07 }].map((r) => ({ ...r, z: -0.135 - ease, n: 3 })), 14, () => [[B.chest, 1]], (_v, r) => r === 1 ? shade(c, 0.06) : c, { capTop: true, capBottom: true }); g.box([0, 1.16, -0.228 - ease], [0.075, 0.05, 0.014], [[B.chest, 1]], shade(c, -0.05)); for (const s of [1, -1]) panel([[1.466, s * 0.1 - 0.014, s * 0.1 + 0.014], [1.32, s * 0.112 - 0.014, s * 0.112 + 0.014], [1.14, s * 0.128 - 0.012, s * 0.128 + 0.012]], shade(c, -0.05), 0.012, 1); }

  // ── Something in the right hand ──
  const hand: W = [[B.right_hand, 1]], hx = -0.215 * lerp(1, wide, 0.8);
  if (p.prop === "staff" || p.prop === "spear") { const wood = p.prop === "staff" ? "#6d4a2c" : "#5a4632"; g.rod([hx + 0.012, 0.03, 0.052], [hx + 0.012, 1.68, 0.052], 0.014, 0.012, hand, wood, 6); if (p.prop === "staff") g.grid(9, 5, (r, c) => { const t = lerp(-0.2, Math.PI * 1.15, r / 8), a = (c / 5) * Math.PI * 2, k = 0.05 + Math.cos(a) * 0.012; return [hx + 0.012, 1.68 + Math.sin(t) * k, 0.102 - Math.cos(t) * k + 0]; }, () => hand, () => wood); else g.rod([hx + 0.012, 1.68, 0.052], [hx + 0.012, 1.86, 0.052], 0.026, 0.001, hand, "#c3c0b6", 4); }
  else if (p.prop === "scroll") g.rod([hx, 0.79, -0.1], [hx, 0.79, 0.16], 0.024, 0.024, hand, "#efe2bf", 9);
  else if (p.prop === "jar") g.loft([{ y: 0.79, rx: 0.028, f: 0.028 }, { y: 0.76, rx: 0.024, f: 0.024 }, { y: 0.72, rx: 0.06, f: 0.06 }, { y: 0.65, rx: 0.074, f: 0.074 }, { y: 0.56, rx: 0.04, f: 0.04 }].map((r) => ({ ...r, x: hx, z: 0.03 })), 10, () => hand, (_v, r) => r === 2 ? "#8d4f2c" : "#b06a3e", { capTop: true, capBottom: true });
  else if (p.prop === "sheaf") { for (let i = 0; i < 9; i++) { const a = i * 2.4, k = 0.012 + (i % 3) * 0.012; g.rod([hx + Math.cos(a) * k, 0.62, 0.03 + Math.sin(a) * k], [hx + Math.cos(a) * k * 2.6, 1.02, 0.05 + Math.sin(a) * k * 2.6], 0.005, 0.005, hand, "#d8b45a", 4); g.ball([hx + Math.cos(a) * k * 2.7, 1.05, 0.05 + Math.sin(a) * k * 2.7], [0.012, 0.035, 0.012], hand, "#e8c76c", 5, 4); } }
  else if (p.prop === "sling") { g.rod([hx, 0.8, 0.03], [hx - 0.012, 0.52, 0.03], 0.004, 0.004, hand, "#7a5232", 4); g.ball([hx - 0.012, 0.5, 0.03], [0.022, 0.026, 0.022], hand, "#8a8378", 7, 5); }
  else if (p.prop === "basket") { g.loft([{ y: 0.72, rx: 0.115, f: 0.115 }, { y: 0.71, rx: 0.12, f: 0.12 }, { y: 0.6, rx: 0.085, f: 0.085 }].map((r) => ({ ...r, x: hx, z: 0.03 })), 12, () => hand, (_v, r, t) => [r === 1 ? "#c0935a" : "#a97c46", 0.85 + 0.15 * Math.abs(Math.sin(t * 6))], { capBottom: true, capTop: true }); g.grid(9, 4, (r, c) => { const t = lerp(-1.6, 1.6, r / 8), a = (c / 4) * Math.PI * 2; return [hx + Math.cos(a) * 0.006, 0.7 + Math.cos(t) * (0.12 + Math.sin(a) * 0.006), 0.03 + Math.sin(t) * (0.112 + Math.sin(a) * 0.006)]; }, () => hand, () => "#8d6537"); }
  return g.geometry();
}

/** Closed eyelids and an open mouth: little meshes on the head, shown for a blink or a word. */
export function sculptExpressions(p: PersonSpec) {
  const lids = new Clay(), mouth = new Clay(), local: V = [0, 0, 0];
  for (const s of [1, -1]) { const z = faceZ(EYE_X, EYE_Y) - 0.0035; lids.ball([s * EYE_X, HEAD0 + EYE_Y - 0.0004, z + 0.0012], [0.0218, 0.0156, 0.0132], headW, (v) => v[1] < HEAD0 + EYE_Y - 0.007 ? "#1c1412" : [p.skin, 0.92], 10, 7); }
  mouth.ball([0, HEAD0 + 0.0515, faceZ(0, 0.0515) + 0.0015], [0.0145, 0.0065, 0.0045], headW, "#3a1214", 9, 5);
  const bake = (c: Clay) => { const g = c.geometry(); g.deleteAttribute("skinIndex"); g.deleteAttribute("skinWeight"); const j = JOINT.head; g.translate(j[0] + local[0], -j[1], j[2]); return g; };
  return { lids: bake(lids), mouth: bake(mouth) };
}

/** One bare or sleeved hand for the first-person view: knuckles forward (-Z), thumb inwards. */
export function sculptHand(skin: string, sleeve: string, side: 1 | -1) {
  const c = new Clay(), w: W = [[0, 1]];
  const put = (v: V): V => v;
  c.ball(put([0, 0, 0]), [0.026, 0.019, 0.034], w, skin, 10, 6);
  for (let i = 0; i < 4; i++) { const x = side * (0.0185 - i * 0.0122), len = [0.036, 0.042, 0.039, 0.03][i]; c.rod([x, 0.004, 0.022], [x, 0.001, 0.028 + len * 0.55], 0.0072, 0.0066, w, skin, 6); c.rod([x, 0.002, 0.027 + len * 0.55], [x, -0.014, 0.03 + len * 0.72], 0.0066, 0.005, w, skin, 6); }
  c.rod([side * 0.02, -0.002, 0.0], [side * 0.034, -0.008, 0.026], 0.0092, 0.0078, w, skin, 6); c.rod([side * 0.034, -0.008, 0.025], [side * 0.03, -0.013, 0.046], 0.0078, 0.0055, w, skin, 6);
  c.rod([0, -0.002, -0.026], [0, -0.012, -0.075], 0.0205, 0.024, w, skin, 9);
  c.rod([0, -0.01, -0.062], [0, -0.05, -0.2], 0.031, 0.044, w, sleeve, 10);
  const g = c.geometry(); g.deleteAttribute("skinIndex"); g.deleteAttribute("skinWeight"); return g;
}

/** Fresh bones in the authored rest pose, turned to face the rig's -Z. */
export function buildSkeleton() {
  const bones = BONES.map((n) => { const b = new THREE.Bone(); b.name = n; return b; });
  BONES.forEach((n, i) => { const up = PARENT[n], a = JOINT[n], p = up ? JOINT[up] : [0, 0, 0]; bones[i].position.set(-(a[0] - p[0]), a[1] - p[1], -(a[2] - p[2])); if (up) bones[B[up]].add(bones[i]); });
  return bones;
}
