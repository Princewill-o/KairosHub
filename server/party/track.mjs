/** The chariot course and how a chariot handles. Shared, so your own chariot, a computer's, and the server's checks all agree. */
const SHAPES = [
  [[-46, -6], [-40, -30], [-14, -38], [6, -26], [22, -36], [46, -26], [50, 2], [34, 18], [40, 36], [16, 42], [2, 24], [-16, 18], [-26, 36], [-46, 28]],
  [[-50, 0], [-44, -28], [-20, -34], [-6, -14], [12, -10], [20, -34], [44, -32], [52, -6], [40, 14], [14, 14], [8, 34], [-16, 40], [-40, 30]],
  [[-48, -16], [-28, -38], [2, -34], [14, -16], [34, -20], [50, -2], [44, 24], [24, 38], [4, 26], [-6, 6], [-22, 10], [-22, 32], [-42, 36], [-52, 12]],
  [[-50, -20], [-30, -36], [-10, -22], [10, -38], [34, -34], [50, -14], [36, 4], [50, 24], [30, 40], [8, 28], [-10, 10], [-30, 18], [-46, 34], [-54, 8]],
  [[-46, -30], [-20, -36], [4, -36], [28, -38], [48, -22], [44, 2], [22, 0], [18, 18], [38, 34], [14, 42], [-10, 30], [-14, 6], [-32, 0], [-34, 22], [-52, 26], [-54, -4]],
  [[-52, 6], [-40, -18], [-46, -36], [-20, -38], [-8, -16], [12, -16], [22, -38], [46, -34], [50, -8], [30, 6], [44, 26], [28, 40], [4, 26], [-18, 40], [-42, 32]],
];
export const HALF = 5.4, LAPS = 3, GATES = 16, TOP = 15, BOOST = 23;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export function trackFor(seed) {
  const s = SHAPES[seed % SHAPES.length], flip = Math.floor(seed / SHAPES.length) % 2 ? 1 : -1, n = s.length, raw = [];
  for (let i = 0; i < n; i++) { const [a, b, c, d] = [-1, 0, 1, 2].map((k) => s[(i + k + n) % n]); for (let j = 0; j < 24; j++) { const t = j / 24, f = (k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3); raw.push({ x: f(0), z: f(1) * flip }); } }
  let long = 0; const at = raw.map((p, i) => { const q = raw[(i + 1) % raw.length], d = Math.hypot(q.x - p.x, q.z - p.z), o = { ...p, at: long }; long += d; return o; }), N = Math.round(long / 1.5), pts = []; let k = 0;
  for (let i = 0; i < N; i++) { const want = (i / N) * long; while (k < at.length - 1 && at[k + 1].at <= want) k++; const a = at[k], b = at[(k + 1) % at.length], len = (k + 1 < at.length ? b.at : long) - a.at, f = (want - a.at) / len; pts.push({ x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f }); }
  pts.forEach((p, i) => { const a = pts[(i - 1 + N) % N], b = pts[(i + 1) % N], l = Math.hypot(b.x - a.x, b.z - a.z); p.tx = (b.x - a.x) / l; p.tz = (b.z - a.z) / l; p.h = Math.atan2(p.tx, p.tz); });
  pts.forEach((p, i) => { p.bend = wrap(pts[(i + 6) % N].h - pts[(i - 2 + N) % N].h); });
  // Speed strips go on the straightest stretches; gifts are spread out in rows of three.
  const pads = []; for (const i of pts.map((_, i) => i).sort((a, b) => Math.abs(pts[a].bend) - Math.abs(pts[b].bend))) if (pads.length < 5 && i > 14 && i < N - 8 && pads.every((j) => Math.min(Math.abs(i - j), N - Math.abs(i - j)) > N / 9)) pads.push(i);
  // Flocks cross where drivers can see them coming, away from the line and the strips.
  const flocks = []; for (const i of pts.map((_, i) => i).sort((a, b) => Math.abs(pts[a].bend) - Math.abs(pts[b].bend))) if (flocks.length < 2 && i > 40 && i < N - 20 && [...pads, ...flocks].every((j) => Math.min(Math.abs(i - j), N - Math.abs(i - j)) > 14) && flocks.every((j) => Math.abs(i - j) > N / 4)) flocks.push(i);
  const gifts = []; for (let r = 0; r < 4; r++) { const i = Math.round(((r + 0.62) / 4) * N) % N, p = pts[i]; for (const o of [-2.8, 0, 2.8]) gifts.push({ id: gifts.length, x: p.x + p.tz * o, z: p.z - p.tx * o }); }
  const near = (x, z, hint = -1) => { let best = 0, d = 1e9; const look = (i) => { const p = pts[(i + N) % N], q = (p.x - x) ** 2 + (p.z - z) ** 2; if (q < d) { d = q; best = (i + N) % N; } }; if (hint >= 0) for (let i = hint - 9; i <= hint + 9; i++) look(i); if (hint < 0 || d > 150) for (let i = 0; i < N; i++) look(i); const p = pts[best]; return { i: best, off: (x - p.x) * p.tz - (z - p.z) * p.tx }; };
  return { pts, N, long, pads, gifts, flocks, near };
}
/** One step of driving. `c` is { x, z, h, v, boost, spin, slide, charge, at }; `input` is { x: steer, y: pace, drift }. */
export function drive(c, input, track, dt) {
  c.at = track.near(c.x, c.z, c.at ?? -1).i; let q = track.near(c.x, c.z, c.at); const grass = Math.abs(q.off) > HALF, pad = track.pads.some((i) => Math.min(Math.abs(i - q.i), track.N - Math.abs(i - q.i)) < 2) && Math.abs(q.off) < 2.4;
  c.boost = Math.max(0, (c.boost ?? 0) - dt); c.spin = Math.max(0, (c.spin ?? 0) - dt); if (pad && c.boost < 0.8) { c.boost = 1.1; c.zip = true; }
  const steer = Math.max(-1, Math.min(1, input.x)), pace = c.spin > 0 ? 0 : input.y, top = (c.boost > 0 ? BOOST : TOP) * (grass && !(c.boost > 0) ? 0.5 : 1) * (pace < 0 ? 0.3 : 1), want = pace * top, rate = c.spin > 0 ? 14 : c.boost > 0 ? 26 : Math.abs(want) > Math.abs(c.v) ? 9 : grass ? 18 : 8;
  c.v += Math.max(-rate * dt, Math.min(rate * dt, want - c.v));
  // Hold the slide through a bend to turn harder; letting go after a good one gives a push.
  if (input.drift && !c.slide && Math.abs(steer) > 0.3 && c.v > 8) { c.slide = Math.sign(steer); c.charge = 0; } if (c.slide) { if (!input.drift || c.v < 6 || c.spin > 0) { if (c.charge > 0.7 && !(c.spin > 0)) { c.boost = Math.max(c.boost, c.charge > 1.5 ? 1.3 : 0.7); c.zip = true; } c.slide = 0; c.charge = 0; } else c.charge += dt * (0.6 + 0.6 * Math.max(0, steer * c.slide)); }
  const grip = c.slide ? 1.15 + 1.05 * (steer * c.slide * 0.5 + 0.5) : 0, turn = c.slide ? c.slide * grip : steer * 1.75; c.h = wrap(c.h - turn * Math.min(1, Math.abs(c.v) / 7) * Math.sign(c.v || 1) * dt); if (c.spin > 0) c.whirl = (c.whirl ?? 0) + dt * 11; else c.whirl = 0;
  c.x += Math.sin(c.h) * c.v * dt; c.z += Math.cos(c.h) * c.v * dt;
  // The hedge: slide along it, never through it.
  q = track.near(c.x, c.z, c.at); const lim = HALF + 3.2; c.scrape = false; if (Math.abs(q.off) > lim) { const p = track.pts[q.i], over = q.off - Math.sign(q.off) * lim; c.x -= p.tz * over; c.z += p.tx * over; c.v *= 1 - Math.min(0.9, 2.2 * dt); c.scrape = true; const along = wrap(p.h - c.h); c.h = wrap(c.h + (Math.abs(along) < Math.PI / 2 ? along : wrap(along + Math.PI)) * Math.min(1, dt * 4)); }
  c.at = q.i; c.off = q.off; c.grass = grass; return c;
}
/** How a computer driver steers: towards a point ahead, on its own line, easing off for tight bends. */
export function aim(c, track, line, skill) { const i = c.at ?? 0, far = track.pts[(i + 5 + Math.round(Math.max(0, c.v) * 0.28)) % track.N], tx = far.x + far.tz * line, tz = far.z - far.tx * line, d = wrap(Math.atan2(tx - c.x, tz - c.z) - c.h), bend = Math.abs(track.pts[(i + 6) % track.N].bend); return { x: Math.max(-1, Math.min(1, -d * 2.4)), y: Math.max(0.45, Math.min(skill, 1.12 - bend * 0.42)), drift: false }; }
