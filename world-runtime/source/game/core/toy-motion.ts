/**
 * How a Kairos person moves on top of the walk and run clips: bounce, waddle, squash and
 * stretch, little habits while standing still, and the moves players can choose.
 * Pure numbers, so it can be tested. Angles are radians; distances are fractions of height.
 */
export interface Motion {
  /** Up, side-to-side roll, forward lean, turn. */
  y: number; roll: number; lean: number; twist: number;
  /** Height scale; width follows so volume stays the same. */
  stretch: number;
  head: [number, number, number]; armR: [number, number, number]; armL: [number, number, number]; elbowR: number; elbowL: number; legR: number; legL: number;
}
export const STILL: Motion = { y: 0, roll: 0, lean: 0, twist: 0, stretch: 1, head: [0, 0, 0], armR: [0, 0, 0], armL: [0, 0, 0], elbowR: 0, elbowL: 0, legR: 0, legL: 0 };
const still = (): Motion => ({ ...STILL, head: [0, 0, 0], armR: [0, 0, 0], armL: [0, 0, 0] });
const { sin, cos, abs, PI } = Math;
const hump = (t: number, a: number, b: number) => (t <= a || t >= b ? 0 : sin(((t - a) / (b - a)) * PI));
const smooth = (t: number, a: number, b: number) => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); };

/** The moves in the wheel, with how long each lasts (seconds) and what floats up while it plays. */
export const MOVES = [
  { id: "wave", name: "Wave", secs: 2.6, fx: null }, { id: "dance", name: "Dance", secs: 8, fx: "note" },
  { id: "clap", name: "Clap", secs: 3.2, fx: "spark" }, { id: "cheer", name: "Cheer", secs: 2.8, fx: "star" },
  { id: "spin", name: "Spin", secs: 1.5, fx: "star" }, { id: "bow", name: "Bow", secs: 2, fx: null },
  { id: "love", name: "Send love", secs: 2.6, fx: "heart" }, { id: "worship", name: "Worship", secs: 6, fx: "spark" },
  { id: "laugh", name: "Laugh", secs: 2.8, fx: null }, { id: "point", name: "Point", secs: 2.4, fx: null },
  { id: "salute", name: "Salute", secs: 2.2, fx: null }, { id: "shrug", name: "Shrug", secs: 1.9, fx: null },
  { id: "sway", name: "Sway", secs: 8, fx: "note" }, { id: "shuffle", name: "Two-step", secs: 8, fx: "note" },
  { id: "highfive", name: "High five", secs: 1.5, fx: "star" }, { id: "jog", name: "Jog", secs: 6, fx: null },
  { id: "leap", name: "Leap", secs: 3.2, fx: "star" }, { id: "pray", name: "Pray", secs: 6, fx: "spark" },
] as const;
export type MoveId = (typeof MOVES)[number]["id"];

/** Walking and running: `phase` goes once round (2π) for every two steps. */
export function stride(phase: number, run: boolean, turn = 0): Motion {
  const m = still(), k = run ? 1 : 0.6, step = abs(sin(phase));
  m.y = step * 0.042 * k; m.roll = sin(phase) * 0.075 * k - Math.max(-0.16, Math.min(0.16, turn * 0.045)); m.lean = run ? 0.16 : 0.035;
  m.twist = sin(phase) * 0.1 * k; m.stretch = 1 + (step - 0.5) * 0.07 * k;
  // The heavy head follows a beat behind the body.
  m.head = [-m.lean * 0.7 + cos(phase * 2 - 0.9) * 0.05 * k, -m.twist * 0.8, -m.roll * 0.9 + sin(phase - 0.7) * 0.045 * k];
  return m;
}

/** Standing still: breathing, and every so often a small habit. Each person keeps their own rhythm. */
export function idle(time: number, seed: number): Motion {
  const m = still(), t = time + seed * 7.3, breath = sin(t * 2.1);
  m.stretch = 1 + breath * 0.011; m.head = [breath * 0.014, sin(t * 0.6) * 0.09, sin(t * 0.9) * 0.02]; m.roll = sin(t * 0.7) * 0.014; m.armR = [0, 0, breath * 0.03]; m.armL = [0, 0, -breath * 0.03];
  const every = 6.5, n = Math.floor(t / every), at = t - n * every, pick = abs(Math.floor(sin((n + 1) * 12.9898 + seed * 78.233) * 43758.5453)) % 6;
  if (pick === 0) { const l = hump(at, 0.4, 1.7), r = hump(at, 1.6, 3); m.head[1] += (l - r) * 0.62; m.twist += (l - r) * 0.12; }
  else if (pick === 1) { const up = smooth(at, 0.3, 0.9) - smooth(at, 1.8, 2.4); m.armR[2] += up * 2.15; m.armL[2] -= up * 2.15; m.stretch += up * 0.05; m.head[0] -= up * 0.16; }
  else if (pick === 2) { const h = hump(at, 0.4, 0.75) + hump(at, 0.85, 1.2); m.y += h * 0.055; m.stretch += h * 0.05 - hump(at, 1.18, 1.4) * 0.07; }
  else if (pick === 3) { const k = smooth(at, 0.3, 0.7) - smooth(at, 2.6, 3); m.legR -= k * 0.16 * abs(sin(at * 7)); m.head[2] += k * 0.09; m.roll += k * 0.03; }
  else if (pick === 4) { const k = smooth(at, 0.3, 0.7) - smooth(at, 1.9, 2.4); m.armR[0] -= k * 0.5; m.armR[2] += k * 2.3; m.elbowR -= k * (0.7 + sin(at * 16) * 0.12); m.head[2] -= k * 0.13; }
  return m;
}

/** Springing back after a landing or a knock: 0 at the start, settled after half a second. */
export const spring = (since: number, power = 0.17) => (since < 0 || since > 0.8 ? 0 : -power * Math.exp(-6.5 * since) * cos(since * 19));

/** The moves people choose, and the ones the game plays for them. */
export function move(id: string, t: number): Motion | null {
  const m = still();
  if (id === "dance") {
    const b = t * 2 * PI * 1.05, side = sin(b / 2) > 0 ? 1 : -1, beat = abs(sin(b)), up = Math.floor(t / 1.9) % 2;
    m.y = beat * 0.05; m.stretch = 1 + (beat - 0.5) * 0.09; m.roll = sin(b / 2) * 0.15; m.twist = sin(b / 2) * 0.32; m.head = [beat * 0.12, -m.twist * 0.6, -m.roll * 0.7];
    m.legR = side > 0 ? -beat * 0.5 : 0; m.legL = side < 0 ? -beat * 0.5 : 0;
    if (up) { m.armR = [-0.3, 0, 2.1 + sin(b) * 0.35]; m.armL = [-0.3, 0, -2.1 + sin(b) * 0.35]; } else { m.armR = [-0.9 + sin(b / 2) * 0.5, 0, 0.45]; m.armL = [-0.9 - sin(b / 2) * 0.5, 0, -0.45]; m.elbowR = m.elbowL = -0.9; }
  } else if (id === "clap") { const c = abs(sin(t * 9)); m.armR = [-1.25, 0, 0.34 * c - 0.42]; m.armL = [-1.25, 0, -0.34 * c + 0.42]; m.elbowR = m.elbowL = -0.32; m.y = c * 0.012; m.stretch = 1 + (c - 0.5) * 0.03; m.head = [0.05 + c * 0.04, 0, sin(t * 4.5) * 0.06]; }
  else if (id === "cheer") { const j = abs(sin(t * 5.6)); m.y = j * 0.12; m.stretch = 1 + (j - 0.45) * 0.13; m.armR = [0, 0, 2.35 + sin(t * 11) * 0.18]; m.armL = [0, 0, -2.35 - sin(t * 11 + 1) * 0.18]; m.head = [-0.12, 0, sin(t * 5.6) * 0.07]; m.legR = -j * 0.28; m.legL = -j * 0.28; }
  else if (id === "spin") { const k = smooth(t, 0.12, 1.15); m.twist = k * PI * 4; m.y = hump(t, 0.1, 1.15) * 0.1; const wide = hump(t, 0.05, 1.3); m.armR = [0, 0, 0.3 + wide * 1.15]; m.armL = [0, 0, -0.3 - wide * 1.15]; m.stretch = 1 + wide * 0.05 + spring(t - 1.15, 0.12); }
  else if (id === "bow") { const k = smooth(t, 0.1, 0.55) - smooth(t, 1.3, 1.8); m.lean = k * 0.42; m.head = [k * 0.26, 0, 0]; m.armR = [-0.5 * k, 0, 0.3 - 0.62 * k]; m.elbowR = -1.3 * k; m.armL = [0.5 * k, 0, -0.3]; m.stretch = 1 - k * 0.03; }
  else if (id === "love") { const k = smooth(t, 0, 0.35), b = 1 + sin(t * 8) * 0.05; m.armR = [-0.95 * k, 0, -0.42 * k]; m.armL = [-0.95 * k, 0, 0.42 * k]; m.elbowR = m.elbowL = -1.15 * k; m.stretch = b; m.roll = sin(t * 3) * 0.07; m.head = [0.04, 0, sin(t * 3 + 0.5) * 0.14]; }
  else if (id === "wave") { const k = smooth(t, 0, 0.25); m.armR = [0, 0, (2.3 + sin(t * 9) * 0.32) * k]; m.elbowR = 0; m.armL = [0, 0, -0.25]; m.roll = -0.05 * k; m.head = [0, 0, 0.1 * k + sin(t * 4.5) * 0.03]; m.y = hump(t, 0, 0.3) * 0.05; m.stretch = 1 + hump(t, 0, 0.35) * 0.05; }
  else if (id === "laugh") { const k = smooth(t, 0, 0.3) - smooth(t, 2.4, 2.8), s = sin(t * 17); m.lean = k * (0.14 + 0.05 * sin(t * 3)); m.y = k * abs(s) * 0.014; m.stretch = 1 + k * s * 0.018; m.head = [-k * 0.28 + s * 0.03, 0, sin(t * 4) * 0.06]; m.armR = [-0.75 * k, 0, -0.32 * k]; m.armL = [-0.75 * k, 0, 0.32 * k]; m.elbowR = m.elbowL = -1.25 * k; }
  else if (id === "point") { const k = smooth(t, 0, 0.2) - smooth(t, 2, 2.4); m.armR = [-1.5 * k, 0, 0.06]; m.armL = [0, 0, -0.35 - 0.2 * k]; m.twist = k * 0.22; m.lean = k * 0.07; m.legL = -0.16 * k; m.head = [0, -0.1 * k, 0.05 * k]; m.y = hump(t, 0, 0.3) * 0.03; }
  else if (id === "salute") { const k = smooth(t, 0.1, 0.3) - smooth(t, 1.7, 2); m.armR = [-0.55 * k, 0, 1.75 * k]; m.elbowR = -1.5 * k; m.armL = [0, 0, -0.08]; m.stretch = 1 + k * 0.035; m.head = [-0.05 * k, 0, 0]; }
  else if (id === "shrug") { const k = smooth(t, 0, 0.25) - smooth(t, 1.4, 1.8); m.armR = [-0.5 * k, 0, 0.3 + 0.75 * k]; m.armL = [-0.5 * k, 0, -0.3 - 0.75 * k]; m.elbowR = m.elbowL = -0.9 * k; m.y = k * 0.012; m.stretch = 1 + k * 0.02; m.head = [0.04, 0, 0.24 * k]; }
  else if (id === "sway") { const b = sin(t * 2.6); m.roll = b * 0.13; m.y = abs(b) * 0.012; m.head = [-0.1, 0, -b * 0.09]; m.armR = [-0.25, 0, 2.25 + b * 0.28]; m.armL = [-0.25, 0, -2.25 + b * 0.28]; m.legR = b > 0 ? -b * 0.12 : 0; m.legL = b < 0 ? b * 0.12 : 0; }
  else if (id === "shuffle") { const b = t * 6.6, s = sin(b / 2), beat = abs(sin(b)); m.twist = s * 0.18; m.roll = s * 0.09; m.y = beat * 0.028; m.stretch = 1 + (beat - 0.5) * 0.06; m.legR = s > 0 ? -s * 0.75 : s * -0.25; m.legL = s < 0 ? s * 0.75 : s * 0.25; m.armR = [-0.85 - s * 0.7, 0, 0.35]; m.armL = [-0.85 + s * 0.7, 0, -0.35]; m.elbowR = m.elbowL = -1.15; m.head = [beat * 0.1, s * 0.12, -m.roll]; }
  else if (id === "leap") { const c = (t % 1.05) / 1.05, j = hump(c, 0.18, 0.86); m.y = j * 0.19; m.stretch = 1 + j * 0.09 - hump(c, 0.02, 0.2) * 0.14 - hump(c, 0.84, 1) * 0.12; m.armR = [0, 0, 0.35 + j * 2]; m.armL = [0, 0, -0.35 - j * 2]; m.legR = -j * 0.6; m.legL = j * 0.5; m.head = [-j * 0.16, 0, 0]; }
  // ── Acting, for the films ──
  else if (id === "sling") { const k = smooth(t, 0, 0.3), let_go = smooth(t, 1.7, 1.85), w = t * (5 + Math.min(t, 1.7) * 6); m.armR = [-0.5 * k - let_go * 1.1 + cos(w) * 0.4 * (1 - let_go), 0, (2.5 + sin(w) * 0.35) * (1 - let_go) + 0.2 * let_go]; m.elbowR = -0.5 * (1 - let_go); m.armL = [-1.1 * k * (1 - let_go), 0, -0.3]; m.twist = -0.55 * k + 1.05 * let_go; m.lean = 0.05 + 0.26 * let_go; m.legL = -0.4 * let_go; m.y = 0.012 * abs(sin(w)); }
  else if (id === "throw") { const c = t % 1.6, a = smooth(c, 0, 0.45), b = smooth(c, 0.5, 0.68), k = 1 - smooth(c, 1.1, 1.5); m.armR = [(0.9 * a - 2.2 * b) * k, 0, (1.7 * a - 1.3 * b) * k + 0.2]; m.twist = (-0.5 * a + 0.9 * b) * k; m.lean = 0.2 * b * k; m.legL = -0.3 * b * k; }
  else if (id === "give") { const k = smooth(t, 0, 0.35); m.armR = [-1.25 * k, 0, 0.02]; m.elbowR = -0.18; m.armL = [-0.5 * k, 0, -0.1]; m.elbowL = -0.7 * k; m.lean = 0.09 * k; m.head = [0.05, 0, sin(t * 2) * 0.04]; }
  else if (id === "reach") { const k = smooth(t, 0, 0.4); m.armR = [-1.5 * k, 0, 0.05]; m.armL = [0.2 * k, 0, -0.25]; m.lean = 0.22 * k; m.legL = -0.25 * k; m.head = [-0.08, 0, 0]; }
  else if (id === "cry") { const s = sin(t * 9); m.armR = [-1.05, 0, -0.36]; m.armL = [-1.05, 0, 0.36]; m.elbowR = m.elbowL = -1.75; m.lean = 0.13; m.head = [0.34, 0, sin(t * 1.3) * 0.05]; m.stretch = 0.985 + s * 0.008; m.y = s * 0.003; }
  else if (id === "sad") { m.armR = [0.02, 0, 0.12]; m.armL = [0.02, 0, -0.12]; m.lean = 0.1; m.head = [0.38, sin(t * 0.5) * 0.12, 0.05]; m.stretch = 0.975 + sin(t * 1.2) * 0.006; }
  else if (id === "angry") { const s = sin(t * 13); m.armR = [-1.5 + s * 0.16, 0, 0.32]; m.elbowR = -1.25; m.armL = [0.15, 0, -0.42]; m.elbowL = -0.4; m.lean = 0.12; m.head = [0.05, s * 0.03, 0]; m.y = abs(sin(t * 6.5)) * 0.012; }
  else if (id === "phone") { const k = smooth(t, 0, 0.3); m.armR = [-0.85 * k, 0, -0.12]; m.elbowR = -1.25 * k; m.armL = [-0.45 * k, 0, 0.12]; m.elbowL = -1.35 * k; m.head = [0.34 * k, 0, sin(t * 0.8) * 0.04]; }
  else if (id === "type") { const s = sin(t * 15); m.armR = [-0.8 + s * 0.05, 0, -0.05]; m.armL = [-0.8 - s * 0.05, 0, 0.05]; m.elbowR = m.elbowL = -0.75; m.head = [0.16, 0, 0]; }
  else if (id === "drink") { const c = smooth(t % 1.8, 0.1, 0.5) - smooth(t % 1.8, 1.2, 1.6); m.armR = [-0.55 - c * 0.75, 0, -0.22]; m.elbowR = -1.05 - c * 0.85; m.armL = [0, 0, -0.2]; m.head = [0.06 - c * 0.36, 0, 0]; m.lean = -c * 0.06; m.stretch = 1 + c * 0.015; }
  else if (id === "open") { const k = smooth(t, 0, 0.22), p = smooth(t, 0.25, 0.6), b = smooth(t, 0.75, 1); m.armR = [(-1.35 - p * 0.12) * k * (1 - b), 0, (0.02 - p * 0.3) * k]; m.elbowR = (-0.35 + p * 0.3) * k * (1 - b); m.lean = (0.05 + p * 0.13) * k * (1 - b); m.twist = p * 0.28 * (1 - b); m.legL = -p * 0.3 * (1 - b); m.head = [0.1 * k * (1 - b), 0, 0]; }
  else if (id === "pickup") { const d = smooth(t, 0, 0.45) - smooth(t, 0.75, 1.25); m.lean = d * 0.95; m.armR = [-0.9 * d - 0.55 * smooth(t, 0.9, 1.3), 0, 0]; m.armL = [-0.75 * d, 0, 0]; m.elbowR = -0.9 * smooth(t, 0.9, 1.3); m.legR = -d * 0.18; m.legL = d * 0.12; m.head = [d * 0.2, 0, 0]; m.stretch = 1 - d * 0.05; }
  else if (id === "highfive") { const k = smooth(t, 0, 0.3), s = hump(t, 0.35, 0.6); m.armR = [-0.5 - s * 0.7, 0, 2.2 * k * (1 - smooth(t, 0.9, 1.3))]; m.y = s * 0.09; m.lean = s * 0.12; m.stretch = 1 + s * 0.06; m.armL = [0, 0, -0.35]; }
  else if (id === "fish") { const c = t % 6, cast = smooth(c, 0, 0.5) - smooth(c, 0.5, 0.72), tug = hump(c, 4.2, 5.4); m.armR = [-0.85 - cast * 1.3 - tug * 0.6 + sin(t * 3) * 0.02, 0, -0.05]; m.armL = [-0.8 - tug * 0.5, 0, 0.18]; m.elbowR = m.elbowL = -0.65; m.lean = -cast * 0.12 - tug * 0.2; m.head = [0.08, sin(t * 0.7) * 0.12, 0]; m.y = tug * abs(sin(t * 14)) * 0.012; }
  else if (id === "stir") { const a = t * 5.4; m.armR = [-0.85 + cos(a) * 0.12, 0, sin(a) * 0.16]; m.elbowR = -0.75; m.armL = [-0.7, 0, 0.1]; m.elbowL = -0.95; m.head = [0.24, sin(a) * 0.05, 0]; m.roll = sin(a) * 0.025; }
  else if (id === "strum") { const s = sin(t * 8); m.armR = [-0.55 + s * 0.16, 0, -0.3]; m.elbowR = -1.05; m.armL = [-0.75, 0, -0.35]; m.elbowL = -1; m.roll = sin(t * 2.6) * 0.07; m.head = [0.12, sin(t * 1.3) * 0.2, sin(t * 2.6) * 0.08]; m.y = abs(sin(t * 4)) * 0.01; }
  else if (id === "paint") { const a = sin(t * 3.4); m.armR = [-1.25 + a * 0.24, 0, sin(t * 2.1) * 0.22]; m.elbowR = -0.4; m.armL = [-0.6, 0, 0.1]; m.elbowL = -1; m.head = [-0.02, 0, (Math.floor(t / 2.2) % 2 ? 1 : -1) * 0.14]; }
  else if (id === "plant" || id === "fix") { const a = abs(sin(t * (id === "fix" ? 7 : 4))); m.lean = 0.62; m.armR = [-0.95 - a * 0.4, 0, 0]; m.elbowR = -0.35 - a * 0.3; m.armL = [-0.85, 0, 0.12]; m.elbowL = -0.3; m.legR = -0.3; m.legL = 0.2; m.head = [0.12, 0, 0]; m.stretch = 0.95; }
  else if (id === "lift") { const c = (1 - cos(t * 2.6)) / 2; m.armR = [-0.35, 0, 0.12]; m.elbowR = -0.2 - c * 1.9; m.armL = [0, 0, -0.32]; m.lean = -c * 0.05; m.stretch = 1 + c * 0.025; m.head = [0.05 - c * 0.12, 0.15 * c, 0]; }
  else if (id === "jog") { const p = t * 9, s = sin(p); m.y = abs(cos(p)) * 0.06; m.legR = -s * 0.85; m.legL = s * 0.85; m.armR = [s * 0.8, 0, 0.15]; m.armL = [-s * 0.8, 0, -0.15]; m.elbowR = m.elbowL = -1.3; m.lean = 0.1; m.twist = s * 0.09; m.stretch = 1 + (abs(cos(p)) - 0.5) * 0.05; }
  else if (id === "swim") { const p = t * 3.6; m.lean = 1.1; m.armR = [-1.6 + cos(p) * 1.5, 0, 0.25 + sin(p) * 0.4]; m.armL = [-1.6 - cos(p) * 1.5, 0, -0.25 - sin(p) * 0.4]; m.legR = sin(t * 12) * 0.28; m.legL = -sin(t * 12) * 0.28; m.y = 0.2 + sin(p * 2) * 0.03; m.roll = sin(p) * 0.16; m.head = [-0.7, 0, 0]; }
  else if (id === "photo") { const k = smooth(t, 0, 0.35), snap = hump(t % 2, 1.2, 1.35); m.armR = [-1.12 * k, 0, -0.16]; m.armL = [-1.12 * k, 0, 0.16]; m.elbowR = m.elbowL = -1.1 * k; m.head = [0.02 + snap * 0.06, 0, sin(t * 1.4) * 0.08]; m.legL = -0.22 * k; m.lean = 0.08 * k; }
  else if (id === "yawn") { const k = smooth(t, 0.1, 0.8) - smooth(t, 2.2, 2.8); m.armR = [-0.2 * k, 0, 2.3 * k]; m.armL = [-0.2 * k, 0, -2.3 * k]; m.elbowR = m.elbowL = -0.7 * k; m.head = [-0.3 * k, 0, 0]; m.stretch = 1 + k * 0.06; m.lean = -k * 0.07; }
  else if (id === "sweep") { const s = sin(t * 3.4); m.armR = [-0.7, 0, -0.1 + s * 0.3]; m.armL = [-0.95, 0, 0.2 + s * 0.3]; m.elbowR = m.elbowL = -0.5; m.twist = s * 0.28; m.lean = 0.2; m.head = [0.25, 0, 0]; }
  else if (id === "eat") { const c = abs(sin(t * 2.2)); m.armR = [-0.65 - c * 0.35, 0, -0.2]; m.elbowR = -1.1 - c * 0.75; m.armL = [-0.6, 0, 0]; m.elbowL = -0.9; m.head = [0.14 - c * 0.08, 0, 0]; }
  else if (id === "hug") { const k = smooth(t, 0, 0.4); m.armR = [-1.35 * k, 0, -0.28 * k]; m.armL = [-1.35 * k, 0, 0.28 * k]; m.elbowR = m.elbowL = -0.55 * k; m.lean = 0.14 * k; m.head = [0.02, 0, 0.24 * k]; m.roll = sin(t * 1.8) * 0.03; }
  else if (id === "shove") { const c = t % 1.4, k = smooth(c, 0, 0.12) - smooth(c, 0.35, 0.8); m.armR = [-0.6 - 0.95 * k, 0, 0.05]; m.armL = [-0.6 - 0.95 * k, 0, -0.05]; m.elbowR = m.elbowL = -1.1 * (1 - k); m.lean = 0.05 + 0.26 * k; m.legL = -0.4 * k; }
  else if (id === "stagger") { const f = Math.exp(-t * 0.6); m.roll = sin(t * 4) * 0.2 * f; m.lean = -0.13 * f + sin(t * 3) * 0.06; m.armR = [-0.3, 0, 0.9 * f + 0.3]; m.armL = [0.3, 0, -0.9 * f - 0.3]; m.head = [-0.2 * f, sin(t * 5) * 0.2 * f, 0]; m.legR = sin(t * 4) * 0.25 * f; }
  else if (id === "roar") { const k = smooth(t, 0, 0.35), s = sin(t * 21); m.armR = [-0.35 * k, 0, 1.75 * k + s * 0.03]; m.armL = [-0.2 * k, 0, -1.75 * k - s * 0.03]; m.elbowR = m.elbowL = -0.45 * k; m.lean = -0.1 * k; m.head = [-0.26 * k, sin(t * 2) * 0.12, 0]; m.stretch = 1 + 0.045 * k + s * 0.005; }
  else if (id === "taunt") { const s = abs(sin(t * 7)); m.armR = [-0.2, 0, 0.75]; m.armL = [-0.85, 0, -0.1]; m.elbowL = -0.95; m.head = [-0.2 - s * 0.05, sin(t * 1.6) * 0.18, 0]; m.lean = -0.07; m.stretch = 1 + s * 0.02; }
  else if (id === "carry") { m.armR = [-1.05, 0, -0.1]; m.armL = [-1.05, 0, 0.1]; m.elbowR = m.elbowL = -0.55; m.lean = -0.05; m.head = [0.16, 0, sin(t * 1.5) * 0.06]; m.roll = sin(t * 1.5) * 0.03; }
  else if (id === "dread") { const s = sin(t * 19); m.armR = [-0.9, 0, -0.18]; m.armL = [-0.9, 0, 0.18]; m.elbowR = m.elbowL = -1.6; m.lean = -0.06; m.head = [0.05, sin(t * 1.7) * 0.24, 0]; m.roll = s * 0.007; m.stretch = 0.965; }
  else if (id === "topple") { // Sways, buckles, and falls forward on his face.
    const sway = smooth(t, 0, 0.6), k = Math.max(0, Math.min(1, (t - 1.1) / 0.75)), fall = k * k; m.roll = sin(t * 5) * 0.09 * sway * (1 - fall); m.lean = -0.1 * sway * (1 - fall) + fall * 1.5; m.armR = [-0.2 - fall * 1.6, 0, 0.7 * sway]; m.armL = [-0.2 - fall * 1.6, 0, -0.7 * sway]; m.head = [-0.15 * sway * (1 - fall), 0, 0]; m.y = fall * 0.07 + hump(t, 1.85, 2.15) * 0.02; }
  else return null;
  return m;
}
/** Moves that hold the whole body, so the arms and legs leave the walking clip. */
export const isMove = (mode: string) => ["dance", "clap", "cheer", "celebrate", "spin", "bow", "love", "wave", "laugh", "point", "salute", "shrug", "sway", "shuffle", "leap", "sling", "throw", "give", "reach", "cry", "sad", "angry", "phone", "type", "eat", "hug", "shove", "stagger", "roar", "taunt", "carry", "dread", "topple", "drink", "open", "pickup", "highfive", "fish", "stir", "strum", "paint", "plant", "fix", "lift", "jog", "swim", "photo", "yawn", "sweep"].includes(mode);
/** What floats up in each mode, how many a second. */
export const EMITS: Record<string, { shape: "star" | "heart" | "note" | "spark" | "zed" | "dot"; rate: number }> = {
  eat: { shape: "heart", rate: 0.5 }, "sit-eat": { shape: "heart", rate: 0.5 }, strum: { shape: "note", rate: 2.2 }, photo: { shape: "star", rate: 0.6 }, yawn: { shape: "zed", rate: 0.9 }, stir: { shape: "dot", rate: 1.2 }, highfive: { shape: "star", rate: 4 },
  dance: { shape: "note", rate: 2.6 }, clap: { shape: "spark", rate: 4 }, cheer: { shape: "star", rate: 5 }, celebrate: { shape: "star", rate: 5 }, spin: { shape: "star", rate: 7 }, love: { shape: "heart", rate: 3.2 },
  sway: { shape: "note", rate: 1.4 }, shuffle: { shape: "note", rate: 2.4 }, leap: { shape: "star", rate: 4 },
  worship: { shape: "spark", rate: 1.6 }, "sit-worship": { shape: "spark", rate: 0.9 }, pray: { shape: "spark", rate: 0.7 }, sleep: { shape: "zed", rate: 0.8 }, think: { shape: "dot", rate: 1.4 },
};
