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
  else return null;
  return m;
}
/** Moves that hold the whole body, so the arms and legs leave the walking clip. */
export const isMove = (mode: string) => ["dance", "clap", "cheer", "celebrate", "spin", "bow", "love", "wave"].includes(mode);
/** What floats up in each mode, how many a second. */
export const EMITS: Record<string, { shape: "star" | "heart" | "note" | "spark" | "zed" | "dot"; rate: number }> = {
  dance: { shape: "note", rate: 2.6 }, clap: { shape: "spark", rate: 4 }, cheer: { shape: "star", rate: 5 }, celebrate: { shape: "star", rate: 5 }, spin: { shape: "star", rate: 7 }, love: { shape: "heart", rate: 3.2 },
  worship: { shape: "spark", rate: 1.6 }, "sit-worship": { shape: "spark", rate: 0.9 }, pray: { shape: "spark", rate: 0.7 }, sleep: { shape: "zed", rate: 0.8 }, think: { shape: "dot", rate: 1.4 },
};
