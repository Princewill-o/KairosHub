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
