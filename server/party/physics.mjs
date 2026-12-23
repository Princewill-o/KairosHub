/** Walking, jumping and standing on boxes. The same code moves you in the browser and moves computer players on the server. */
export const RUN = 5.6, JUMP = 8.4, SPRING = 13.6, GRAVITY = 20, R = 0.34, TALL = 1.2, STEP = 0.42;
const CELL = 4;
/** Boxes are { id, x, y, z, w, h, d } with x and z at the middle and y at the foot. */
export function solids(boxes, gone = new Set()) {
  const grid = new Map(), key = (a, b) => a * 4096 + b;
  for (const b of boxes) for (let i = Math.floor((b.x - b.w / 2 - 1) / CELL); i <= Math.floor((b.x + b.w / 2 + 1) / CELL); i++) for (let j = Math.floor((b.z - b.d / 2 - 1) / CELL); j <= Math.floor((b.z + b.d / 2 + 1) / CELL); j++) { const k = key(i, j); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(b); }
  return { gone, near: (x, z) => grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) ?? [], add(b) { for (let i = Math.floor((b.x - b.w / 2 - 1) / CELL); i <= Math.floor((b.x + b.w / 2 + 1) / CELL); i++) for (let j = Math.floor((b.z - b.d / 2 - 1) / CELL); j <= Math.floor((b.z + b.d / 2 + 1) / CELL); j++) { const k = key(i, j); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(b); } }, drop(b) { for (const l of grid.values()) { const i = l.indexOf(b); if (i >= 0) l.splice(i, 1); } } };
}
const hits = (b, x, y, z) => x + R > b.x - b.w / 2 && x - R < b.x + b.w / 2 && z + R > b.z - b.d / 2 && z - R < b.z + b.d / 2 && y + TALL > b.y && y < b.y + b.h - 0.001;
/** The highest thing under a point, no higher than `y`. */
export function support(world, x, z, y) { let top = -Infinity; for (const b of world.near(x, z)) if (!world.gone.has(b.id) && x + R * 0.8 > b.x - b.w / 2 && x - R * 0.8 < b.x + b.w / 2 && z + R * 0.8 > b.z - b.d / 2 && z - R * 0.8 < b.z + b.d / 2 && b.y + b.h <= y + 0.05) top = Math.max(top, b.y + b.h); return top; }
/** Standing on something that throws you into the air. */
export const sprung = (world, p) => world.near(p.x, p.z).some((b) => b.k === 'spring' && !world.gone.has(b.id) && Math.abs(b.y + b.h - p.y) < 0.06 && Math.abs(p.x - b.x) < b.w / 2 + R * 0.5 && Math.abs(p.z - b.z) < b.d / 2 + R * 0.5);
/** Moves a body { x, y, z, vy, ground, coyote } by one step. `input` is { x, z, jump }, a direction no longer than 1. */
export function step(p, input, world, dt, speed = RUN, jump = JUMP) {
  const n = Math.hypot(input.x, input.z), k = n > 1 ? 1 / n : 1, clash = (x, y, z) => world.near(x, z).find((b) => !world.gone.has(b.id) && hits(b, x, y, z));
  const go = (axis, by) => { if (!by) return; const x = p.x + (axis === 'x' ? by : 0), z = p.z + (axis === 'z' ? by : 0), b = clash(x, p.y, z); if (!b) { p.x = x; p.z = z; return; } const up = b.y + b.h; if (p.ground && up - p.y <= STEP && !clash(x, up + 0.01, z)) { p.y = up; p.x = x; p.z = z; } else p.bump = true; };
  p.bump = false; go('x', input.x * k * speed * dt); go('z', input.z * k * speed * dt);
  // A dash or a shove carries you for a moment on top of your own running.
  if (p.kx || p.kz) { go('x', p.kx * dt); go('z', p.kz * dt); const f = Math.exp(-dt * 5); p.kx *= f; p.kz *= f; if (Math.hypot(p.kx, p.kz) < 0.3) p.kx = p.kz = 0; }
  p.coyote = p.ground ? 0.1 : Math.max(0, (p.coyote ?? 0) - dt); p.jumped = false;
  if (input.jump && p.coyote > 0) { p.vy = jump; p.ground = false; p.coyote = 0; p.jumped = true; }
  p.vy = Math.max(-22, (p.vy ?? 0) - GRAVITY * dt); const from = p.y, y = p.y + p.vy * dt; p.landed = false; p.sprung = false;
  if (p.vy <= 0) { const top = support(world, p.x, p.z, from); if (y <= top) { p.landed = !p.ground && p.vy < -3; p.y = top; p.vy = 0; p.ground = true; if (sprung(world, p)) { p.vy = SPRING; p.ground = false; p.coyote = 0; p.sprung = true; } } else { p.y = y; p.ground = false; } }
  else { const b = clash(p.x, y, p.z); if (b) p.vy = 0; else p.y = y; p.ground = false; }
  return p;
}
export function seeded(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
