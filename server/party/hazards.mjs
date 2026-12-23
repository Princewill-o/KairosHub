/** Dangers that follow a clock. The server and every screen work them out from the same time, so what you see is what counts. */
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** Arms of fire sweeping round the furnace. A low one is jumped; a high one passes over anybody standing. */
export const ARMS = [{ from: 1.5, a: 0, way: 1 }, { from: 16, a: Math.PI, way: 1 }, { from: 34, a: 1.5, way: -1, high: true }, { from: 58, a: 2.4, way: 1 }];
export const armTurn = (t) => 0.75 * t + 0.0052 * t * t;
export const armAt = (arm, t) => arm.a + arm.way * (armTurn(t) - armTurn(arm.from));
export const LOW = 0.55, HIGH = 0.35, HUB = 1.5, REACH = 10.6;
/** Did an arm pass through somebody between two moments? `was` and `is` are { x, y, z }. */
export function burnt(t0, t1, was, is) {
  const r = Math.hypot(is.x, is.z); if (r < 0.4 || r > REACH) return null; const p0 = Math.atan2(was.z, was.x), p1 = Math.atan2(is.z, is.x);
  for (const arm of ARMS) { if (t1 < arm.from + 0.6) continue; const d0 = wrap(armAt(arm, t0) - p0), d1 = wrap(armAt(arm, t1) - p1); if (!(Math.abs(d1) * r < 0.24 || (d0 * d1 <= 0 && Math.abs(d0) < 1 && Math.abs(d1) < 1))) continue; if (arm.high ? was.y > HIGH && is.y > HIGH : was.y < LOW && is.y < LOW) return arm; }
  return null;
}
/** The ring a giant's stamp sends out. */
export const WAVE = 7.5, ringAt = (born, t) => 1.6 + (t - born) * WAVE;
export const rolled = (born, t0, t1, was, is) => { const d0 = Math.hypot(was.x, was.z), d1 = Math.hypot(is.x, is.z); return t1 > born && ringAt(born, t0) <= d0 + 0.15 && ringAt(born, t1) >= d1 - 0.15 && was.y < 0.4 && is.y < 0.4; };
/** Jets of water from the walls of the sea: the wall swells, then it bursts across the path. */
export const JET_EVERY = 4.2, JET_LONG = 0.8, JET_WIDE = 0.95;
export const jetAt = (j, t) => (((t + j.at) % JET_EVERY) + JET_EVERY) % JET_EVERY;
export const jetOn = (j, t) => t > 2 && jetAt(j, t) < JET_LONG;
export const jetHits = (jets, t, p) => jets.find((j) => jetOn(j, t) && Math.abs(p.z - j.z) < JET_WIDE && p.y > -0.5 && p.y < 1.5) ?? null;
/** Something about to land: true for the moment it hits. */
export const struck = (m, t0, t1, p, wide = 1.7) => t0 < m.at && t1 >= m.at && Math.hypot(p.x - m.x, p.z - m.z) < wide;
/** A flock crossing the chariot road, back and forth. Three sheep in a line. */
export const flockAt = (track, i, t) => { const p = track.pts[track.flocks[i]], off = Math.sin(t * 0.5 + i * 2.4) * 10; return [-1, 0, 1].map((k) => { const o = off + k * 1.5, a = k % 2 ? 0.7 : -0.7; return { x: p.x + p.tz * o + p.tx * a, z: p.z - p.tx * o + p.tz * a }; }); };
