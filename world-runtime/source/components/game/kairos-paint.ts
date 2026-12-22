/**
 * Paints a Kairos person: soft shading, cheeks and every garment, by hand on one small
 * canvas. The layout is ATLAS in kairos-body.ts; hair, hats and props use vertex colours
 * with a little painted grain. Everything is drawn here: no image files, no borrowed art.
 */
import * as THREE from "three";
import { ATLAS, FACE, FRONT, cutOf, shade, type PersonSpec } from "./kairos-body";

type Ctx = CanvasRenderingContext2D;
type P = [number, number];
const mix = (a: string, b: string, t: number) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
const light = (hex: string) => new THREE.Color(hex).getHSL({ h: 0, s: 0, l: 0 }).l;
const seed = (p: PersonSpec) => [...(p.skin + p.top + p.hairColor + p.legs + p.hair)].reduce((a, c) => (a * 33 + c.charCodeAt(0)) >>> 0, 11);

/** A brush for one region. x is -1..1 across the front of the part (±1.9 reaches the back), y is 0 top..1 bottom. */
function brush(ctx: Ctx, N: number, region: keyof typeof ATLAS) {
  const [x0, y0, x1, y1] = ATLAS[region], L = x0 * N, T = y0 * N, W = (x1 - x0) * N, H = (y1 - y0) * N, X = (x: number) => L + (0.5 + x * FRONT) * W, Y = (y: number) => T + y * H, U = W * FRONT;
  const path = (pts: P[], close = true) => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y)))); if (close) ctx.closePath(); };
  return {
    X, Y, U, H, W, L, T,
    fill(col: string | CanvasGradient) { ctx.fillStyle = col; ctx.fillRect(L, T, W, H); },
    /** Right round the part. */
    band(a: number, b: number, col: string) { ctx.fillStyle = col; ctx.fillRect(L, Y(a), W, Math.max(1, (b - a) * H)); },
    poly(pts: P[], col: string) { path(pts); ctx.fillStyle = col; ctx.fill(); },
    both(pts: P[], col: string) { this.poly(pts, col); this.poly(pts.map(([x, y]) => [-x, y]), col); },
    line(pts: P[], col: string, w = 0.03) { path(pts, false); ctx.strokeStyle = col; ctx.lineWidth = w * U; ctx.lineJoin = ctx.lineCap = "round"; ctx.stroke(); },
    lines(pts: P[], col: string, w = 0.03) { this.line(pts, col, w); this.line(pts.map(([x, y]) => [-x, y]), col, w); },
    dot(x: number, y: number, r: number, col: string) { ctx.beginPath(); ctx.arc(X(x), Y(y), r * U, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill(); },
    box(x: number, y: number, w: number, h: number, col: string, r = 0.04) { ctx.beginPath(); ctx.roundRect(X(x), Y(y), w * U, h * U, r * U); ctx.fillStyle = col; ctx.fill(); },
    stitch(pts: P[], col: string, w = 0.022) { ctx.setLineDash([U * 0.05, U * 0.045]); this.line(pts, col, w); ctx.setLineDash([]); },
    glow(x: number, y: number, r: number, col: string, a: number) { const g = ctx.createRadialGradient(X(x), Y(y), 0, X(x), Y(y), r * U); const c = new THREE.Color(col), s = `${Math.round(c.r ** (1 / 2.2) * 255)},${Math.round(c.g ** (1 / 2.2) * 255)},${Math.round(c.b ** (1 / 2.2) * 255)}`; g.addColorStop(0, `rgba(${s},${a})`); g.addColorStop(1, `rgba(${s},0)`); ctx.fillStyle = g; ctx.fillRect(X(x) - r * U, Y(y) - r * U, r * U * 2, r * U * 2); },
    /** Painted light: brighter up top, deeper at the hem and round the sides. */
    light(top = 0.16, bottom = 0.24, side = 0.14, edge = 0.18) {
      let g = ctx.createLinearGradient(0, T, 0, T + H); g.addColorStop(0, `rgba(255,244,222,${top})`); g.addColorStop(0.4, "rgba(255,244,222,0)"); g.addColorStop(0.6, "rgba(52,20,62,0)"); g.addColorStop(1, `rgba(52,20,62,${bottom})`); ctx.fillStyle = g; ctx.fillRect(L, T, W, H);
      g = ctx.createLinearGradient(L, 0, L + W, 0); for (const [s, a] of [[0, side], [0.2, side], [0.29, 0], [0.71, 0], [0.8, side], [1, side]]) g.addColorStop(s, `rgba(52,20,62,${a})`); ctx.fillStyle = g; ctx.fillRect(L, T, W, H);
      ctx.strokeStyle = `rgba(255,250,235,${edge})`; ctx.lineWidth = Math.max(1, U * 0.025); for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(X(s * 0.86), T); ctx.lineTo(X(s * 0.86), T + H); ctx.stroke(); }
    },
  };
}
type Brush = ReturnType<typeof brush>;

function paintFace(b: Brush, p: PersonSpec) {
  const Y = (t: number) => 1 - t, dark = mix(p.skin, "#8a2f3a", 0.22), pale = light(p.skin) > 0.55, fem = p.frame === "fem", brow = p.hairColor === "#d8d5cb" || p.hairColor === "#d8d5cc" ? "#f4f0e4" : light(p.skin) < 0.3 && light(p.hairColor) < 0.2 ? "#130c10" : shade(p.hairColor, -0.02);
  b.fill(p.skin); b.light(0.13, 0.13, 0.1, 0.05);
  for (const s of [-1, 1]) { b.glow(s * 0.62, Y(0.27), 0.36, pale ? "#ff7a6b" : "#e8604a", pale ? 0.36 : 0.26); b.glow(s * 0.33, Y(FACE.eye), 0.24, dark, 0.16); }
  b.glow(0, Y(0.04), 0.7, dark, 0.2);
  const bt = FACE.brow - (p.eyes === "relaxed" ? 0.035 : 0), thick = p.beard === "full" ? 0.1 : fem ? 0.042 : 0.07;
  b.lines(fem ? [[0.24, Y(bt)], [0.36, Y(bt + 0.028)], [0.47, Y(bt + 0.004)]] : [[0.2, Y(bt + 0.012)], [0.33, Y(bt + 0.022)], [0.46, Y(bt + 0.004)]], brow, thick);
  if (fem || p.eyes === "almond") b.lines([[0.38, Y(FACE.eye + 0.05)], [0.475, Y(FACE.eye + 0.082)]], "#1b1322", 0.032);
  if (fem) b.lines([[0.25, Y(FACE.eye + 0.082)], [0.35, Y(FACE.eye + 0.1)], [0.45, Y(FACE.eye + 0.084)]], mix(p.skin, "#8d3f6e", 0.42), 0.034);
  if (p.eyes === "smile") b.lines([[0.24, Y(FACE.eye - 0.022)], [0.33, Y(FACE.eye - 0.05)], [0.42, Y(FACE.eye - 0.022)]], dark, 0.024);
  const wide = p.eyes === "smile" || p.eyes === "wide" ? 0.15 : 0.1, m = FACE.mouth;
  b.line([[-wide, Y(m + 0.012)], [-wide * 0.45, Y(m - 0.006)], [wide * 0.45, Y(m - 0.006)], [wide, Y(m + 0.012)]], fem ? mix(p.skin, "#b0304a", 0.6) : mix(p.skin, "#5a1a26", 0.55), fem ? 0.05 : 0.04);
  if (p.jaw) for (const s of [1, -1]) b.poly([[s * 0.62, Y(0.32)], [s * 1.04, Y(0.42)], [s * 1.04, Y(0.02)], [s * 0.5, Y(0.02)]], mix(p.skin, "#5a2a1c", 0.2));
  if (p.freckles) for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1; b.dot(s * (0.42 + ((i * 37) % 30) / 100), Y(0.3 + ((i * 53) % 10) / 100), 0.02, mix(p.skin, "#8a3a1e", 0.42)); }
  if (p.beard === "short") b.poly([[-1.05, Y(0.34)], [-0.4, Y(0.14)], [0.4, Y(0.14)], [1.05, Y(0.34)], [1.05, 1], [-1.05, 1]], mix(p.skin, p.hairColor, 0.5));
}

function emblem(b: Brush, p: PersonSpec, y: number, col: string) {
  if (p.cross) { b.box(-0.05, y - 0.13, 0.1, 0.5, col, 0.02); b.box(-0.17, y - 0.06, 0.34, 0.1, col, 0.02); return; }
  const n = seed(p) % 5;
  if (n === 0) b.poly(Array.from({ length: 10 }, (_, i) => { const a = i / 10 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 0.1 : 0.24; return [Math.cos(a) * r, y + Math.sin(a) * r * b.U / b.H] as P; }), col);
  else if (n === 1) { for (const s of [-1, 1]) b.dot(s * 0.1, y - 0.02, 0.125, col); b.poly([[-0.21, y], [0.21, y], [0, y + 0.14]], col); }
  else if (n === 2) { b.dot(0, y, 0.16, col); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; b.line([[Math.cos(a) * 0.2, y + Math.sin(a) * 0.2 * b.U / b.H], [Math.cos(a) * 0.29, y + Math.sin(a) * 0.29 * b.U / b.H]], col, 0.05); } }
  else if (n === 3) b.line([[-0.3, y + 0.05], [-0.1, y - 0.07], [0.08, y + 0.04], [0.3, y - 0.08]], col, 0.09);
  else { b.poly([[-0.28, y + 0.08], [-0.08, y - 0.1], [0.06, y + 0.02], [0.14, y - 0.05], [0.3, y + 0.08]], col); }
}

function number(ctx: Ctx, b: Brush, p: PersonSpec, y: number, col: string, edge: string) {
  const n = String((seed(p) % 40) + 1); ctx.font = `800 ${Math.round(b.U * 0.86)}px Fredoka, Nunito, system-ui, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round"; ctx.lineWidth = b.U * 0.14; ctx.strokeStyle = edge; ctx.strokeText(n, b.X(0), b.Y(y)); ctx.fillStyle = col; ctx.fillText(n, b.X(0), b.Y(y));
}

/** Clothes. `w` is where the waist falls down the cloth: long robes reach the floor, so theirs is higher. */
function paintClothes(ctx: Ctx, t: Brush, arm: Brush, leg: Brush, p: PersonSpec) {
  const o = p.outfit, cut = cutOf(p), c = p.top, hi = shade(c, 0.07), lo = shade(c, -0.09), deep = shade(c, -0.17), under = p.under ?? "#f7f1e2", acc = p.accent, y = (m: number) => (0.955 - m) / (0.955 - cut.hem), bright = light(c) > 0.62, line = bright ? "rgba(70,40,60,.34)" : "rgba(20,8,30,.42)", pop = acc ?? (bright ? "#6b4aa8" : "#ffd45c");
  const waist = y(0.52), skin = p.skin;
  t.fill(c); arm.fill(c);
  // Sleeves: a cuff, or skin below a short sleeve.
  const cuff = (col: string, a = 0.88, b = 1) => arm.band(a, b, col), short = (col = lo) => { const e = cut.sleeve / 1.0 * 0.955 + 0.02; arm.band(e, 1, skin); arm.band(e - 0.075, e, col); };
  const neck = (d: number, w: number, col: string) => t.poly([[-w, 0], [w, 0], [w * 0.55, d * 0.72], [0, d], [-w * 0.55, d * 0.72]], col);
  const collar = (col: string, d = 0.2) => { t.both([[0.02, d], [0.12, 0], [0.62, 0], [0.5, d * 0.95], [0.3, d * 1.05]], col); t.lines([[0.02, d], [0.3, d * 1.05], [0.5, d * 0.95]], line, 0.02); };
  const buttons = (a: number, b: number, n: number, col: string, x = 0, r = 0.055) => { for (let i = 0; i < n; i++) { const q = a + (b - a) * (n > 1 ? i / (n - 1) : 0); t.dot(x, q + 0.008, r, "rgba(30,10,30,.3)"); t.dot(x, q, r, col); } };
  const pocket = (x: number, q: number, w: number, h: number, col: string) => { t.box(x, q, w, h, col, 0.05); ctx.strokeStyle = line; ctx.lineWidth = Math.max(1, t.U * 0.02); ctx.stroke(); t.stitch([[x + 0.04, q + 0.02], [x + w - 0.04, q + 0.02]], "rgba(255,250,230,.55)"); };
  const open = (w0: number, w1: number, col: string, from = 0) => t.poly([[-w0, from], [w0, from], [w1, 1], [-w1, 1]], col);
  const folds = (from: number, n: number, k = 0.13) => { for (let i = 0; i < n; i++) { const x = -1.8 + (i + 0.5) * 3.6 / n; t.poly([[x, from], [x + 0.055, 1], [x - 0.12, 1]], `rgba(40,12,55,${k})`); t.poly([[x + 0.12, from + 0.04], [x + 0.2, 1], [x + 0.11, 1]], `rgba(255,248,230,${k * 0.8})`); } };
  const trims = (a: number, h: number, col: string) => { t.band(a, a + h, col); };
  const diamonds = (a: number, h: number, cols: string[], n = 14) => { for (let i = 0; i < n; i++) { const x = -1.9 + (i + 0.5) * 3.8 / n, r = 1.9 / n; t.poly([[x, a], [x + r, a + h / 2], [x, a + h], [x - r, a + h / 2]], cols[i % cols.length]); } };
  const n = seed(p);

  switch (o) {
    case "tshirt": case "skirt": neck(0.1, 0.36, skin); t.line([[-0.37, 0], [-0.2, 0.09], [0, 0.125], [0.2, 0.09], [0.37, 0]], lo, 0.07); if (o === "tshirt" || p.cross) emblem(t, p, 0.45, pop); else for (let i = 0; i < 9; i++) t.dot(-1.7 + i * 0.42, 0.3 + (i % 2) * 0.14, 0.06, pop); t.band(0.93, 1, lo); short(); if (o === "skirt") { t.poly([[-2, waist], [2, waist], [2, 1], [-2, 1]], p.legs); folds(waist, 11, 0.16); trims(0.9, 0.035, shade(p.legs, 0.14)); } break;
    case "stripes": for (let i = 0; i < 6; i++) t.band(0.1 + i * 0.16, 0.18 + i * 0.16, under); neck(0.09, 0.36, skin); t.line([[-0.37, 0], [0, 0.11], [0.37, 0]], lo, 0.07); arm.band(0.1, 0.17, under); arm.band(0.26, 0.33, under); short(c); break;
    case "polo": neck(0.24, 0.16, skin); t.box(-0.09, 0.14, 0.18, 0.36, lo, 0.03); collar(hi, 0.19); buttons(0.24, 0.34, 2, "#fff8e8", 0, 0.035); t.band(0.94, 1, lo); t.dot(0.45, 0.36, 0.055, pop); short(hi); break;
    case "jersey": { const s = acc ?? under; t.both([[0.8, 0], [1.2, 0], [1.12, 1], [0.9, 1]], s); neck(0.15, 0.3, skin); t.line([[-0.32, 0], [0, 0.165], [0.32, 0]], s, 0.08); number(ctx, t, p, 0.54, "#fff7e3", deep); short(s); break; }
    case "vest": { const s = acc ?? "#fff5e0"; t.both([[0.62, 0], [2, 0], [2, 0.22], [1.0, 0.2], [0.72, 0.1]], skin); neck(0.2, 0.36, skin); t.line([[-0.4, 0], [-0.22, 0.17], [0, 0.22], [0.22, 0.17], [0.4, 0]], s, 0.07); t.lines([[0.66, 0], [0.76, 0.13], [1.05, 0.23], [1.9, 0.24]], s, 0.06); number(ctx, t, p, 0.56, s, deep); t.band(0.93, 1, s); arm.fill(skin); if (n % 2) arm.band(0.8, 0.9, s); break; }
    case "shirt": neck(0.12, 0.2, skin); t.line([[0, 0.12], [0, 1]], lo, 0.13); buttons(0.24, 0.86, 5, "#fff8e8", 0, 0.034); collar(hi, 0.17); pocket(0.32, 0.32, 0.32, 0.3, hi); cuff(hi); arm.dot(0.4, 0.94, 0.12, "#fff8e8"); break;
    case "check": { const s = acc ?? deep; for (const b of [t, arm]) { ctx.save(); ctx.globalAlpha = 0.5; for (let i = 0; i < 11; i++) { const x = b.L + (i + 0.25) / 11 * b.W; ctx.fillStyle = s; ctx.fillRect(x, b.T, b.W / 26, b.H); } for (let i = 0; i < 6; i++) b.band(0.06 + i * 0.17, 0.12 + i * 0.17, s); ctx.globalAlpha = 0.55; for (let i = 0; i < 11; i++) { const x = b.L + (i + 0.8) / 11 * b.W; ctx.fillStyle = "#fff3d0"; ctx.fillRect(x, b.T, Math.max(1, b.W / 130), b.H); } for (let i = 0; i < 6; i++) b.band(0.165 + i * 0.17, 0.172 + i * 0.17, "#fff3d0"); ctx.restore(); } neck(0.12, 0.2, skin); t.line([[0, 0.13], [0, 1]], shade(c, -0.06), 0.12); buttons(0.24, 0.84, 5, "#fff8e8", 0, 0.034); collar(shade(c, 0.04), 0.17); cuff(shade(s, 0.04)); break; }
    case "hoodie": t.band(0.9, 1, lo); for (let i = 0; i < 26; i++) t.line([[-1.9 + i * 0.15, 0.91], [-1.9 + i * 0.15, 1]], deep, 0.018); t.poly([[-0.5, 0.86], [-0.36, 0.6], [0.36, 0.6], [0.5, 0.86]], lo); t.stitch([[-0.46, 0.84], [-0.33, 0.625], [0.33, 0.625], [0.46, 0.84]], "rgba(255,250,230,.45)"); emblem(t, p, 0.4, pop); cuff(lo, 0.87); break;
    case "jacket": open(0.2, 0.3, under); emblem(t, { ...p, cross: false }, 0.56, mix(under, c, 0.65)); t.lines([[0.2, 0], [0.3, 1]], "#d9b45a", 0.035); t.both([[0.2, 0], [0.62, 0], [0.56, 0.16], [0.34, 0.26], [0.23, 0.2]], hi); t.lines([[0.23, 0.2], [0.34, 0.26], [0.56, 0.16]], line, 0.02); pocket(0.44, 0.36, 0.34, 0.24, lo); pocket(-0.78, 0.36, 0.34, 0.24, lo); t.both([[0.42, 0.72], [0.78, 0.68], [0.78, 0.71], [0.42, 0.75]], deep); t.band(0.92, 1, lo); cuff(lo); arm.stitch([[-1.8, 0.86], [1.8, 0.86]], "rgba(255,250,230,.5)", 0.05); break;
    case "varsity": arm.fill(under); arm.band(0.86, 1, c); arm.band(0.9, 0.93, "#ffd45c"); t.line([[0, 0], [0, 1]], deep, 0.03); buttons(0.18, 0.84, 5, "#ffe9a8", 0, 0.045); ctx.font = `800 ${Math.round(t.U * 0.46)}px Fredoka, Nunito, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineWidth = t.U * 0.1; ctx.strokeStyle = "#ffd45c"; ctx.strokeText("K", t.X(0.46), t.Y(0.38)); ctx.fillStyle = "#fffaf0"; ctx.fillText("K", t.X(0.46), t.Y(0.38)); t.band(0, 0.06, "#ffd45c"); t.band(0.88, 1, deep); t.band(0.91, 0.94, "#ffd45c"); t.both([[0.4, 0.7], [0.74, 0.64], [0.76, 0.69], [0.42, 0.75]], under); break;
    case "puffer": for (let i = 0; i < 5; i++) { t.band(0.16 + i * 0.17, 0.185 + i * 0.17, deep); t.band(0.06 + i * 0.17, 0.09 + i * 0.17, hi); arm.band(0.14 + i * 0.17, 0.17 + i * 0.17, deep); arm.band(0.05 + i * 0.17, 0.08 + i * 0.17, hi); } t.line([[0, 0], [0, 1]], deep, 0.06); t.stitch([[0, 0], [0, 1]], "#ffe9b8", 0.03); t.box(0.36, 0.28, 0.28, 0.17, pop, 0.05); break;
    case "raincoat": t.line([[0.06, 0], [0.06, 1]], deep, 0.03); for (let i = 0; i < 4; i++) { t.line([[-0.1, 0.2 + i * 0.18], [0.2, 0.2 + i * 0.18]], deep, 0.055); t.box(-0.16, 0.18 + i * 0.18, 0.07, 0.17, "#fff3da", 0.03); } t.both([[0.34, 0.66], [0.82, 0.66], [0.82, 0.73], [0.34, 0.73]], lo); t.band(0.95, 1, lo); cuff(lo); break;
    case "coat": open(0.13, 0.05, under); t.poly([[0, 0.02], [0.07, 0.07], [0.05, 0.34], [0, 0.4], [-0.05, 0.34], [-0.07, 0.07]], acc ?? "#8a3440"); t.both([[0.1, 0], [0.62, 0], [0.56, 0.14], [0.36, 0.2], [0.12, 0.42]], hi); t.lines([[0.12, 0.42], [0.36, 0.2], [0.56, 0.14]], line, 0.02); t.line([[0.03, 0.42], [0.03, 1]], deep, 0.028); for (const s of [-1, 1]) buttons(0.36, 0.68, 3, shade(c, -0.24), s * 0.24, 0.05); t.both([[0.42, 0.7], [0.84, 0.7], [0.84, 0.75], [0.42, 0.75]], lo); cuff(lo, 0.82, 0.88); break;
    case "labcoat": open(0.26, 0.1, under); if (n % 2) t.poly([[0, 0.02], [0.075, 0.07], [0.06, 0.3], [0, 0.36], [-0.06, 0.3], [-0.075, 0.07]], "#b8434f"); t.both([[0.24, 0], [0.62, 0], [0.56, 0.16], [0.4, 0.22], [0.2, 0.44]], "#ffffff"); t.lines([[0.2, 0.44], [0.4, 0.22], [0.56, 0.16]], "rgba(70,60,110,.35)", 0.022); t.line([[0.16, 0.44], [0.12, 1]], "rgba(70,60,110,.3)", 0.022); pocket(0.36, 0.3, 0.32, 0.28, "#ffffff"); t.line([[0.43, 0.26], [0.43, 0.36]], "#3a78d0", 0.045); t.line([[0.53, 0.27], [0.53, 0.36]], "#d8433b", 0.045); for (const s of [-1, 1]) pocket(s > 0 ? 0.36 : -0.76, 0.66, 0.4, 0.34, "#ffffff"); t.lines([[0.42, 0], [0.38, 0.2], [0.3, 0.36]], "#4a5468", 0.045); t.dot(-0.3, 0.385, 0.075, "#aeb7c6"); cuff("#e6e3ee"); break;
    case "suit": { t.poly([[-0.3, 0], [0.3, 0], [0.02, 0.52], [-0.02, 0.52]], under); const tie = acc ?? "#b8434f"; if (p.frame === "fem") neck(0.18, 0.2, skin); else if (n % 3) { t.poly([[-0.08, 0.02], [0.08, 0.02], [0.05, 0.12], [0.1, 0.38], [0, 0.48], [-0.1, 0.38], [-0.05, 0.12]], tie); t.line([[-0.07, 0.2], [0.07, 0.27]], shade(tie, 0.16), 0.03); t.line([[-0.08, 0.3], [0.08, 0.37]], shade(tie, 0.16), 0.03); } else { t.both([[0, 0.1], [0.18, 0.04], [0.18, 0.18]], tie); t.dot(0, 0.11, 0.045, shade(tie, -0.1)); } t.both([[0.3, 0], [0.64, 0], [0.62, 0.17], [0.46, 0.2], [0.52, 0.27], [0.03, 0.56]], hi); t.lines([[0.62, 0.17], [0.46, 0.2], [0.52, 0.27], [0.03, 0.56]], line, 0.022); t.line([[0.02, 0.56], [0.06, 1]], deep, 0.028); buttons(0.63, 0.77, 2, shade(c, -0.22), 0.0, 0.048); t.poly([[0.42, 0.36], [0.68, 0.34], [0.68, 0.38], [0.42, 0.4]], lo); t.poly([[0.46, 0.36], [0.53, 0.28], [0.58, 0.33], [0.64, 0.27], [0.64, 0.35]], tie); t.both([[0.4, 0.74], [0.78, 0.71], [0.78, 0.76], [0.4, 0.79]], lo); cuff(under, 0.95); arm.dot(1.0, 0.86, 0.1, hi); break; }
    case "uniform": t.line([[0, 0.14], [0, 1]], lo, 0.1); collar(hi, 0.17); t.poly([[-0.07, 0.06], [0.07, 0.06], [0.09, 0.62], [0, 0.72], [-0.09, 0.62]], "#15131c"); for (const s of [-1, 1]) pocket(s > 0 ? 0.3 : -0.64, 0.3, 0.34, 0.27, hi); t.poly([[0.38, 0.18], [0.56, 0.18], [0.56, 0.25], [0.47, 0.3], [0.38, 0.25]], acc ?? "#ffd45c"); arm.box(-0.5, 0.16, 1, 0.75, acc ?? "#ffd45c", 0.2); arm.box(-0.32, 0.185, 0.64, 0.46, deep, 0.14); cuff(hi); break;
    case "scrubs": neck(0.24, 0.3, p.accent ? "#ffffff" : skin); t.lines([[0.34, 0], [0.02, 0.26]], hi, 0.07); pocket(0.3, 0.34, 0.36, 0.3, hi); t.lines([[0.42, 0], [0.36, 0.2], [0.24, 0.34]], "#39414f", 0.045); t.dot(-0.24, 0.36, 0.075, "#c3ccd9"); pocket(0.34, 0.7, 0.42, 0.3, hi); pocket(-0.76, 0.7, 0.42, 0.3, hi); short(hi); break;
    case "hivis": { const s = light(c) < 0.4 ? "#d8e04a" : "#f0f3e2"; t.line([[0, 0], [0, 1]], deep, 0.04); for (const q of [0.36, 0.66]) { t.band(q, q + 0.12, s); t.band(q + 0.035, q + 0.085, "#c3c9cf"); } t.both([[0.44, 0], [0.7, 0], [0.7, 0.4], [0.44, 0.4]], s); t.both([[0.52, 0], [0.62, 0], [0.62, 0.4], [0.52, 0.4]], "#c3c9cf"); collar(lo, 0.13); arm.band(0.34, 0.48, s); arm.band(0.385, 0.435, "#c3c9cf"); cuff(lo); break; }
    case "chef": collar(hi, 0.13); t.poly([[-0.42, 0.12], [0.42, 0.12], [0.36, 1], [-0.36, 1]], "#ffffff"); t.lines([[0.42, 0.13], [0.36, 1]], "rgba(70,60,110,.28)", 0.025); for (const s of [-1, 1]) buttons(0.22, 0.6, 3, "#3b3344", s * 0.24, 0.045); t.poly([[-0.28, 0], [0.28, 0], [0.06, 0.15], [-0.06, 0.15]], "#d8433b"); t.poly([[-2, waist + 0.06], [2, waist + 0.06], [2, 1], [-2, 1]], "#e7e2d6"); cuff("#e4e0d8", 0.84); arm.line([[-1.9, 0.83], [1.9, 0.83]], "#d8433b", 0.08); break;
    case "apron": t.fill(under); arm.fill(under); neck(0.12, 0.2, skin); collar(shade(under, 0.05), 0.15); t.poly([[-0.5, 0.24], [0.5, 0.24], [0.72, 0.56], [1.05, 0.62], [1.05, 1], [-1.05, 1], [-1.05, 0.62], [-0.72, 0.56]], c); t.lines([[0.48, 0.24], [0.34, 0]], c, 0.1); t.stitch([[-0.45, 0.275], [0.45, 0.275]], "#ffe9b8"); pocket(-0.36, 0.7, 0.72, 0.36, hi); t.dot(0, 0.42, 0.13, "#ffe9b8"); t.poly([[-0.07, 0.4], [0.07, 0.4], [0.05, 0.46], [-0.05, 0.46]], c); arm.band(0.62, 0.72, shade(under, -0.09)); arm.band(0.72, 1, skin); break;
    case "overalls": { const d = p.legs; t.fill(under); arm.fill(under); neck(0.1, 0.34, skin); t.line([[-0.36, 0], [0, 0.12], [0.36, 0]], shade(under, -0.1), 0.06); for (let i = 0; i < 6; i++) { t.band(0.05 + i * 0.16, 0.075 + i * 0.16, shade(under, -0.055)); arm.band(0.08 + i * 0.16, 0.11 + i * 0.16, shade(under, -0.055)); } t.poly([[-2, 0.6], [-1, 0.56], [-0.58, 0.28], [0.58, 0.28], [1, 0.56], [2, 0.6], [2, 1], [-2, 1]], d); t.lines([[0.52, 0.32], [0.6, 0]], d, 0.17); t.dot(0.5, 0.34, 0.075, "#ffd45c"); t.dot(-0.5, 0.34, 0.075, "#ffd45c"); t.stitch([[-0.53, 0.315], [0.53, 0.315]], "#ffe2a0"); pocket(-0.27, 0.42, 0.54, 0.36, shade(d, 0.05)); t.band(0.76, 0.79, shade(d, -0.08)); cuff(shade(under, -0.1)); break; }
    case "tracksuit": case "jumpsuit": t.line([[0, 0], [0, 1]], "#f4ecd8", 0.045); if (o === "tracksuit") { t.both([[0.82, 0], [1.02, 0], [1.02, 1], [0.82, 1]], under); arm.poly([[0.9, 0], [1.3, 0], [1.3, 1], [0.9, 1]], under); arm.poly([[-0.9, 0], [-1.3, 0], [-1.3, 1], [-0.9, 1]], under); collar(hi, 0.12); t.dot(0.45, 0.32, 0.08, pop); } else { collar(hi, 0.17); pocket(0.28, 0.32, 0.36, 0.26, hi); t.box(-0.68, 0.33, 0.42, 0.17, "#fff7e6", 0.03); ctx.font = `800 ${Math.round(t.U * 0.14)}px Nunito, sans-serif`; ctx.fillStyle = "#3a2b3a"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(String(1000 + n % 8999), t.X(-0.47), t.Y(0.33) + t.U * 0.09); } cuff(lo); break;
    case "dress": neck(0.12, 0.42, skin); t.line([[-0.43, 0], [-0.25, 0.1], [0, 0.14], [0.25, 0.1], [0.43, 0]], hi, 0.07); folds(waist, 12, 0.17); if (n % 3 === 0) for (let i = 0; i < 30; i++) t.dot(-1.9 + (i * 0.618 % 1) * 3.8, 0.2 + (i / 30) * 0.66, 0.055, shade(c, 0.22)); else if (n % 3 === 1) { trims(0.84, 0.05, pop); diamonds(0.7, 0.12, [pop, shade(c, 0.18)], 16); } else { trims(0.78, 0.03, hi); trims(0.86, 0.06, shade(c, 0.17)); for (let i = 0; i < 7; i++) { const x = -1.6 + i * 0.53; for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; t.dot(x + Math.cos(a) * 0.09, 0.66 + Math.sin(a) * 0.09 * t.U / t.H, 0.055, "#fff3dc"); } t.dot(x, 0.66, 0.045, "#ffc845"); } } arm.band(cut.sleeve + 0.02, 1, skin); arm.band(cut.sleeve - 0.08, cut.sleeve + 0.02, hi); break;
    case "abaya": folds(0.42, 9, 0.16); t.line([[0, 0.05], [0, 1]], shade(c, 0.12), 0.05); t.both([[0.05, 0.05], [0.13, 0.05], [0.13, 1], [0.05, 1]], shade(c, 0.05)); for (let i = 0; i < 9; i++) t.dot(0, 0.09 + i * 0.1, 0.035, "#e6c46a"); trims(0.955, 0.02, "#e6c46a"); arm.band(0.9, 0.94, "#e6c46a"); break;
    case "gown": { folds(0.3, 12, 0.15); if (p.hat === "veil") { neck(0.13, 0.42, skin); t.line([[-0.44, 0], [0, 0.15], [0.44, 0]], "#fffdf6", 0.08); for (let i = 0; i < 26; i++) t.dot(-1.9 + i * 0.15, 0.94 + (i % 2) * 0.02, 0.05, "#e8dcc6"); for (let i = 0; i < 14; i++) t.dot(-0.6 + (i % 7) * 0.2, 0.2 + Math.floor(i / 7) * 0.07, 0.025, "#e2c98a"); } else { const s = acc ?? "#e0b04a"; t.poly([[-0.26, 0], [0.26, 0], [0, 0.17]], under); t.both([[0.24, 0], [0.56, 0], [0.46, 0.95], [0.16, 0.95]], s); t.lines([[0.3, 0], [0.2, 0.93]], shade(s, 0.13), 0.03); t.both([[0.24, 0.62], [0.38, 0.62], [0.37, 0.7], [0.23, 0.7]], shade(s, 0.2)); t.line([[0, 0.17], [0, 1]], deep, 0.03); } cuff(hi, 0.88); break; }
    case "robe": case "cape": { folds(0.5, 9, 0.13); neck(0.09, 0.3, skin); const tr = p.trim ?? shade(c, bright ? -0.2 : 0.2); t.poly([[-0.34, 0], [-0.2, 0], [0.12, 0.42], [-0.02, 0.46]], tr); t.poly([[0.34, 0], [0.2, 0], [-0.04, 0.3], [0.05, 0.42]], shade(tr, -0.05)); trims(0.93, 0.045, tr); if (p.trim) { diamonds(0.83, 0.075, [tr, shade(c, -0.12)], 18); trims(0.815, 0.012, tr); } else { for (let i = 0; i < 5; i++) { const x = -1.6 + i * 0.8; t.poly([[x, 0.56], [x + 0.1, 0.56], [x + 0.13, 0.93], [x, 0.93]], shade(c, -0.05)); } } arm.band(0.86, 1, tr); arm.band(0.8, 0.83, tr); break; }
    case "tunic": { const tr = acc ?? shade(c, -0.2); neck(0.24, 0.16, skin); t.lines([[0.17, 0], [0.02, 0.25]], tr, 0.07); t.line([[-0.08, 0.12], [0.08, 0.17]], "#7a5232", 0.025); t.line([[0.08, 0.12], [-0.08, 0.17]], "#7a5232", 0.025); trims(0.9, 0.05, tr); diamonds(0.79, 0.09, [tr, shade(c, 0.1)], 16); folds(waist, 8, 0.1); arm.band(cut.sleeve + 0.02, 1, skin); arm.band(cut.sleeve - 0.08, cut.sleeve + 0.02, tr); break; }
    case "armour": { const m = "#cfa84e", ml = "#ecd083", md = "#94732e"; t.poly([[-2, 0], [2, 0], [2, waist], [-2, waist]], m); for (let i = 0; i < 3; i++) t.band(0.3 + i * 0.12, 0.32 + i * 0.12, md); t.both([[0.04, 0.05], [0.62, 0.05], [0.56, 0.26], [0.06, 0.28]], ml); t.lines([[0.04, 0.29], [0.56, 0.27]], md, 0.04); t.dot(0, 0.18, 0.09, "#c8362f"); t.poly([[-2, waist], [2, waist], [2, 1], [-2, 1]], c); for (let i = 0; i < 12; i++) { const x = -1.9 + i * 0.33; t.poly([[x, waist], [x + 0.24, waist], [x + 0.24, 0.93], [x, 0.93]], "#7a4a28"); t.dot(x + 0.12, 0.88, 0.05, ml); t.dot(x + 0.12, waist + 0.14, 0.035, ml); } arm.band(cut.sleeve + 0.02, 1, skin); arm.band(0.7, 0.9, "#7a4a28"); arm.band(0.74, 0.76, m); arm.band(0.84, 0.86, m); break; }
    case "spacesuit": for (const q of [0.22, 0.86]) t.band(q, q + 0.04, shade(c, -0.12)); t.both([[0.8, 0], [0.98, 0], [0.98, 1], [0.8, 1]], acc ?? "#c0392b"); t.box(-0.7, 0.24, 0.26, 0.2, "#2b5fd9", 0.03); for (const q of [0.18, 0.5, 0.84]) arm.band(q, q + 0.05, shade(c, -0.13)); arm.band(0.26, 0.36, acc ?? "#c0392b"); break;
  }

  // Legs: trousers, shorts, tights or bare.
  const barelegs = p.shorts || ["robe", "tunic", "armour"].includes(o), L = p.legs, sock = light(p.shoe) > 0.6 ? "#ffffff" : shade(p.shoe, 0.2);
  leg.fill(barelegs ? skin : ["dress", "skirt"].includes(o) ? (n % 2 ? mix(skin, "#fff0e6", 0.25) : skin) : L);
  if (barelegs) { if (!p.sandals && !["robe"].includes(o)) { leg.band(0.6, 1, sock); if (o === "jersey") { leg.band(0.45, 1, c); leg.band(0.5, 0.58, "#fff7e3"); } } if (o === "armour") { for (let i = 0; i < 3; i++) leg.band(0.5 + i * 0.16, 0.56 + i * 0.16, "#7a4a28"); } }
  else if (["dress", "skirt"].includes(o)) { leg.band(0.7, 1, "#fff8ee"); leg.band(0.7, 0.75, shade(c, 0.05)); }
  else {
    const jean = new THREE.Color(L).getHSL({ h: 0, s: 0, l: 0 }), blue = jean.h > 0.52 && jean.h < 0.66 && jean.s > 0.12 && o !== "suit" && o !== "uniform" && o !== "scrubs";
    if (p.pants === "cargo" && !["suit", "uniform", "hivis", "scrubs", "tracksuit"].includes(o)) { leg.both([[0.62, 0.34], [1.34, 0.34], [1.34, 0.72], [0.62, 0.72]], shade(L, -0.05)); leg.both([[0.58, 0.3], [1.38, 0.3], [1.38, 0.42], [0.58, 0.42]], shade(L, 0.07)); leg.lines([[0.98, 0.37], [0.98, 0.38]], "#e9dcbf", 0.09); leg.band(0.88, 1, shade(L, -0.09)); }
    else if (p.pants === "chinos" && !["suit", "uniform", "hivis", "scrubs", "tracksuit"].includes(o)) { leg.line([[0, 0], [0, 1]], shade(L, 0.12), 0.05); leg.band(0.83, 0.86, shade(L, -0.12)); leg.band(0.86, 1, shade(L, 0.17)); }
    else if (blue) { leg.lines([[1.0, 0], [1.0, 1]], shade(L, -0.1), 0.06); leg.stitch([[0.88, 0], [0.88, 1]], "#e0a860", 0.05); leg.glow(0, 0.5, 0.9, shade(L, 0.2), 0.5); leg.band(0.86, 1, shade(L, 0.13)); }
    else if (o === "tracksuit") leg.both([[0.75, 0], [1.2, 0], [1.2, 1], [0.75, 1]], under);
    else if (["suit", "uniform"].includes(o)) leg.line([[0, 0], [0, 1]], shade(L, 0.08), 0.06);
    else if (o === "hivis") { leg.band(0.52, 0.72, "#e4ea6a"); leg.band(0.58, 0.66, "#c3c9cf"); }
    else leg.band(0.9, 1, shade(L, -0.07));
  }
  t.light(0.2, 0.26, 0.15); arm.light(0.16, 0.12, 0.13); leg.light(0.02, 0.22, 0.14);
}

export function paintPerson(p: PersonSpec, N = 384): HTMLCanvasElement {
  const canvas = document.createElement("canvas"); canvas.width = canvas.height = N;
  const ctx = canvas.getContext("2d", { willReadFrequently: false })!; ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, N, N);
  const region = (r: keyof typeof ATLAS, f: (b: Brush) => void) => { const [x0, y0, x1, y1] = ATLAS[r]; ctx.save(); ctx.beginPath(); ctx.rect(x0 * N, y0 * N, (x1 - x0) * N, (y1 - y0) * N); ctx.clip(); f(brush(ctx, N, r)); ctx.restore(); };
  region("head", (b) => paintFace(b, p));
  // Three brushes at once would clip each other, so each garment part is painted in its own pass.
  for (const r of ["torso", "arm", "leg"] as const) region(r, () => paintClothes(ctx, brush(ctx, N, "torso"), brush(ctx, N, "arm"), brush(ctx, N, "leg"), p));
  region("hair", (b) => { b.fill("#ffffff"); for (let i = 0; i < 12; i++) { const x = b.L + (i + 0.5) / 12 * b.W; ctx.strokeStyle = i % 3 ? "rgba(30,8,40,.13)" : "rgba(30,8,40,.24)"; ctx.lineWidth = b.W / 40; ctx.beginPath(); ctx.moveTo(x, b.T); ctx.lineTo(x + b.W * 0.02, b.T + b.H); ctx.stroke(); } const g = ctx.createLinearGradient(0, b.T, 0, b.T + b.H); g.addColorStop(0.55, "rgba(40,12,50,0)"); g.addColorStop(1, "rgba(40,12,50,.24)"); ctx.fillStyle = g; ctx.fillRect(b.L, b.T, b.W, b.H); });
  return canvas;
}

// People who look the same share one painting; it is freed when the last of them leaves.
const shelf = new Map<string, { texture: THREE.CanvasTexture; users: number }>();
export function personTexture(p: PersonSpec, size: number): { texture: THREE.CanvasTexture; release: () => void } {
  const key = size + JSON.stringify(p); let item = shelf.get(key);
  if (!item) { const texture = new THREE.CanvasTexture(paintPerson(p, size)); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 4; texture.name = "kairos person"; item = { texture, users: 0 }; shelf.set(key, item); }
  item.users++; let held = true;
  return { texture: item.texture, release() { if (!held) return; held = false; if (--item!.users <= 0) { shelf.delete(key); item!.texture.dispose(); } } };
}
