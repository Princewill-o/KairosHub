/**
 * The Kairos person: a chunky low-poly toy with a big, painted face.
 *
 * Tapered head, dot eyes, wedge nose, short body, mitten hands. Four head shapes, three
 * builds and two frames, then hair, hats and clothes with their own silhouettes. Everything
 * here is original geometry. Each person is one skinned mesh (one draw call) bound to the
 * joint names the walk / run / idle clips drive. Faces and clothes are painted by kairos-paint.ts.
 *
 * Authoring space: metres, about 1.8 tall, sole at y=0, facing +Z, the person's
 * right hand at -X. Vertices are turned to the rig's -Z facing as they land.
 */
import * as THREE from "three";

export const BODY_HEIGHT = 1.8;
export const BONES = ["root", "pelvis", "left_leg_upper", "left_leg_lower", "left_foot", "right_leg_upper", "right_leg_lower", "right_foot", "waist", "chest", "left_arm_upper", "left_arm_lower", "left_hand", "right_arm_upper", "right_arm_lower", "right_hand", "neck", "head"] as const;
export type BoneName = (typeof BONES)[number];
const B = Object.fromEntries(BONES.map((b, i) => [b, i])) as Record<BoneName, number>;
const ARM_X = 0.218, LEG_X = 0.112;
/** Joint positions in authoring space. */
export const JOINT: Record<BoneName, [number, number, number]> = {
  root: [0, 0, 0], pelvis: [0, 0.42, 0], waist: [0, 0.52, 0], chest: [0, 0.66, 0], neck: [0, 0.88, 0], head: [0, 0.93, 0],
  left_leg_upper: [LEG_X, 0.4, 0], left_leg_lower: [LEG_X, 0.22, 0], left_foot: [LEG_X, 0.07, -0.01],
  right_leg_upper: [-LEG_X, 0.4, 0], right_leg_lower: [-LEG_X, 0.22, 0], right_foot: [-LEG_X, 0.07, -0.01],
  left_arm_upper: [ARM_X, 0.84, 0], left_arm_lower: [ARM_X, 0.63, 0], left_hand: [ARM_X, 0.46, 0],
  right_arm_upper: [-ARM_X, 0.84, 0], right_arm_lower: [-ARM_X, 0.63, 0], right_hand: [-ARM_X, 0.46, 0],
};
const PARENT: Record<BoneName, BoneName | null> = {
  root: null, pelvis: "root", waist: "pelvis", chest: "waist", neck: "chest", head: "neck",
  left_leg_upper: "pelvis", left_leg_lower: "left_leg_upper", left_foot: "left_leg_lower",
  right_leg_upper: "pelvis", right_leg_lower: "right_leg_upper", right_foot: "right_leg_lower",
  left_arm_upper: "chest", left_arm_lower: "left_arm_upper", left_hand: "left_arm_lower",
  right_arm_upper: "chest", right_arm_lower: "right_arm_upper", right_hand: "right_arm_lower",
};

export type Outfit = "tshirt" | "stripes" | "polo" | "jersey" | "vest" | "shirt" | "check" | "hoodie" | "jacket" | "varsity" | "puffer" | "raincoat" | "coat" | "suit" | "uniform" | "scrubs" | "hivis" | "labcoat" | "chef" | "apron" | "overalls" | "tracksuit" | "jumpsuit" | "dress" | "skirt" | "abaya" | "gown" | "robe" | "tunic" | "armour" | "spacesuit" | "cape";
export type Hat = "none" | "plumed" | "feathers" | "halo" | "straw" | "cap" | "beanie" | "hijab" | "hardhat" | "scrubcap" | "police" | "chef" | "fire" | "crown" | "helmet" | "roman" | "mortar" | "fedora" | "headset" | "mask" | "band" | "veil" | "veil-crown" | "wrap" | "turban" | "tall-hat" | "bubble";
export interface PersonSpec {
  /** Head shape chosen in the character studio; otherwise worked out from who they are. */
  head?: HeadShape; jaw?: boolean; pants?: "cargo" | "chinos";
  skin: string; hair: string; hairColor: string; eyes?: string; beard?: "none" | "short" | "full"; freckles?: boolean;
  outfit: Outfit; top: string; under?: string; accent?: string; legs: string; shoe: string; shorts?: boolean;
  hat?: Hat; hatColor?: string; glasses?: boolean; shades?: boolean; scarf?: boolean; backpack?: boolean; cross?: boolean;
  frame?: "masc" | "fem"; build?: "slim" | "standard" | "broad" | "giant"; sandals?: boolean;
  sash?: string; trim?: string; mantle?: string; prop?: "staff" | "spear" | "scroll" | "jar" | "sheaf" | "sling" | "basket" | "tower-shield" | "sword" | "net";
}

type W = [number, number][];
type V = [number, number, number];
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ss = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const shade = (hex: string, by: number) => { const c = new THREE.Color(hex); const h = { h: 0, s: 0, l: 0 }; c.getHSL(h); return "#" + c.setHSL(h.h, clamp(h.s * (by < 0 ? 1.06 : 0.96)), clamp(h.l + by)).getHexString(); };
const noise = (a: number, b = 0, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };

// ── Where each part of a person lives on their painted texture (fractions of the canvas, y down) ──
export const ATLAS = { head: [0, 0, 1, 0.5], torso: [0, 0.5, 0.6, 1], arm: [0.6, 0.5, 0.8, 1], leg: [0.8, 0.5, 1, 0.8], hair: [0.81, 0.82, 0.89, 0.99], plain: [0.92, 0.84, 0.98, 0.98] } as const;
type Region = keyof typeof ATLAS;
const onAtlas = (r: Region, u: number, v: number): [number, number] => { const [x0, y0, x1, y1] = ATLAS[r]; return [lerp(x0, x1, clamp(u)), 1 - lerp(y0, y1, clamp(v))]; };

/**
 * The cross-section every part shares: a box with cut corners and a slightly bowed front.
 * [x, z, u]. On the front, u runs straight with x, so painters can place things by eye.
 */
export const FRONT = 0.26;
const SEC: [number, number, number][] = [[0, -1, 0], [-0.6, -0.97, 0.07], [-0.92, -0.74, 0.12], [-1, -0.05, 0.19], [-0.96, 0.62, 0.25], [-0.8, 0.88, 0], [-0.42, 0.975, 0], [0, 1, 0], [0.42, 0.975, 0], [0.8, 0.88, 0], [0.96, 0.62, 0.75], [1, -0.05, 0.81], [0.92, -0.74, 0.88], [0.6, -0.97, 0.93], [0, -1, 1]];
for (let i = 5; i < 10; i++) SEC[i][2] = 0.5 + SEC[i][0] * FRONT;
const COLS = SEC.length;
const secZ = (x: number) => { const a = clamp(Math.abs(x)); return a < 0.42 ? lerp(1, 0.975, a / 0.42) : a < 0.8 ? lerp(0.975, 0.88, (a - 0.42) / 0.38) : lerp(0.88, 0.62, (a - 0.8) / 0.16); };

type Row = { y: number; w: number; d: number; x?: number; z?: number; back?: number };
type Paint = string | ((v: V, r: number, c: number) => string);

class Clay {
  pos: number[] = []; col: number[] = []; uv: number[] = []; ji: number[] = []; jw: number[] = []; idx: number[] = [];
  private cache = new Map<string, THREE.Color>();
  vert(v: V, w: W, col: string, uv: [number, number] = onAtlas("plain", 0.5, 0.5)) {
    this.pos.push(-v[0], v[1], -v[2]); this.uv.push(...uv);
    let c = this.cache.get(col); if (!c) this.cache.set(col, (c = new THREE.Color(col)));
    this.col.push(c.r, c.g, c.b);
    const four = [...w].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = four.reduce((s, x) => s + x[1], 0) || 1;
    for (let i = 0; i < 4; i++) { this.ji.push(four[i]?.[0] ?? 0); this.jw.push((four[i]?.[1] ?? 0) / sum); }
    return this.pos.length / 3 - 1;
  }
  tri(a: number, b: number, c: number) { this.idx.push(a, b, c); }
  /** Rows of points, top to bottom and left to right as you face them. */
  grid(rows: number, cols: number, at: (r: number, c: number) => V, w: (v: V) => W, col: Paint, uv?: (r: number, c: number) => [number, number], wrap = false) {
    const s = this.pos.length / 3;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const v = at(r, c); this.vert(v, w(v), typeof col === "function" ? col(v, r, c) : col, uv?.(r, c)); }
    for (let r = 0; r < rows - 1; r++) for (let c = 0; c < (wrap ? cols : cols - 1); c++) { const a = s + r * cols + c, b = s + r * cols + ((c + 1) % cols), d = a + cols, e = b + cols; this.tri(a, d, b); this.tri(b, d, e); }
    return s;
  }
  /** Stack the shared cross-section from top to bottom. The heart of every limb, torso, hat and shoe. */
  loft(rows: Row[], w: (v: V) => W, col: Paint, o: { region?: Region; v0?: number; v1?: number; top?: boolean; bottom?: boolean } = {}) {
    const hi = rows[0].y, lo = rows.at(-1)!.y, reg = o.region ?? "plain", V01 = (y: number) => lerp(o.v0 ?? 0, o.v1 ?? 1, (hi - y) / (hi - lo || 1));
    const s = this.grid(rows.length, COLS, (r, c) => { const R = rows[r], [x, z] = SEC[c]; return [(R.x ?? 0) + x * R.w, R.y, (R.z ?? 0) + (z > 0 ? z * R.d : z * (R.back ?? R.d))]; }, w, col, (r, c) => onAtlas(reg, SEC[c][2], V01(rows[r].y)));
    const lid = (r: number, up: boolean) => { const R = rows[r], v: V = [R.x ?? 0, R.y, R.z ?? 0], m = this.vert(v, w(v), typeof col === "function" ? col(v, r, 7) : col, onAtlas(reg, 0.5, V01(R.y))), a = s + r * COLS; for (let c = 0; c < COLS - 1; c++) up ? this.tri(m, a + c, a + c + 1) : this.tri(m, a + c + 1, a + c); };
    if (o.top !== false) lid(0, true); if (o.bottom !== false) lid(rows.length - 1, false);
  }
  /** A cut-corner block. `taper` narrows (or widens) the top. */
  block(c: V, h: V, w: W | ((v: V) => W), col: Paint, o: { cut?: number; taper?: number; turn?: number; region?: Region } = {}) {
    const at = typeof w === "function" ? w : () => w, k = o.cut ?? 0.25, e = Math.min(h[0], h[1], h[2]) * k, t = o.taper ?? 1, co = Math.cos(o.turn ?? 0), si = Math.sin(o.turn ?? 0);
    const rows = [[1, -e], [1, 0], [-1, 0], [-1, -e]].map(([s, inset], i) => ({ y: s * (h[1] - (i === 1 || i === 2 ? e : 0)), s: (s > 0 ? t : 1), inset }));
    const oct: [number, number][] = [[-1, -1], [-1, 1], [1, 1], [1, -1]], pts = oct.flatMap(([x, z], i) => { const flip = i % 2 === 0; return flip ? [[x, z, 0, 1], [x, z, 1, 0]] : [[x, z, 1, 0], [x, z, 0, 1]]; }) as [number, number, number, number][];
    // Corners in order round the block, each cut into two.
    const ring = ([[-1, -1, 1, 0], [-1, -1, 0, 1], [-1, 1, 0, 1], [-1, 1, 1, 0], [1, 1, 1, 0], [1, 1, 0, 1], [1, -1, 0, 1], [1, -1, 1, 0]] as [number, number, number, number][]); void pts;
    const put = (r: number, i: number): V => { const R = rows[r], [x, z, cx, cz] = ring[i % 8], px = x * (h[0] * R.s + R.inset - cx * e), pz = z * (h[2] * R.s + R.inset - cz * e); return [c[0] + px * co - R.y * si, c[1] + px * si + R.y * co, c[2] + pz]; };
    const s = this.grid(4, 8, put, at, col, undefined, true);
    for (const [r, up] of [[0, true], [3, false]] as const) { const m: V = [c[0] - rows[r].y * si, c[1] + rows[r].y * co, c[2]], q = this.vert(m, at(m), typeof col === "function" ? col(m, r, 0) : col); for (let i = 0; i < 8; i++) { const a = s + r * 8 + i, b = s + r * 8 + ((i + 1) % 8); up ? this.tri(q, a, b) : this.tri(q, b, a); } }
  }
  /** A faceted ball. */
  ball(c: V, r: V, w: W, col: Paint, seg = 8, rows = 5, wob = 0) {
    this.grid(rows + 1, seg, (i, j) => { const p = (i / rows) * Math.PI, t = -(j + (i % 2) * 0.5) / seg * Math.PI * 2, k = 1 + (wob ? (noise(i * 1.7 + c[0] * 9, j * 2.3, c[1] * 5) - 0.5) * wob : 0); return [c[0] + Math.sin(p) * Math.sin(-t) * r[0] * k, c[1] + Math.cos(p) * r[1] * k, c[2] + Math.sin(p) * Math.cos(t) * r[2] * k * -1]; }, () => w, col, undefined, true);
  }
  /** A straight stick between two points. */
  rod(a: V, b: V, ra: number, rb: number, w: W, col: string, seg = 6) {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), u = new THREE.Vector3(0, 0, 1).cross(d); if (u.lengthSq() < 0.01) u.set(1, 0, 0).cross(d); u.normalize();
    const q = d.clone().cross(u), P = [[a, 0], [a, ra], [b, rb], [b, 0]] as [V, number][];
    this.grid(4, seg, (i, j) => { const [p, r] = P[i], t = (j / seg) * Math.PI * 2, c = Math.cos(t) * r, s = Math.sin(t) * r; return [p[0] + u.x * c + q.x * s, p[1] + u.y * c + q.y * s, p[2] + u.z * c + q.z * s]; }, () => w, col, undefined, true);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(this.col, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(this.ji, 4)); g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(this.jw, 4));
    g.setIndex(this.idx); g.computeVertexNormals(); return g;
  }
}

// ── The head ──
export type HeadShape = "square" | "pear" | "tall" | "wide" | "round";
const SHAPES: Record<HeadShape, { w: number; d: number; top: number; rows: number[][] }> = {
  // rows: [height 0 chin..1 crown, width, depth]
  square: { w: 0.338, d: 0.265, top: 1.74, rows: [[0, 0.8, 0.78], [0.05, 0.96, 0.95], [0.14, 1, 1], [0.5, 0.985, 1], [0.74, 0.95, 0.97], [0.86, 0.85, 0.88], [0.95, 0.63, 0.67], [1, 0.3, 0.34]] },
  round: { w: 0.348, d: 0.275, top: 1.73, rows: [[0, 0.68, 0.7], [0.07, 0.9, 0.9], [0.2, 1, 1], [0.5, 1, 1.02], [0.72, 0.92, 0.95], [0.86, 0.77, 0.8], [0.95, 0.55, 0.58], [1, 0.26, 0.3]] },
  pear: { w: 0.385, d: 0.275, top: 1.78, rows: [[0, 0.86, 0.84], [0.05, 0.98, 0.97], [0.15, 1, 1], [0.5, 0.93, 0.98], [0.74, 0.84, 0.92], [0.87, 0.73, 0.8], [0.95, 0.53, 0.6], [1, 0.25, 0.3]] },
  tall: { w: 0.345, d: 0.265, top: 1.83, rows: [[0, 0.82, 0.8], [0.05, 0.97, 0.96], [0.15, 1, 1], [0.5, 0.96, 1], [0.76, 0.88, 0.95], [0.88, 0.76, 0.83], [0.955, 0.55, 0.62], [1, 0.27, 0.32]] },
  wide: { w: 0.405, d: 0.28, top: 1.7, rows: [[0, 0.84, 0.82], [0.06, 0.98, 0.96], [0.17, 1, 1], [0.5, 0.97, 1], [0.72, 0.88, 0.94], [0.86, 0.75, 0.81], [0.95, 0.54, 0.6], [1, 0.26, 0.3]] },
};
const CHIN = 0.89, HZ = 0.015;
/** Which head somebody has: from their frame and build, varied by who they are, and the same every time. */
export function headShape(p: PersonSpec): HeadShape {
  if (p.head && SHAPES[p.head]) return p.head;
  const n = [...(p.skin + p.hairColor + p.hair)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  if (p.frame === "fem") return p.build === "broad" ? "wide" : n % 3 ? "square" : "round";
  return p.build === "giant" ? "square" : p.build === "broad" ? (n % 2 ? "wide" : "pear") : p.build === "slim" ? (n % 2 ? "tall" : "square") : (["pear", "square", "tall", "pear", "round"] as const)[n % 5];
}
/** Face landmarks, as fractions of head height from the chin. Shared with the painter. */
export const FACE = { eye: 0.47, eyeX: 0.33, nose: [0.285, 0.435], brow: 0.61, mouth: 0.19, ear: 0.45, hairline: 0.77 } as const;
function makeHead(p: PersonSpec) {
  const s = SHAPES[headShape(p)], H = s.top - CHIN;
  const row = (t: number) => { const v = clamp(t), R = s.rows; let i = 0; while (i < R.length - 2 && R[i + 1][0] < v) i++; const a = R[i], b = R[i + 1], k = (v - a[0]) / (b[0] - a[0]); return [lerp(a[1], b[1], k) * s.w, lerp(a[2], b[2], k) * s.d]; };
  const Y = (t: number) => CHIN + t * H;
  /** A point on the head: column of the shared section, height 0..1, pushed out. */
  const at = (c: number, t: number, out = 0): V => { const [w, d] = row(t), [x, z] = SEC[c]; return [x * (w + out), Y(t) + (t > 0.9 ? out * ss(0.88, 1, t) : 0), HZ + z * (d + out)]; };
  /** A point on the face by eye: x -1..1 across the front. */
  const face = (x: number, t: number, out = 0): V => { const [w, d] = row(t); return [x * w, Y(t), HZ + secZ(x) * d + out]; };
  return { s, H, row, Y, at, face };
}

// ── Skin weights ──
const headW: W = [[B.head, 1]];
const spineW = (y: number): W => y < 0.54 ? [[B.pelvis, 1 - ss(0.44, 0.56, y)], [B.waist, ss(0.44, 0.56, y)]] : [[B.waist, 1 - ss(0.56, 0.7, y)], [B.chest, ss(0.56, 0.7, y)]];
const armW = (side: 1 | -1) => (v: V): W => {
  const U = side > 0 ? B.left_arm_upper : B.right_arm_upper, L = side > 0 ? B.left_arm_lower : B.right_arm_lower, H = side > 0 ? B.left_hand : B.right_hand, y = v[1];
  if (y > 0.72) return [[U, 1]]; if (y > 0.52) { const t = ss(0.68, 0.58, y); return [[U, 1 - t], [L, t]]; } const t = ss(0.49, 0.45, y); return [[L, 1 - t], [H, t]];
};
const legW = (side: 1 | -1) => (v: V): W => {
  const U = side > 0 ? B.left_leg_upper : B.right_leg_upper, L = side > 0 ? B.left_leg_lower : B.right_leg_lower, F = side > 0 ? B.left_foot : B.right_foot, y = v[1];
  if (y > 0.13) { const t = ss(0.26, 0.18, y); return [[U, 1 - t], [L, t]]; } const t = ss(0.11, 0.07, y); return [[L, 1 - t], [F, t]];
};
/** Cloth hanging from the waist follows both legs, softly split down the middle. */
const clothW = (v: V): W => {
  const y = v[1]; if (y > 0.46) return spineW(y);
  const hang = ss(0.46, 0.24, y) * 0.62, l = ss(-0.14, 0.14, v[0]);
  return ([[B.pelvis, 1 - hang], [B.left_leg_upper, hang * l], [B.right_leg_upper, hang * (1 - l)]] as W).filter((x) => x[1] > 0.001);
};
/** Veils and long hair: the head, then the chest. */
const drapeW = (v: V): W => { const t = ss(0.8, 0.96, v[1]); return t > 0.999 ? headW : t < 0.001 ? [[B.chest, 1]] : [[B.head, t], [B.chest, 1 - t]]; };

// ── What each outfit does to the silhouette: hem height, how far it flares, how puffy, sleeve length and cuff ──
interface Cut { hem: number; flare: number; ease: number; sleeve: number; cuff: number }
export function cutOf(p: PersonSpec): Cut {
  const c: Partial<Record<Outfit, Partial<Cut>>> = {
    tshirt: { sleeve: 0.45 }, stripes: { sleeve: 0.45 }, polo: { sleeve: 0.45 }, jersey: { sleeve: 0.5 }, vest: { sleeve: 0 }, scrubs: { sleeve: 0.5, hem: 0.31 }, chef: { hem: 0.32 }, apron: { hem: 0.36 },
    hoodie: { ease: 0.028, cuff: 0.012, hem: 0.34 }, jacket: { ease: 0.024, cuff: 0.012, hem: 0.35 }, varsity: { ease: 0.024, cuff: 0.008, hem: 0.35 }, puffer: { ease: 0.05, cuff: 0.022, hem: 0.34 }, tracksuit: { ease: 0.016 }, hivis: { ease: 0.02, hem: 0.34 },
    raincoat: { ease: 0.03, hem: 0.24, flare: 0.05, cuff: 0.018 }, coat: { ease: 0.024, hem: 0.17, flare: 0.045, cuff: 0.012 }, labcoat: { ease: 0.018, hem: 0.18, flare: 0.04, cuff: 0.008 }, suit: { ease: 0.012, hem: 0.34 }, uniform: { ease: 0.01 },
    tunic: { hem: 0.24, flare: 0.05, cuff: 0.018, sleeve: 0.7 }, robe: { hem: 0.065, flare: 0.075, ease: 0.014, cuff: 0.035 }, gown: { hem: 0.045, flare: 0.11, ease: 0.02, cuff: 0.045 }, abaya: { hem: 0.045, flare: 0.09, ease: 0.02, cuff: 0.035 },
    dress: { hem: 0.23, flare: 0.13, sleeve: 0.32 }, skirt: { hem: 0.24, flare: 0.12, sleeve: 0.45 }, armour: { hem: 0.25, flare: 0.05, sleeve: 0.35, ease: 0.02 }, spacesuit: { ease: 0.045, cuff: 0.02, hem: 0.34 }, jumpsuit: { ease: 0.016 },
  };
  return { hem: 0.37, flare: 0, ease: 0, sleeve: 1, cuff: 0, ...(c[p.outfit] ?? {}) };
}
/** Trousers are hidden under these, so the leg is skin, tights or sandals. */
export const isLong = (o: Outfit) => cutOf({ outfit: o } as PersonSpec).hem < 0.12;

export function sculptPerson(p: PersonSpec, detail: 0 | 1 = 1) {
  const g = new Clay(), hd = makeHead(p), { at, face, Y } = hd, cut = cutOf(p), fem = p.frame === "fem";
  const giant = p.build === "giant", wide = giant ? 1.46 : p.build === "broad" ? 1.17 : p.build === "slim" ? 0.9 : 1, WHITE = "#ffffff", o = p.outfit;
  const skinDark = shade(p.skin, -0.06), HC = p.hairColor, hat = p.hat ?? "none", HT = p.hatColor ?? p.top;
  const two = (hi: string, lo: string, a: number, b: number) => (v: V) => "#" + new THREE.Color(lo).lerp(new THREE.Color(hi), ss(a, b, v[1])).getHexString();

  // ── Torso: narrow at the shoulders, wider at the hem ──
  const sh = (fem ? 0.172 : 0.214) * wide + cut.ease, hipW = (fem ? 0.21 : 0.252) * wide + cut.ease, dep = (fem ? 0.136 : 0.154) * lerp(1, wide, 0.6) + cut.ease;
  const waistIn = fem ? (["dress", "skirt", "gown", "vest", "suit"].includes(o) ? 0.82 : 0.93) : 1, top = 0.93;
  const wAt = (y: number) => { const t = ss(top, 0.4, y), low = ss(0.52, cut.hem, y); return (lerp(sh, hipW, t) * lerp(1, waistIn, Math.exp(-(((y - 0.6) / 0.09) ** 2)))) + cut.flare * low; };
  const dAt = (y: number) => dep * lerp(0.92, 1.06, ss(top, 0.42, y)) + cut.flare * 0.72 * ss(0.52, cut.hem, y);
  const ys = [0.955, 0.93, 0.84, 0.72, 0.6, 0.5, 0.43]; for (const y of [0.34, 0.25, 0.16, 0.08]) if (cut.hem < y - 0.03) ys.push(y); ys.push(Math.min(cut.hem + 0.012, 0.42), cut.hem);
  const rowsT: Row[] = [...new Set(ys)].sort((a, b) => b - a).map((y, i, all) => { const lip = i === all.length - 1 ? 0.94 : 1, neck = y > 0.94 ? 0.72 : 1, puff = o === "puffer" ? 0.012 * (i % 2) : 0; return { y, w: (wAt(y) + puff) * lip * neck, d: (dAt(y) + puff) * lip * neck }; });
  g.loft(rowsT, clothW, WHITE, { region: "torso" });
  if (cut.hem > 0.3) g.loft([{ y: 0.44, w: hipW - cut.ease - 0.004, d: dep - cut.ease }, { y: 0.36, w: hipW - cut.ease - 0.002, d: dep - cut.ease }, { y: 0.325, w: hipW * 0.86 - cut.ease, d: (dep - cut.ease) * 0.86 }], (v) => [[B.pelvis, 1]], shade(p.legs, -0.02), { top: false });
  const bodyFront = (x: number, y: number, out = 0): V => { const w = wAt(y); return [x, y, secZ(x / w) * dAt(y) + out]; };
  const belt = (y: number, h: number, col: string, out = 0.012, buckle?: string) => { const w = wAt(y) + out, d = dAt(y) + out; g.loft([{ y: y + h, w: w - 0.006, d: d - 0.006 }, { y: y + h * 0.7, w, d }, { y: y - h * 0.7, w, d }, { y: y - h, w: w - 0.006, d: d - 0.006 }], (v) => clothW(v), col); if (buckle) g.block([0, y, d + 0.004], [h * 1.35, h * 1.15, 0.014], spineW(y), buckle); };

  // ── Arms: they widen towards the cuff and end in mittens ──
  const bare = 1 - cut.sleeve, arms = (fem ? 0.047 : 0.055) * lerp(1, wide, 0.7);
  for (const s of [1, -1] as const) {
    const w = armW(s), ax = s * JOINT.left_arm_upper[0] * (wide > 1 ? 1.08 : 1) * (fem ? 0.84 : 1), sleeveEnd = lerp(0.86, 0.475, cut.sleeve), puff = cut.ease * 0.7;
    const R = (y: number) => { const t = (0.87 - y) / 0.4, on = y >= sleeveEnd - 0.001 ? puff + cut.cuff * ss(0.62, 0.48, y) + (cut.sleeve > 0 && cut.sleeve < 0.8 ? 0.012 * ss(sleeveEnd + 0.12, sleeveEnd, y) : 0) : 0; return arms * lerp(0.92, 1.46, t) + on; };
    const av: number[] = [0.88, 0.85, 0.76, 0.68, 0.6, 0.53, 0.475]; if (cut.sleeve > 0 && cut.sleeve < 1) av.push(sleeveEnd, sleeveEnd - 0.002); av.sort((a, b) => b - a);
    g.loft(av.map((y, i) => ({ y, x: ax, w: R(y) * (i === 0 ? 0.6 : 1), d: R(y) * 0.92 * (i === 0 ? 0.6 : 1) })), w, WHITE, { region: "arm", v0: 0, v1: 0.8 });
    const glove = o === "spacesuit" ? p.accent ?? "#c0392b" : o === "raincoat" || o === "puffer" && noise(HC.charCodeAt(3), 2) > 0.5 ? shade(p.top, -0.12) : p.skin, hw = arms * 1.28 + 0.006, hand = w([ax, 0.4, 0]);
    g.loft([{ y: 0.482, x: ax, w: hw * 0.86, d: hw * 0.72 }, { y: 0.455, x: ax, w: hw, d: hw * 0.82 }, { y: 0.4, x: ax, w: hw * 1.02, d: hw * 0.8 }, { y: 0.372, x: ax, w: hw * 0.72, d: hw * 0.56 }], () => hand, two(glove, shade(glove, -0.05), 0.37, 0.46));
    g.block([ax - s * hw * 0.62, 0.436, hw * 0.78], [0.021, 0.034, 0.023], hand, glove, { turn: s * 0.35 });
  }

  // ── Legs and shoes ──
  const long = cut.hem < 0.12, lw = (fem ? 0.076 : 0.09) * lerp(1, wide, 0.8), boot = !p.sandals && ["hivis", "raincoat", "camo", "armour", "overalls", "check", "spacesuit"].includes(o);
  for (const s of [1, -1] as const) {
    const w = legW(s), lx = s * LEG_X * lerp(1, wide, 0.7);
    g.loft([{ y: 0.42, x: lx, w: lw * 1.03, d: lw * 1.06 }, { y: 0.3, x: lx, w: lw, d: lw * 1.04 }, { y: 0.2, x: lx, w: lw * 0.96, d: lw }, { y: 0.105, x: lx, w: lw * (p.shorts || long ? 0.86 : 1.02), d: lw * (p.shorts || long ? 0.88 : 1.04) }, { y: 0.07, x: lx, w: lw * 0.86, d: lw * 0.88 }], w, WHITE, { region: "leg" });
    if (p.shorts && !long) { const y1 = 0.255; g.loft([{ y: 0.42, x: lx, w: lw * 1.14, d: lw * 1.18 }, { y: y1 + 0.012, x: lx, w: lw * 1.24, d: lw * 1.26 }, { y: y1, x: lx, w: lw * 1.16, d: lw * 1.18 }], w, two(p.legs, shade(p.legs, -0.07), y1, 0.4)); }
    const foot: W = [[s > 0 ? B.left_foot : B.right_foot, 1]], sole = p.sandals ? "#6a4629" : shade(p.shoe, new THREE.Color(p.shoe).getHSL({ h: 0, s: 0, l: 0 }).l > 0.6 ? -0.22 : 0.26), sc = p.sandals ? p.skin : p.shoe, fw = lw * 1.08;
    g.loft([{ y: 0.022, x: lx, w: fw * 1.07, d: fw * 1.62, back: fw * 1.1, z: 0.006 }, { y: 0, x: lx, w: fw * 1.02, d: fw * 1.56, back: fw * 1.05, z: 0.006 }], () => foot, sole);
    g.loft([{ y: boot ? 0.2 : 0.112, x: lx, w: fw * (boot ? 1.08 : 0.86), d: fw * (boot ? 1.1 : 0.9) }, { y: boot ? 0.13 : 0.088, x: lx, w: fw * 0.99, d: fw * 1.12, back: fw }, { y: 0.06, x: lx, w: fw, d: fw * 1.44, back: fw * 1.02 }, { y: 0.02, x: lx, w: fw * 1.02, d: fw * 1.56, back: fw * 1.05, z: 0.004 }], boot ? w : () => foot, two(shade(sc, 0.04), shade(sc, -0.04), 0.02, 0.12), { bottom: false });
    if (p.sandals) for (const [y, z, h] of [[0.052, fw * 0.95, 0.012], [0.082, fw * 0.32, 0.012]]) g.block([lx, y, z], [fw * 1.05, h, 0.017], foot, "#6a4629");
  }

  // ── Head, ears and nose ──
  const HR = [1, 0.95, 0.87, 0.75, 0.62, 0.48, 0.32, 0.15, 0.05, 0];
  g.loft(HR.map((t) => { const [w, d] = hd.row(t); return { y: Y(t), w, d, z: HZ }; }), () => headW, WHITE, { region: "head" });
  const wrapped = ["hijab", "veil", "veil-crown", "wrap", "mask", "bubble"].includes(hat), earHidden = wrapped || ["long", "bob"].includes(p.hair) && hat !== "turban";
  if (!earHidden) for (const s of [1, -1]) { const [w] = hd.row(FACE.ear); g.block([s * (w + 0.018), Y(FACE.ear), HZ - 0.02], [0.031, 0.066, 0.048], headW, two(p.skin, skinDark, Y(0.36), Y(0.5)), { cut: 0.55, turn: -s * 0.09 }); g.block([s * (w + 0.026), Y(FACE.ear) + 0.002, HZ + 0.02], [0.013, 0.036, 0.012], headW, shade(p.skin, -0.11), { cut: 0.3 }); }
  { // A tall wedge: one bright ridge, two soft sides.
    const [lo, hi] = FACE.nose, nw = fem ? 0.095 : 0.125, tip = face(0, lo, fem ? 0.04 : 0.056), dusk = new THREE.Color(p.skin).getHSL({ h: 0, s: 0, l: 0 }).l, nc = "#" + new THREE.Color(p.skin).lerp(new THREE.Color(dusk > 0.5 ? "#dd5f46" : "#a3402a"), dusk > 0.5 ? 0.27 : 0.2).getHexString(), base = [face(0, hi, 0.004), face(-nw, lo, -0.002), face(nw, lo, -0.002)], id = (v: V, c: string) => g.vert(v, headW, c);
    for (const [a, b, c, k] of [[base[0], base[1], tip, 0.035], [base[0], tip, base[2], -0.015], [base[1], base[2], tip, -0.1]] as [V, V, V, number][]) { const q = shade(nc, k); g.tri(id(a, q), id(b, q), id(c, q)); }
  }
  // Eyes: upright pills that read from across the street, with a spark of light.
  const eyes = p.eyes ?? "round", ew = { round: 0.024, wide: 0.029, almond: 0.021, relaxed: 0.025, smile: 0.024 }[eyes] ?? 0.024, eh = { round: 0.047, wide: 0.052, almond: 0.047, relaxed: 0.034, smile: 0.018 }[eyes] ?? 0.047;
  const [hw0] = hd.row(FACE.eye), exN = Math.min(0.42, (FACE.eyeX * 0.33) / hw0);
  if (!p.shades) for (const s of [1, -1]) {
    const c = face(s * exN, FACE.eye); g.block([c[0], c[1], c[2] + 0.002], [ew, eh, 0.011], headW, "#1b1322", { cut: 0.75 });
    if (detail) g.block([c[0] + 0.008, c[1] + eh * 0.42, c[2] + 0.0145], [0.0062, 0.0085, 0.003], headW, "#ffffff", { cut: 0.4 });
  }

  // ── Hair ──
  const hairUV = (r: number, c: number, n: number): [number, number] => onAtlas("hair", (c * 0.37) % 1, clamp(r / n));
  const lum = new THREE.Color(HC).getHSL({ h: 0, s: 0, l: 0 }).l, hairTone: Paint = (v) => "#" + new THREE.Color(shade(HC, -0.04)).lerp(new THREE.Color(shade(HC, lum < 0.2 ? 0.022 : 0.06)), ss(Y(0.2), Y(1.02), v[1])).getHexString();
  /** Something worn over the skull. `edge` gives its lower rim (0 chin..1 crown) for each column; the rim has thickness. */
  const cap = (out: (c: number, t: number) => number, edge: (c: number) => number, col: Paint = hairTone, uv = true, w: W = headW) => {
    const n = detail ? 8 : 6; g.grid(n + 1, COLS, (r, c) => { const e = edge(c); if (r === n) return at(c, e + 0.004, -0.004); const k = r / (n - 1), t = lerp(1, e, k ** 1.45); return at(c, t, out(c, t)); }, () => w, col, uv ? (r, c) => hairUV(r, c, n) : undefined);
    const o1 = out(7, 1), m: V = [0, Y(1) + o1 * 1.12, HZ], s0 = g.pos.length / 3 - (n + 1) * COLS, q = g.vert(m, w, typeof col === "function" ? col(m, 0, 0) : col, uv ? hairUV(0, 0, n) : undefined); for (let c = 0; c < COLS - 1; c++) g.tri(q, s0 + c, s0 + c + 1);
  };
  // Columns: 7 is the nose, 4/10 the front corners, 3/11 the ears, 0/14 the back.
  const rim = (front: number, corner: number, side: number, back: number) => (c: number) => [back, back, back, side, corner, front, front, front, front, front, corner, side, back, back, back][c];
  const tuft = (x: number, t: number, len: number, wd: number, lean: number, out = 0.03, up = 0.02) => { // a pointed lock lying on the forehead
    const a = face(x - wd, t, out), b = face(x + wd, t, out), c = face(x + lean, t - len, out * 0.45), top: V = [(a[0] + b[0]) / 2, a[1] + up, a[2] - 0.05], q = [a, b, c, top].map((v, i) => g.vert(v, headW, shade(HC, i === 2 ? -0.03 : 0.04), onAtlas("hair", 0.3 + i * 0.1, i === 2 ? 0.9 : 0.2))); g.tri(q[3], q[0], q[1]); g.tri(q[0], q[2], q[1]); g.tri(q[3], q[2], q[0]); g.tri(q[3], q[1], q[2]);
  };
  const covered = ["hijab", "wrap", "veil", "veil-crown", "turban", "scrubcap", "chef", "mask", "bubble", "helmet", "fire", "roman", "plumed", "feathers", "beanie", "hardhat"].includes(hat), capped = covered || ["cap", "police", "fedora", "straw", "mortar", "tall-hat"].includes(hat);
  const noHair = ["hijab", "mask", "bubble"].includes(hat), style = noHair || p.hair === "bald" || ["wrap", "veil", "veil-crown", "scrubcap"].includes(hat) ? "none" : covered ? "crop" : p.hair, thin = capped ? 0.55 : 1, F = FACE.hairline;
  /** Hair that falls behind and beside the face, in one chunky slab with a cut hem. */
  const fall = (low: number, out: number, front: number) => {
    const cols = [...Array(front + 1).keys()].concat([...Array(front + 1).keys()].map((i) => COLS - 1 - front + i)), half = front + 1, n = 6;
    for (const side of [0, 1]) { const cs = cols.slice(side * half, side * half + half); for (const layer of [0, 1]) g.grid(n + 1, half, (r, i) => { const c = layer ? cs[half - 1 - i] : cs[i], y = lerp(Y(0.72), low + (noise(c, 3) > 0.5 ? 0.025 : 0), r / n), t = clamp((y - CHIN) / hd.H), v = at(c, Math.max(t, 0.1), out * (layer ? 0.35 : 1) * lerp(0.8, 1.1, r / n)), under = ss(CHIN + 0.05, CHIN - 0.12, y); v[1] = y; v[0] *= lerp(1, 0.86, under); v[2] = lerp(v[2], Math.min(v[2], -dAt(0.8) - 0.03), under * 0.8); return v; }, drapeW, hairTone, (r, c) => hairUV(r, c + layer * 3, n)); }
  };
  const bun = (c: V, r: number, k = 0.12) => g.ball(c, [r, r * 0.95, r], headW, hairTone, detail ? 9 : 7, detail ? 6 : 5, k);
  if (style === "crop") { cap((_c, t) => (0.018 + 0.012 * ss(0.8, 1, t)) * thin, rim(F + 0.01, 0.66, 0.5, 0.2)); if (!capped && !fem) for (const s of [1, -1]) { const v = at(s > 0 ? 10 : 4, 0.56, 0.006); g.block([v[0], v[1] - 0.02, v[2] - 0.05], [0.014, 0.07, 0.035], headW, shade(HC, -0.03)); } }
  else if (style === "swoop") { cap((c, t) => capped ? 0.012 : 0.026 + 0.055 * ss(0.62, 0.9, t) * (c > 4 && c < 11 ? 1.25 : 0.8), rim(F, 0.64, 0.48, 0.16)); if (!capped) { tuft(-0.52, F + 0.05, 0.2, 0.34, -0.22, 0.05); tuft(0.02, F + 0.06, 0.15, 0.4, -0.2, 0.062); tuft(0.56, F + 0.05, 0.11, 0.34, 0.12, 0.05); } }
  else if (style === "curly") { cap(() => 0.022 * thin, rim(F, 0.62, 0.46, 0.16)); const count = capped ? 9 : detail ? 38 : 24; for (let i = 0; i < count; i++) { const k = (i * 0.618) % 1, c = Math.floor(((i * 5 + 1) % (COLS - 1))), front = c > 4 && c < 10, t = capped ? lerp(0.5, 0.2, k) : lerp(0.99, front ? F + 0.05 : 0.34, k ** 0.8); if (capped && front) continue; const v = at(c, t, 0.022); g.ball(v, [0.072 + 0.014 * noise(i, 4), 0.066, 0.072], headW, i % 3 ? hairTone : shade(HC, 0.03), 7, 4, 0.12); } }
  else if (style === "afro") { cap((c, t) => capped ? 0.03 : (0.115 + 0.055 * Math.sin(clamp((t - 0.2) / 0.8) * Math.PI * 0.8)) * (0.94 + 0.12 * noise(c % 14, Math.round(t * 9))), rim(F + 0.01, 0.62, 0.42, 0.16)); if (!capped) for (let i = 0; i < 9; i++) { const v = at([3, 11, 4, 10, 5, 9, 7, 6, 8][i], [0.56, 0.56, 0.78, 0.78, 0.92, 0.92, 0.9, 0.98, 0.98][i], 0.09); g.ball(v, [0.105, 0.1, 0.1], headW, hairTone, 7, 5, 0.1); } }
  else if (style === "braids") {
    cap((c) => (0.018 + 0.009 * (c % 2)) * thin, rim(F + 0.02, 0.68, 0.46, 0.2));
    for (const [c, low] of [[4, 0.6], [10, 0.6], [2, 0.56], [12, 0.56], [1, 0.52], [13, 0.52]] as const) { const a = at(c, 0.44, 0.03), n = detail ? 8 : 6; for (let i = 0; i < n; i++) { const y = lerp(a[1], low, i / (n - 1)), v: V = [a[0] * lerp(1, 0.93, i / n), y, a[2] - 0.02 * (i / n) - (c > 3 && c < 11 ? 0.02 : 0)], w = drapeW(v), r = 0.034 - i * 0.002; g.ball(v, [r, 0.052, r], w, i === n - 1 ? (p.accent && p.accent !== "#ffffff" ? p.accent : "#ffc845") : hairTone, 6, 4); } }
  }
  else if (style === "bob") { cap((_c, t) => capped ? 0.014 : 0.034 + 0.02 * ss(0.7, 0.95, t), rim(F - 0.03, 0.62, 0.5, 0.3)); fall(CHIN + 0.035, 0.05, 4); if (!capped) { tuft(-0.4, F + 0.02, 0.09, 0.46, -0.1, 0.045); tuft(0.42, F + 0.02, 0.07, 0.46, 0.1, 0.045); } }
  else if (style === "long") { cap((_c, t) => capped ? 0.014 : 0.03 + 0.024 * ss(0.7, 0.95, t), rim(F, 0.6, 0.5, 0.3)); fall(fem ? 0.56 : 0.7, 0.046, 4); if (!capped) { tuft(-0.36, F + 0.05, 0.13, 0.5, -0.34, 0.046); tuft(0.5, F + 0.05, 0.17, 0.36, 0.3, 0.046); } }
  else if (style === "puffs") { cap(() => 0.017 * thin, rim(F + 0.02, 0.66, 0.46, 0.18)); if (!covered) for (const s of [1, -1]) { const v = at(s > 0 ? 11 : 3, 0.95, 0.08); bun([v[0] * 1.12, v[1] + 0.03, v[2]], 0.135); g.ball([v[0] * 0.88, v[1] - 0.03, v[2]], [0.06, 0.035, 0.06], headW, p.accent && p.accent !== "#ffffff" ? p.accent : "#ffc845", 7, 4); } }

  else if (style === "locs") { cap((c) => (0.022 + 0.008 * (c % 2)) * thin, rim(F + 0.01, 0.64, 0.46, 0.2)); const cs = [1, 2, 3, 4, 10, 11, 12, 13, 0]; for (let j = 0; j < cs.length * 2; j++) { const c = cs[j % cs.length], up = j >= cs.length; if (up && capped) continue; const a = at(c, up ? 0.8 : 0.5, 0.03), low = (fem ? 0.6 : 0.74) + 0.05 * noise(j, 2), n = detail ? 6 : 4, dx = up ? 0.03 : 0; for (let i = 0; i < n; i++) { const k = i / (n - 1), y = lerp(a[1], low, k), v: V = [a[0] * lerp(1, 0.94, k) + dx * (a[0] > 0 ? 1 : -1), y, a[2] - 0.02 * k - (c > 3 && c < 11 ? 0.03 : 0)]; g.ball(v, [0.032, 0.066, 0.032], drapeW(v), i % 2 ? hairTone : shade(HC, 0.035), 5, 4, 0.08); } } }
  else if (style === "bun") { cap((_c, t) => 0.02 * thin + 0.01 * ss(0.8, 1, t), rim(F + 0.02, 0.66, 0.5, 0.2)); if (!capped) { bun([0, Y(1) + 0.09, HZ - 0.03], 0.125); g.ball([0, Y(1) + 0.005, HZ - 0.03], [0.075, 0.032, 0.075], headW, p.accent && p.accent !== "#ffffff" ? p.accent : "#ffc845", 8, 4); } }
  else if (style === "ponytail") { cap((_c, t) => 0.022 * thin + 0.012 * ss(0.8, 1, t), rim(F + 0.01, 0.66, 0.5, 0.22)); if (!covered) { const back = at(0, 0.72, 0.03); g.ball([0, back[1], back[2] - 0.01], [0.05, 0.05, 0.04], headW, p.accent && p.accent !== "#ffffff" ? p.accent : "#ffc845", 7, 4); const n = detail ? 7 : 5; for (let i = 0; i < n; i++) { const k = i / (n - 1), v: V = [0, lerp(back[1] - 0.01, 0.72, k), back[2] - 0.075 - 0.075 * Math.sin(k * Math.PI) ], r = lerp(0.088, 0.045, k); g.ball(v, [r, 0.075, r], drapeW(v), hairTone, 7, 5, 0.08); } } }
  else if (style === "flattop") { cap((_c, t) => (0.016 + 0.01 * ss(0.8, 1, t)) * thin, rim(F + 0.01, 0.66, 0.5, 0.2)); if (!capped) { const [w, d] = hd.row(0.84); g.loft([{ y: Y(1) + 0.085, w: w * 0.9, d: d * 0.9, z: HZ }, { y: Y(1) + 0.065, w: w * 1.03, d: d * 1.03, z: HZ }, { y: Y(0.84), w: w + 0.03, d: d + 0.03, z: HZ }, { y: Y(0.78), w: hd.row(0.78)[0] + 0.012, d: hd.row(0.78)[1] + 0.012, z: HZ }], () => headW, hairTone); } }
  else if (style === "cornrows") { cap((c) => (0.012 + 0.024 * (c % 2)) * thin, rim(F + 0.03, 0.68, 0.48, 0.18)); if (!covered) for (const c of [0, 1, 13]) { const a = at(c, 0.2, 0.02); for (let i = 0; i < 4; i++) { const v: V = [a[0], a[1] - i * 0.055, a[2] - 0.01]; g.ball(v, [0.026, 0.038, 0.026], drapeW(v), i === 3 ? "#ffc845" : hairTone, 5, 4); } } }

  // ── Beard ──
  if (p.beard && p.beard !== "none" && hat !== "mask") {
    const full = p.beard === "full", th = full ? 0.05 : 0.02, cs = [3, 4, 5, 6, 7, 8, 9, 10, 11], topT = [0.46, 0.4, 0.26, 0.225, 0.215, 0.225, 0.26, 0.4, 0.46], n = 4, tone = two(shade(HC, 0.05), shade(HC, -0.03), Y(-0.12), Y(0.4));
    g.grid(n + 2, cs.length, (r, i) => { const c = cs[i], a = topT[i], mid = 1 - Math.abs(i - 4) / 4; if (r === 0) return at(c, a, 0); if (r === n + 1) { const v = at(c, 0, -0.05); return v; } const t = lerp(a, 0, (r - 1) / (n - 1)), v = at(c, t, th * (r === 1 ? 0.7 : 1)); if (full) v[1] -= ss(0.4, 1, (r - 1) / (n - 1)) * 0.12 * mid; return v; }, () => headW, tone, (r, c) => hairUV(r, c, n + 1));
    for (const s of [1, -1]) { const c = face(s * 0.19, 0.245, full ? 0.04 : 0.018); g.block(c, [0.07, full ? 0.03 : 0.018, 0.022], headW, shade(HC, 0.03), { turn: -s * 0.2, cut: 0.6 }); }
  }

  // ── Hats: the shared cap, plus what makes each one itself ──
  const tone = (c: string) => two(shade(c, 0.05), shade(c, -0.05), Y(0.6), Y(1.15));
  /** Bands and brims that ring the head at height t. */
  const ring = (t: number, h: number, out: number, col: Paint, k = 1) => { const [w, d] = hd.row(Math.min(t, 1)); g.loft([{ y: Y(t) + h, w: (w + out) * k - 0.008, d: (d + out) * k - 0.008, z: HZ }, { y: Y(t) + h * 0.6, w: w + out, d: d + out, z: HZ }, { y: Y(t) - h * 0.6, w: w + out, d: d + out, z: HZ }, { y: Y(t) - h, w: w + out - 0.008, d: d + out - 0.008, z: HZ }], () => headW, col); };
  const peak = (t: number, col: string, len = 0.13) => { const [w, d] = hd.row(t), y = Y(t), z = HZ + d * 0.8; for (const u of [0, 1]) g.grid(3, 7, (r, i) => { const c = u ? 6 - i : i, x = lerp(-0.86, 0.86, c / 6), k = r / 2; return [x * w * lerp(1, 0.86, k), y - k * 0.035 - u * 0.018 - Math.abs(x) * 0.02 * k, z - Math.abs(x) * 0.03 + (len + d * 0.22) * k * (1 - 0.32 * x * x)]; }, () => headW, u ? shade(col, -0.12) : two(shade(col, 0.06), col, y - 0.03, y)); };
  const pile = (rows: [number, number, number?][], col: Paint, z = HZ) => { const [w, d] = hd.row(0.8); g.loft(rows.map(([y, k, back]) => ({ y: Y(0.8) + y, w: w * k, d: d * k, z: z + (back ?? 0) })), () => headW, col); };
  const crown = (t: number) => { const gold = "#f0b93a", [w, d] = hd.row(t), base = Y(t); ring(t, 0.035, 0.04, two("#ffd76a", "#d9972a", base - 0.04, base + 0.03)); for (let c = 1; c < COLS - 1; c += 1) { if (c % 2 && c !== 7) continue; const [x, z] = SEC[c], big = c === 7 ? 1.4 : 1, cx = x * (w + 0.03), cz = HZ + z * (d + 0.03), dir = Math.atan2(x, z), px = Math.cos(dir) * 0.062 * big, pz = -Math.sin(dir) * 0.062 * big; const ids = ([[cx - px, base + 0.02, cz - pz], [cx + px, base + 0.02, cz + pz], [cx * 1.06, base + 0.15 * big, cz * 1.06], [cx * 0.9, base + 0.02, cz * 0.9]] as V[]).map((v, i) => g.vert(v, headW, i === 2 ? "#ffe08a" : gold)); g.tri(ids[0], ids[1], ids[2]); g.tri(ids[1], ids[3], ids[2]); g.tri(ids[3], ids[0], ids[2]); } g.block([0, base + 0.03, HZ + d + 0.05], [0.028, 0.038, 0.014], headW, p.mantle ?? "#c4304a", { turn: Math.PI / 4 }); };
  /** Cloth over the hair, open at the face, resting on the shoulders. */
  const veil = (col: string, low: number, closed = false, out = 0.055) => {
    cap(() => out, rim(closed ? 0.7 : 0.74, 0.58, 0.44, 0.3), tone(col), false);
    const n = 7, cs = [4, 3, 2, 1, 0], light = shade(col, 0.03), dark = shade(col, -0.075);
    for (const s of [0, 1]) for (const layer of [0, 1]) g.grid(n + 1, cs.length, (r, i) => { const k = (s ? 1 : 0) ^ layer ? cs[cs.length - 1 - i] : cs[i], c = s ? COLS - 1 - k : k, y = lerp(Y(0.64), low, r / n), t = (y - CHIN) / hd.H, o2 = out * (layer ? 0.55 : 1), v = at(c, clamp(t, 0.12), o2), d = ss(CHIN + 0.1, CHIN - 0.1, y); v[1] = y; const [sx, sz] = SEC[c]; const bw = wAt(clamp(y, cut.hem, 0.9)) + 0.055 - layer * 0.02, bd = dAt(clamp(y, cut.hem, 0.9)) + 0.05 - layer * 0.02; return [lerp(v[0], sx * bw, d), y, lerp(v[2], sz * bd, d)]; }, drapeW, (_v, r, i) => (i + r * 0) % 2 ? light : dark);
    if (closed) g.loft([{ y: Y(0.115), w: hd.row(0.1)[0] + 0.035, d: hd.row(0.1)[1] + 0.03, z: HZ }, { y: Y(0.02), w: hd.row(0.05)[0] + 0.045, d: hd.row(0.05)[1] + 0.042, z: HZ }, { y: 0.87, w: sh + 0.09, d: dep + 0.06 }, { y: 0.8, w: sh + 0.085, d: dep + 0.055 }], drapeW, (_v, r) => [light, col, dark, shade(col, -0.1)][r], { top: false });
  };
  if (hat === "cap") { cap(() => 0.042, rim(0.76, 0.72, 0.68, 0.6), tone(HT), false); peak(0.765, shade(HT, -0.07)); g.ball([0, Y(1) + 0.05, HZ], [0.022, 0.014, 0.022], headW, shade(HT, -0.1), 6, 3); }
  else if (hat === "beanie") { cap((c, t) => 0.05 + 0.03 * ss(0.85, 1, t) + 0.006 * (c % 2), rim(0.76, 0.72, 0.64, 0.5), tone(HT), false); ring(0.75, 0.05, 0.062, shade(HT, -0.07)); g.ball([0, Y(1) + 0.13, HZ], [0.075, 0.07, 0.075], headW, shade(HT, 0.14), 8, 5, 0.2); }
  else if (hat === "hardhat" || hat === "fire") { cap((_c, t) => 0.065 + 0.02 * ss(0.8, 1, t), rim(0.78, 0.76, 0.74, 0.7), tone(HT), false); ring(0.765, 0.018, hat === "fire" ? 0.13 : 0.095, shade(HT, -0.06)); g.block([0, Y(1) + 0.06, HZ], [0.035, 0.035, 0.2], headW, shade(HT, 0.06)); if (hat === "fire") { g.block([0, Y(0.9), HZ + hd.row(0.9)[1] + 0.075], [0.065, 0.075, 0.02], headW, "#ffc845", { taper: 0.75 }); } }
  else if (hat === "scrubcap") { cap((c, t) => 0.045 + 0.03 * ss(0.8, 0.95, t) + 0.006 * (c % 2), rim(0.77, 0.72, 0.6, 0.4), tone(HT), false); ring(0.765, 0.02, 0.055, shade(HT, -0.08)); }
  else if (hat === "police") { ring(0.8, 0.045, 0.04, shade(HT, -0.05)); pile([[0.2, 0.95], [0.185, 1.25], [0.12, 1.28], [0.045, 1.08]], tone(HT)); peak(0.775, "#15131c", 0.1); g.block([0, Y(0.8) + 0.115, HZ + hd.row(0.8)[1] * 1.27], [0.04, 0.045, 0.016], headW, "#ffd45c", { taper: 0.7 }); }
  else if (hat === "chef") { ring(0.83, 0.075, 0.03, shade(HT, -0.035)); for (let i = 0; i < 7; i++) { const a = i / 6 * Math.PI * 2, r = i === 6 ? 0 : 0.17; g.ball([Math.sin(a) * r * 1.15, Y(1) + 0.13 + (i === 6 ? 0.07 : 0.01 * (i % 2)), HZ + Math.cos(a) * r], [0.155, 0.13, 0.15], headW, tone(HT), 8, 5, 0.05); } }
  else if (hat === "crown") crown(0.86);
  else if (hat === "helmet") { cap((c, t) => 0.06 + 0.03 * ss(0.8, 1, t) + (c % 2 ? 0.012 : 0), rim(0.8, 0.76, 0.7, 0.6), tone(HT), false); for (const x of [-0.11, 0, 0.11]) g.block([x, Y(1) + 0.035 - Math.abs(x) * 0.25, HZ - 0.02], [0.02, 0.025, 0.17], headW, p.top); for (const s of [1, -1]) g.rod(at(s > 0 ? 11 : 3, 0.62, 0.02), at(s > 0 ? 10 : 4, 0.02, 0.012), 0.012, 0.012, headW, "#26232e", 5); }
  else if (hat === "plumed") { // Goliath's bronze helmet: cheek guards, brow ridge, horsehair crest.
    cap(() => 0.055, rim(0.74, 0.62, 0.36, 0.1), two("#dba64e", "#8f6426", Y(0.5), Y(1.05)), false); ring(0.75, 0.03, 0.075, "#e9bd63"); for (const s of [1, -1]) { const v = at(s > 0 ? 10 : 4, 0.3, 0.025); g.block([v[0], v[1], v[2] - 0.02], [0.03, 0.2, 0.1], headW, "#b98238", { taper: 1.25 }); g.ball(at(s > 0 ? 11 : 3, 0.62, 0.06), [0.035, 0.035, 0.035], headW, "#f0cd7c", 6, 4); }
    { const v = face(0, 0.62, 0.03); g.block([v[0], v[1], v[2]], [0.022, 0.12, 0.02], headW, "#e9bd63", { taper: 0.8 }); }
    for (let i = 0; i < 12; i++) { const a = lerp(-0.7, 2.5, i / 11), r = 0.44 + Math.sin((i / 11) * Math.PI) * 0.07; g.block([0, Y(0.72) + Math.cos(a) * r, HZ - Math.sin(a) * r * 0.86], [0.045, 0.13, 0.065], headW, i % 2 ? "#7d1f24" : "#a32a2c", { cut: 0.3 }); } }
  else if (hat === "feathers") { // The Philistines' tall banded headdress.
    ring(0.7, 0.05, 0.06, HT); ring(0.82, 0.03, 0.066, "#d8b25a"); for (let c = 0; c < 14; c++) { const a = at(c, 0.86, 0.035), b = at(c, 1.02, 0.075); g.rod(a, [b[0] * 1.08, Y(1) + 0.17 + (c % 2) * 0.02, b[2] * 1.05], 0.034, 0.024, headW, c % 2 ? "#f3e6cd" : "#c8573a", 5); } }
  else if (hat === "roman") { cap(() => 0.05, rim(0.78, 0.68, 0.5, 0.22), two("#e6cf8b", "#a5843c", Y(0.6), Y(1.05)), false); ring(0.79, 0.026, 0.066, "#d8b25a"); for (const s of [1, -1]) { const v = at(s > 0 ? 10 : 4, 0.36, 0.02); g.block([v[0] * 0.98, v[1], v[2] - 0.03], [0.024, 0.15, 0.075], headW, "#c9a350", { taper: 1.2 }); } for (let i = 0; i < 9; i++) { const a = lerp(-0.5, 2.0, i / 8); g.block([0, Y(0.72) + Math.cos(a) * 0.36, HZ - Math.sin(a) * 0.31], [0.034, 0.085, 0.05], headW, i % 2 ? "#c8362f" : "#e04a3c", { cut: 0.3 }); } }
  else if (hat === "mortar") { cap(() => 0.035, rim(0.8, 0.76, 0.7, 0.6), tone(HT), false); g.block([0, Y(1) + 0.055, HZ], [0.37, 0.016, 0.33], headW, HT, { cut: 0.4 }); g.rod([0, Y(1) + 0.075, HZ], [0.33, Y(1) + 0.075, HZ + 0.2], 0.007, 0.007, headW, "#ffc845", 4); g.rod([0.33, Y(1) + 0.075, HZ + 0.2], [0.345, Y(0.82), HZ + 0.215], 0.007, 0.024, headW, "#ffc845", 6); }
  else if (hat === "fedora") { pile([[0.3, 0.5], [0.31, 0.72], [0.17, 1.0], [0.02, 1.1]], tone(HT)); g.block([0, Y(0.8) + 0.315, HZ], [0.03, 0.02, 0.13], headW, shade(HT, -0.12)); ring(0.83, 0.03, 0.05, p.accent ?? shade(HT, -0.16)); const [w, d] = hd.row(0.78); for (const u of [0, 1]) g.grid(3, COLS, (r, i) => { const c = u ? COLS - 1 - i : i, [x, z] = SEC[c], k = r / 2, e = lerp(0.98, 1.52, k); return [x * w * e, Y(0.79) - u * 0.016 + Math.abs(x) ** 3 * 0.075 * k - (z > 0.5 ? 0.03 * k : 0), HZ + z * d * e]; }, () => headW, u ? shade(HT, -0.1) : shade(HT, 0.02)); }
  else if (hat === "straw") { pile([[0.34, 0.45], [0.35, 0.8], [0.2, 1.02], [0.03, 1.12]], tone(HT)); ring(0.82, 0.03, 0.055, p.accent ?? "#a9443c"); const [w, d] = hd.row(0.8); g.loft([{ y: Y(0.8) + 0.014, w: w * 1.75, d: d * 1.95, z: HZ }, { y: Y(0.8) - 0.012, w: w * 1.75, d: d * 1.95, z: HZ }], () => headW, shade(HT, -0.04)); }
  else if (hat === "halo") { const n = 14, y = Y(1) + 0.16; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; g.block([Math.sin(a) * 0.21, y - Math.cos(a) * 0.075, HZ + Math.cos(a) * 0.17], [0.055, 0.02, 0.024], headW, "#ffd75e", { turn: a }); } }
  else if (hat === "headset") { const [w] = hd.row(0.5); g.grid(11, 4, (r, c) => { const a = lerp(-1.65, 1.65, r / 10), k = c === 1 || c === 2 ? 0.05 : 0.026; return [-Math.sin(a) * (w + k + 0.012), Y(0.46) + Math.cos(a) * (Y(1.05) - Y(0.46) + k * 0.6), HZ + lerp(0.035, -0.035, c / 3)]; }, () => headW, "#2a2536"); for (const s of [1, -1]) { g.block([s * (w + 0.05), Y(0.45), HZ], [0.036, 0.1, 0.085], headW, "#2a2536", { cut: 0.7 }); g.block([s * (w + 0.09), Y(0.45), HZ], [0.012, 0.062, 0.052], headW, HT, { cut: 0.6 }); } g.rod([-(w + 0.04), Y(0.36), HZ + 0.05], face(-0.42, 0.16, 0.07), 0.01, 0.01, headW, "#2a2536", 5); g.ball(face(-0.4, 0.16, 0.075), [0.026, 0.02, 0.02], headW, HT, 6, 4); }
  else if (hat === "mask") { cap(() => 0.03, rim(0.6, 0.56, 0.3, 0.02), tone(HT), false); g.grid(4, 11, (r, i) => at(i + 2, [0.36, 0.34, 0.1, -0.02][r], [0, 0.03, 0.03, 0.0][r]), () => headW, tone(HT)); g.block([0.02, Y(0.67), HZ + hd.row(0.67)[1] + 0.03], [0.16, 0.034, 0.012], headW, p.accent ?? "#c4304a"); for (const k of [0, 1]) g.block([0.06 - k * 0.13, Y(0.6) - k * 0.06, HZ - hd.row(0.6)[1] - 0.06], [0.03, 0.13, 0.012], headW, p.accent ?? "#c4304a", { turn: k ? 0.35 : -0.2 }); }
  else if (hat === "band") ring(0.77, 0.036, 0.026, HT);
  else if (hat === "hijab") { cap(() => 0.045, rim(0.72, 0.56, 0.36, 0.05), tone(HT), false); veil(HT, 0.7, true, 0.05); }
  else if (hat === "veil" || hat === "veil-crown") { veil(HT, hat === "veil" ? 0.5 : 0.46); if (hat === "veil-crown") crown(0.92); else if (p.trim) ring(0.8, 0.018, 0.068, p.trim); }
  else if (hat === "wrap") { veil(HT, 0.68); ring(0.82, 0.03, 0.075, p.sash ?? "#8a5a36"); }
  else if (hat === "turban") { cap(() => 0.05, rim(0.78, 0.74, 0.66, 0.5), tone(HT), false); for (let i = 0; i < 4; i++) { const [w, d] = hd.row(0.8 + i * 0.05), y = Y(0.78) + i * 0.068, k = 0.085 - i * 0.012; g.grid(5, COLS, (r, c) => { const [x, z] = SEC[c], b = Math.sin((r / 4) * Math.PI), sl = x * (i % 2 ? 0.032 : -0.032); return [x * (w + 0.02 + k * b), y + sl + lerp(0.05, -0.05, r / 4), HZ + z * (d + 0.02 + k * b)]; }, () => headW, (_v, r) => shade(HT, r < 2 ? 0.045 : -0.035 - i * 0.008)); } g.block([0, Y(0.9), HZ + hd.row(0.85)[1] + 0.11], [0.03, 0.038, 0.016], headW, p.trim ?? "#f0b93a", { turn: Math.PI / 4 }); }
  else if (hat === "tall-hat") { pile([[0.42, 0.62], [0.4, 0.78], [0.2, 0.96], [0.0, 1.12]], tone(HT)); ring(0.815, 0.034, 0.05, p.trim ?? "#f0b93a"); }
  else if (hat === "bubble" || o === "spacesuit") { ring(0.02, 0.05, 0.085, "#c9d0dc"); cap(() => 0.075, rim(0.8, 0.72, 0.5, 0.06), two("#ffffff", "#cdd5e2", Y(0.3), Y(1)), false); const E: V[] = [[-0.8, 0.78], [0.8, 0.78], [0.99, 0.62], [0.99, 0.14], [0.8, 0.02], [-0.8, 0.02], [-0.99, 0.14], [-0.99, 0.62]].map(([x, t]) => face(x, t, 0.065)); E.forEach((a, i) => g.rod(a, E[(i + 1) % 8], 0.034, 0.034, headW, p.accent ?? "#c0392b", 6)); }

  // ── Glasses ──
  if (p.glasses || p.shades) {
    const fc = p.shades ? "#1b1b22" : "#3a3f55", seg = 8, r1 = 0.074;
    for (const s of [1, -1]) { const c = face(s * exN, FACE.eye, 0.03); if (p.shades) g.block(c, [0.08, 0.058, 0.014], headW, "#23212d", { cut: 1.2, taper: 1.05 }); else for (let i = 0; i < seg; i++) { const a = (i + 0.5) / seg * Math.PI * 2, b = (i + 1.5) / seg * Math.PI * 2, q = (t: number): V => [c[0] + Math.cos(t) * r1, c[1] + Math.sin(t) * r1 * 0.94, c[2]]; g.rod(q(a), q(b), 0.0105, 0.0105, headW, fc, 4); } const e = at(s > 0 ? 11 : 3, FACE.eye, 0.012); g.rod([c[0] + s * r1, c[1], c[2]], [e[0], e[1], e[2]], 0.009, 0.009, headW, fc, 4); }
    g.rod(face(-exN + r1 / hw0, FACE.eye, 0.034), face(exN - r1 / hw0, FACE.eye, 0.034), 0.009, 0.009, headW, fc, 4);
  }

  // ── Parts of the clothes that stand proud ──
  const acc = p.accent ?? shade(p.top, 0.18), backZ = (y: number, out = 0): number => -dAt(y) - out;
  if (o === "hoodie") { g.loft([{ y: 0.93, w: sh + 0.05, d: dep + 0.02, back: dep + 0.11 }, { y: 0.88, w: sh + 0.075, d: dep + 0.045, back: dep + 0.13 }, { y: 0.79, w: sh + 0.045, d: dep + 0.01, back: dep + 0.09 }], (v) => spineW(v[1]), two(shade(p.top, 0.05), shade(p.top, -0.07), 0.78, 0.93)); for (const s of [1, -1]) { const a = bodyFront(s * 0.05, 0.83, 0.04); g.rod(a, [a[0], 0.7, bodyFront(0.05, 0.7, 0.012)[2]], 0.008, 0.012, spineW(0.78), "#f6efe0", 5); } }
  if (["raincoat", "coat"].includes(o)) { g.loft([{ y: 0.95, w: sh + 0.06, d: dep + 0.05 }, { y: 0.9, w: sh + 0.08, d: dep + 0.055 }, { y: 0.84, w: sh + 0.045, d: dep + 0.015 }], (v) => spineW(v[1]), two(shade(p.top, 0.05), shade(p.top, -0.06), 0.83, 0.95)); if (o === "coat") belt(0.55, 0.026, p.accent ?? shade(p.top, -0.16), 0.012, "#d8a94a"); }
  if (o === "puffer") g.loft([{ y: 0.95, w: sh + 0.05, d: dep + 0.05 }, { y: 0.91, w: sh + 0.07, d: dep + 0.06 }, { y: 0.86, w: sh + 0.045, d: dep + 0.03 }], (v) => spineW(v[1]), shade(p.top, 0.03));
  if (["uniform", "hivis", "jumpsuit", "scrubs"].includes(o) && o !== "scrubs") belt(0.43, 0.024, "#1d1b26", 0.01, "#d8a94a");
  if (o === "uniform") for (const s of [1, -1]) g.block([s * (sh - 0.02), 0.915, 0], [0.05, 0.014, 0.06], spineW(0.9), p.accent ?? "#e0b04a");
  if (o === "apron" || o === "chef") belt(0.56, 0.014, o === "apron" ? shade(p.top, -0.1) : "#d9d5c9", 0.008);
  if (o === "skirt") belt(0.5, 0.022, shade(p.legs, -0.1), 0.008);
  if (o === "dress" && p.accent) belt(0.56, 0.024, p.accent, 0.01);
  if (o === "gown" && fem && p.hat === "veil") belt(0.56, 0.018, "#e9dcc4", 0.008);
  if (o === "tunic") belt(0.5, 0.022, p.accent ?? "#6a4629", 0.012, "#c9983a");
  if (o === "robe" && p.sash) { belt(0.52, 0.034, p.sash, 0.014); const a = bodyFront(0.075, 0.5, 0.02); g.block([a[0], 0.38, a[2] + 0.02], [0.034, 0.115, 0.012], clothW([0.075, 0.38, 0.1]), shade(p.sash, -0.04), { taper: 0.7, turn: 0.07 }); }
  if (o === "armour") { belt(0.5, 0.034, "#6a4022", 0.02, "#e0b04a"); for (const s of [1, -1]) for (const k of [0, 1]) g.block([s * (sh + 0.012 + k * 0.022), 0.895 - k * 0.045, 0], [0.075, 0.026, 0.11], k ? armW(s as 1 | -1)([0, 0.8, 0]) : spineW(0.9), k ? "#a08440" : "#cfb066", { turn: -s * 0.35 }); }
  if (giant && o === "armour") { // Scale coat, great shoulder plates, bronze greaves and a javelin across the back.
    for (let r = 0; r < 5; r++) { const y = 0.88 - r * 0.075, n = 7; for (let i = 0; i < n; i++) { const x = ((i - (n - 1) / 2 + (r % 2) * 0.5) / n) * 1.7 * wAt(y); if (Math.abs(x) > wAt(y) * 0.93) continue; const v = bodyFront(x, y, 0.014); g.block(v, [0.046, 0.044, 0.014], spineW(y), (r + i) % 2 ? "#c58f3f" : "#dba952", { taper: 0.6, cut: 0.4 }); } }
    for (const s of [1, -1]) { for (const k of [0, 1, 2]) g.block([s * (sh + 0.02 + k * 0.035), 0.93 - k * 0.055, 0], [0.12, 0.042, 0.17 - k * 0.015], k > 1 ? armW(s as 1 | -1)([0, 0.8, 0]) : spineW(0.92), ["#e6bb62", "#c58f3f", "#a87631"][k], { turn: -s * 0.4, cut: 0.4 }); g.ball([s * (sh + 0.03), 0.985, 0], [0.036, 0.05, 0.036], spineW(0.92), "#f0cd7c", 6, 4); const lx = s * LEG_X * lerp(1, wide, 0.7); g.loft([{ y: 0.31, x: lx, w: lw * 1.12, d: lw * 1.2 }, { y: 0.27, x: lx, w: lw * 1.24, d: lw * 1.32 }, { y: 0.13, x: lx, w: lw * 1.12, d: lw * 1.2 }], legW(s as 1 | -1), two("#e6bb62", "#a87631", 0.13, 0.31)); }
    for (let i = 0; i < 9; i++) { const v = bodyFront(((i - 4) / 4) * wAt(0.42) * 0.86, 0.42, 0.024); g.block([v[0], 0.375, v[2]], [0.032, 0.085, 0.012], clothW(v), i % 2 ? "#5b3320" : "#6f4128", { taper: 0.85 }); g.block([v[0], 0.315, v[2] + 0.008], [0.02, 0.016, 0.012], clothW(v), "#dba952"); }
    g.rod([-0.3, 0.36, backZ(0.5, 0.05)], [0.34, 1.16, backZ(0.9, 0.06)], 0.022, 0.018, spineW(0.75), "#5b3320", 6); g.block([0.375, 1.21, backZ(0.9, 0.06)], [0.05, 0.1, 0.018], spineW(0.75), "#cfd4dc", { taper: 0.2, turn: 0 }); g.rod([wAt(0.5) + 0.05, 0.55, 0.05], [wAt(0.4) + 0.12, 0.12, -0.12], 0.036, 0.028, spineW(0.5), "#5b3320", 6); g.block([wAt(0.5) + 0.045, 0.58, 0.06], [0.08, 0.018, 0.03], spineW(0.5), "#e6bb62"); }
  if (o === "spacesuit") { g.block([0, 0.68, backZ(0.68, 0.085)], [0.19, 0.2, 0.085], spineW(0.7), "#dfe4ec"); g.block([0, 0.68, bodyFront(0, 0.68, 0.012)[2]], [0.105, 0.062, 0.02], spineW(0.7), "#c9d0dc"); for (const [x, c] of [[-0.055, "#e04a3c"], [0, "#ffc845"], [0.055, "#46b6e6"]] as const) g.block([x, 0.68, bodyFront(0, 0.68, 0.036)[2]], [0.017, 0.022, 0.009], spineW(0.7), c); }
  if (p.mantle) { // A cloak: over the shoulders, open at the front, falling behind.
    const c = p.mantle, n = 7, order = [4, 3, 2, 1, 0, 14 - 1, 14 - 2, 14 - 3, 14 - 4]; for (const layer of [0, 1]) g.grid(n + 1, order.length, (r, i) => { const k = order[layer ? i : order.length - 1 - i], y = lerp(0.935, Math.max(0.09, cut.hem + 0.03), r / n), [x, z] = SEC[k], out = lerp(0.03, 0.075, r / n) - layer * 0.014; return [x * (wAt(clamp(y, cut.hem, 0.93)) + out), y, z * (dAt(clamp(y, cut.hem, 0.93)) + out)]; }, clothW, (_v, _r, i) => i % 2 ? shade(c, 0.03) : shade(c, -0.05));
    if (p.trim) { const edge = (k: number, y: number): V => { const [x, z] = SEC[k], q = clamp(y, cut.hem, 0.93), out = lerp(0.03, 0.075, (0.935 - y) / (0.935 - Math.max(0.09, cut.hem + 0.03))); return [x * (wAt(q) + out), y, z * (dAt(q) + out)]; }, lo = Math.max(0.1, cut.hem + 0.04); for (const k of [4, 10]) for (let i = 0; i < 4; i++) { const a = edge(k, lerp(0.9, lo, i / 4)), b = edge(k, lerp(0.9, lo, (i + 1) / 4)); g.rod(a, b, 0.019, 0.019, clothW(a), p.trim, 5); } const hem = [4, 3, 2, 1, 0, 13, 12, 11, 10]; for (let i = 0; i < 8; i++) { const a = edge(hem[i], lo); g.rod(a, edge(hem[i + 1], lo), 0.019, 0.019, clothW(a), p.trim, 5); } }
    g.loft([{ y: 0.95, w: sh + 0.05, d: dep + 0.045 }, { y: 0.915, w: sh + 0.07, d: dep + 0.055 }, { y: 0.87, w: sh + 0.045, d: dep + 0.03 }], (v) => spineW(v[1]), p.trim ?? shade(c, 0.06));
  }
  if (p.scarf) { const c = p.accent && !["suit", "uniform"].includes(o) && p.accent !== "#f4f1ea" ? p.accent : "#ffb52e"; g.loft([{ y: 0.96, w: sh + 0.05, d: dep + 0.05 }, { y: 0.92, w: sh + 0.095, d: dep + 0.09 }, { y: 0.86, w: sh + 0.085, d: dep + 0.08 }, { y: 0.83, w: sh + 0.04, d: dep + 0.04 }], (v) => spineW(v[1]), two(shade(c, 0.06), shade(c, -0.07), 0.83, 0.95)); g.block([0.09, 0.74, bodyFront(0.09, 0.74, 0.035)[2]], [0.052, 0.13, 0.02], spineW(0.74), shade(c, -0.03), { turn: 0.1, taper: 0.85 }); }
  if (p.backpack) { const c = "#4b67b8"; g.block([0, 0.68, backZ(0.68, 0.09)], [0.17, 0.215, 0.09], spineW(0.7), two(shade(c, 0.07), shade(c, -0.05), 0.48, 0.9), { cut: 0.5 }); g.block([0, 0.6, backZ(0.6, 0.19)], [0.115, 0.085, 0.03], spineW(0.6), shade(c, -0.08), { cut: 0.5 }); for (const s of [1, -1]) { const a = bodyFront(s * 0.125 * wide, 0.9, 0.016), b = bodyFront(s * 0.14 * wide, 0.62, 0.014); g.rod(a, b, 0.021, 0.021, spineW(0.78), shade(c, -0.12), 5); } }

  // ── Something in the right hand ──
  const hx = -JOINT.left_arm_upper[0] * (wide > 1 ? 1.08 : 1) * (fem ? 0.84 : 1), hand: W = [[B.right_hand, 1]];
  if (giant && p.prop === "spear") { const z = 0.13; g.rod([hx, 0.02, z], [hx, 1.62, z], 0.036, 0.032, hand, "#6d4a2c", 7); for (let i = 0; i < 4; i++) g.rod([hx, 0.62 + i * 0.09, z], [hx, 0.65 + i * 0.09, z], 0.045, 0.045, hand, "#c58f3f", 7); g.block([hx, 1.76, z], [0.085, 0.2, 0.026], hand, "#cfd4dc", { taper: 0.1 }); g.ball([hx, 1.6, z], [0.06, 0.05, 0.06], hand, "#dba952", 7, 4); }
  else if (p.prop === "tower-shield") { g.block([hx * 0.72, 0.5, 0.25], [0.3, 0.52, 0.03], hand, "#8a3a2a", { cut: 0.25 }); g.block([hx * 0.72, 0.5, 0.275], [0.25, 0.46, 0.02], hand, "#a8482f", { cut: 0.25 }); for (const y of [0.1, 0.5, 0.9]) g.block([hx * 0.72, y, 0.29], [0.28, 0.022, 0.018], hand, "#dba952"); g.ball([hx * 0.72, 0.5, 0.31], [0.1, 0.1, 0.05], hand, "#e9bd63", 8, 5); }
  else if (p.prop === "sword") { g.block([hx, 0.42, 0.06], [0.055, 0.018, 0.03], hand, "#e0b04a"); g.block([hx, 0.42, 0.34], [0.022, 0.012, 0.27], hand, "#cfd4dc"); }
  else if (p.prop === "net") { for (let i = 0; i < 6; i++) g.rod([hx - 0.1 + i * 0.04, 0.4, 0.08], [hx - 0.12 + i * 0.05, 0.12, 0.1], 0.006, 0.006, hand, "#e3cf9e", 4); for (let i = 0; i < 4; i++) g.rod([hx - 0.13, 0.16 + i * 0.07, 0.1], [hx + 0.13, 0.16 + i * 0.07, 0.1], 0.006, 0.006, hand, "#e3cf9e", 4); }
  else if (p.prop === "staff" || p.prop === "spear") { const wood = p.prop === "staff" ? "#8a5a34" : "#6d4a2c", z = 0.1; g.rod([hx, 0.02, z], [hx, 1.5, z], 0.021, 0.018, hand, wood, 6); if (p.prop === "staff") { let a: V = [hx, 1.49, z]; for (let i = 1; i <= 6; i++) { const t = (i / 6) * Math.PI * 1.25, b: V = [hx - 0.085 + Math.cos(t) * 0.085, 1.5 + Math.sin(t) * 0.1, z]; g.rod(a, b, 0.018, 0.017, hand, wood, 5); a = b; } } else { g.block([hx, 1.58, z], [0.045, 0.11, 0.014], hand, "#cfd4dc", { taper: 0.12 }); g.ball([hx, 1.47, z], [0.034, 0.03, 0.034], hand, "#e0b04a", 6, 4); } }
  else if (p.prop === "scroll") { g.rod([hx, 0.42, -0.1], [hx, 0.42, 0.2], 0.036, 0.036, hand, "#f4e6c4", 8); for (const z of [-0.1, 0.2]) g.rod([hx, 0.42, z - 0.014], [hx, 0.42, z + 0.014], 0.046, 0.046, hand, "#a8703c", 7); }
  else if (p.prop === "jar") g.loft([{ y: 0.41, x: hx, w: 0.055, d: 0.055, z: 0.09 }, { y: 0.37, x: hx, w: 0.04, d: 0.04, z: 0.09 }, { y: 0.3, x: hx, w: 0.095, d: 0.095, z: 0.09 }, { y: 0.2, x: hx, w: 0.1, d: 0.1, z: 0.09 }, { y: 0.13, x: hx, w: 0.055, d: 0.055, z: 0.09 }], () => hand, two("#d98a55", "#a55a33", 0.13, 0.4));
  else if (p.prop === "sheaf") { for (let i = 0; i < 9; i++) { const a = i * 2.4, k = 0.02 + (i % 3) * 0.018, x = hx + Math.cos(a) * k, z = 0.08 + Math.sin(a) * k; g.rod([x, 0.2, z], [hx + Math.cos(a) * k * 2.6, 0.62, 0.08 + Math.sin(a) * k * 2.6], 0.009, 0.007, hand, "#d9a93c", 4); g.ball([hx + Math.cos(a) * k * 2.8, 0.66, 0.08 + Math.sin(a) * k * 2.8], [0.02, 0.05, 0.02], hand, "#f0c95e", 5, 4); } g.rod([hx, 0.38, 0.08], [hx, 0.43, 0.08], 0.06, 0.06, hand, "#a8703c", 7); }
  else if (p.prop === "sling") { g.rod([hx, 0.41, 0.06], [hx - 0.02, 0.16, 0.06], 0.008, 0.008, hand, "#8a5a34", 4); g.ball([hx - 0.02, 0.14, 0.06], [0.038, 0.044, 0.038], hand, "#9a948a", 6, 4); }
  else if (p.prop === "basket") { g.loft([{ y: 0.36, w: 0.15, d: 0.13 }, { y: 0.335, w: 0.158, d: 0.138 }, { y: 0.2, w: 0.11, d: 0.1 }].map((r) => ({ ...r, x: hx, z: 0.1 })), () => hand, two("#d8a262", "#a06a36", 0.2, 0.36)); for (let i = 0; i < 5; i++) g.ball([hx + Math.cos(i * 1.3) * 0.08, 0.375, 0.1 + Math.sin(i * 1.3) * 0.07], [0.046, 0.042, 0.046], hand, ["#e0954a", "#c4603a", "#f0c95e"][i % 3], 6, 4); }
  void acc;
  return g.geometry();
}

/** Closed eyes and a talking mouth, drawn over the face when needed. In the head bone's own space. */
export function sculptExpressions(p: PersonSpec) {
  const lids = new Clay(), mouth = new Clay(), hd = makeHead(p), [w] = hd.row(FACE.eye), x = Math.min(0.42, (FACE.eyeX * 0.33) / w);
  for (const s of [1, -1]) { const c = hd.face(s * x, FACE.eye); lids.block([c[0], c[1], c[2] + 0.004], [0.036, 0.056, 0.0145], headW, "#" + new THREE.Color(p.skin).lerp(new THREE.Color("#8a2f3a"), 0.035).getHexString(), { cut: 0.8 }); lids.block([c[0], c[1] - 0.012, c[2] + 0.019], [0.034, 0.0075, 0.0035], headW, "#2a1b26", { cut: 0.2, turn: -s * 0.06 }); }
  const m = hd.face(0, FACE.mouth, 0.004); mouth.block(m, [0.042, 0.03, 0.008], headW, "#6a2233", { cut: 0.9 }); mouth.block([m[0], m[1] - 0.012, m[2] + 0.008], [0.024, 0.011, 0.002], headW, "#e8788a", { cut: 0.6 });
  const bake = (c: Clay) => { const g = c.geometry(); g.deleteAttribute("skinIndex"); g.deleteAttribute("skinWeight"); g.translate(JOINT.head[0], -JOINT.head[1], JOINT.head[2]); return g; };
  return { lids: bake(lids), mouth: bake(mouth) };
}

/** One mitten for the first-person view: fingers forward (-Z), thumb inwards. */
export function sculptHand(skin: string, sleeve: string, side: 1 | -1) {
  const c = new Clay(), w: W = [[0, 1]], tone: Paint = (v) => v[1] > 0.004 ? shade(skin, 0.03) : skin;
  c.block([0, 0, 0.012], [0.036, 0.024, 0.052], w, tone, { cut: 0.6 }); c.block([side * 0.039, 0.003, 0.012], [0.014, 0.014, 0.026], w, skin, { cut: 0.6 });
  c.block([0, 0, -0.055], [0.046, 0.034, 0.018], w, shade(sleeve, -0.08), { cut: 0.4 }); c.block([0, -0.004, -0.14], [0.042, 0.032, 0.075], w, sleeve, { cut: 0.4 });
  const g = c.geometry(); g.deleteAttribute("skinIndex"); g.deleteAttribute("skinWeight"); g.deleteAttribute("uv"); return g;
}

/** Fresh bones in the authored rest pose, turned to face the rig's -Z. */
export function buildSkeleton() {
  const bones = BONES.map((n) => { const b = new THREE.Bone(); b.name = n; return b; });
  BONES.forEach((n, i) => { const up = PARENT[n], a = JOINT[n], p = up ? JOINT[up] : [0, 0, 0]; bones[i].position.set(-(a[0] - p[0]), a[1] - p[1], -(a[2] - p[2])); if (up) bones[B[up]].add(bones[i]); });
  return bones;
}
