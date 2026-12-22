/** Three more games: jumping the flames, facing the giant together, and the chariot race. */
import { ARMS, armAt, burnt, ringAt, rolled, WAVE } from './hazards.mjs';
import { aim, drive, GATES, LAPS } from './track.mjs';
const r1 = (n) => Math.round(n * 10) / 10, r2 = (n) => Math.round(n * 100) / 100, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** Loses a heart. Returns true when that was the last one. */
export function hurt(g, p, why, dx = 0, dz = 0) {
  if (!p.alive || p.safe || g.t < (p.free ?? 0)) return false; p.hp--; p.free = g.t + 1.6; g.tell({ t: 'ev', k: 'hurt', id: p.id, hp: p.hp, why }); const d = Math.hypot(dx, dz); if (d) g.push(p, (dx / d) * 7, (dz / d) * 7, 5);
  if (p.hp > 0) return false; p.alive = false; p.outAt = g.t; g.tell({ t: 'ev', k: 'out', id: p.id, why }); return true;
}
const inPlay = (g) => g.list().filter((p) => p.alive), steer = (p, x, z, pace = 1, jump = false) => { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); p.input = d < 0.3 ? { x: 0, z: 0, jump } : { x: (dx / d) * pace, z: (dz / d) * pace, jump: jump || !!p.bump }; };
export const SHIELD = 0.95, SLING = 24;
export const MORE = {
  furnace: {
    name: 'The Fiery Furnace', line: 'Jump the low flames. Stand still under the high ones. Three hearts, and it only gets faster.', ref: 'Daniel 3', min: 1, secs: 120, colour: '#e8622e', hearts: 3, dash: true,
    setup(g) { g.s = { drop: 0 }; }, view: () => ({}), full: (g) => ({ gone: [...g.gone] }),
    sweep(g, p, t0, t1, was) { const arm = burnt(t0, t1, was, p); if (arm) hurt(g, p, 'fire', -p.z * arm.way, p.x * arm.way); },
    tick(g) { const rings = [28, 50, 72]; if (g.s.drop < rings.length && g.t >= rings[g.s.drop] - 2.5) { const n = g.s.drop, bs = g.arena.boxes.filter((b) => b.ring === 5 - n).map((b) => b.id); if (!g.s.warned) { g.s.warned = true; g.tell({ t: 'ev', k: 'shrink', bs }); } if (g.t >= rings[n]) { bs.forEach((b) => g.gone.add(b)); g.tell({ t: 'ev', k: 'fall', bs }); g.s.drop++; g.s.warned = false; } }
      for (const p of g.list()) if (p.alive && p.y < -5) { p.hp = 0; p.alive = false; p.outAt = g.t; g.tell({ t: 'ev', k: 'out', id: p.id, why: 'fell' }); } if (inPlay(g).length <= (g.list().length > 1 ? 1 : 0)) g.finish(); },
    bot(g, p) { const r = Math.hypot(p.x, p.z), me = Math.atan2(p.z, p.x), rim = g.t > 69 ? 4.4 : g.t > 47 ? 6.2 : g.t > 25 ? 7.8 : 9; if (!p.to || g.t > p.until) { const a = me + (g.random() - 0.5) * 1.2, d = 3.4 + g.random() * (rim - 3.8); p.to = { x: Math.cos(a) * d, z: Math.sin(a) * d }; p.until = g.t + 1 + g.random() * 2; }
      let jump = false, still = false; for (const arm of ARMS) if (g.t > arm.from) { const d = wrap(me - armAt(arm, g.t)) * arm.way, w = 0.75 + 0.0104 * g.t, soon = d > 0 ? d / w : 9; if (arm.high) { if (soon < 0.7) still = true; } else if (soon < 0.27 && p.ground) { if (p.seen !== arm.from + Math.floor(g.t)) { p.seen = arm.from + Math.floor(g.t); p.miss = g.random() < 0.05 + g.t * 0.0028 + p.seed * 0.07; } jump ||= !p.miss; } }
      steer(p, p.to.x, p.to.z, 0.5, jump && !still); if (!jump || still) p.input.jump = jump && !still; void r; },
    rank(g) { for (const p of g.list()) p.score = Math.round(p.alive ? g.t : p.outAt ?? 0); return g.list().sort((a, b) => (b.alive - a.alive) || (b.outAt ?? 999) - (a.outAt ?? 999) || b.hp - a.hp); }, unit: 'seconds',
  },
  giant: {
    name: 'Giants Fall', line: 'All of you against Goliath. Gather stones, get round his shield, and sling. Jump when he stamps.', ref: '1 Samuel 17', min: 1, secs: 150, colour: '#b5703a', hearts: 3, team: true, act2: 'Sling',
    setup(g) { const n = g.list().length, hp = 12 + n * 14; g.s = { hp, max: hp, h: Math.PI, stones: [], n: 0, waves: [], marks: [], shots: [], next: 4, dizzy: 0, streak: 0, won: false }; for (const p of g.list()) p.kit = 1; for (let i = 0; i < 9; i++) this.stone(g); },
    stone(g) { const a = g.random() * Math.PI * 2, d = 5.5 + g.random() * 8; g.s.stones.push({ id: ++g.s.n, x: r1(Math.cos(a) * d), z: r1(Math.sin(a) * d) }); },
    view: (g) => ({ hp: g.s.hp, max: g.s.max, h: r2(g.s.h), stones: g.s.stones.map((s) => [s.id, s.x, s.z]), waves: g.s.waves.map(r2), marks: g.s.marks.map((m) => [m.id, m.x, m.z, r2(m.at)]), dizzy: g.t < g.s.dizzy ? 1 : 0 }),
    /** His shield covers what is in front of him. */
    guarded: (s, p, t) => t >= s.dizzy && Math.abs(wrap(Math.atan2(p.x, p.z) - s.h)) < SHIELD,
    act(g, p, m) { if (m.k !== 'sling' || !p.alive || !(p.kit > 0) || g.t < (p.nextPut ?? 0)) return; p.kit--; p.nextPut = g.t + 0.55; const f = Math.hypot(p.x, p.z) / SLING; g.s.shots.push({ id: p.id, at: g.t + f, x: p.x, z: p.z }); g.tell({ t: 'ev', k: 'sling', id: p.id, f: r2(f) }); },
    sweep(g, p, t0, t1, was) { for (const w of g.s.waves) if (rolled(w, t0, t1, was, p)) hurt(g, p, 'stamp', p.x, p.z); for (const m of g.s.marks) if (t0 < m.at && t1 >= m.at && Math.hypot(p.x - m.x, p.z - m.z) < 1.7) hurt(g, p, 'spear', p.x - m.x || 0.1, p.z - m.z); },
    tick(g, dt) { const s = g.s, up = inPlay(g); s.waves = s.waves.filter((w) => ringAt(w, g.t) < 24); s.marks = s.marks.filter((m) => g.t < m.at + 1.2);
      for (const st of [...s.stones]) for (const p of up) if (p.kit < 3 && Math.hypot(p.x - st.x, p.z - st.z) < 1.1) { p.kit++; s.stones.splice(s.stones.indexOf(st), 1); g.tell({ t: 'ev', k: 'stone', id: p.id }); break; } if (s.stones.length < 6 + up.length && g.random() < dt * 1.6) this.stone(g);
      for (const q of [...s.shots]) if (g.t >= q.at) { s.shots.splice(s.shots.indexOf(q), 1); const p = g.players.get(q.id), block = this.guarded(s, q, g.t); if (!block) { const n = g.t < s.dizzy ? 2 : 1; s.hp = Math.max(0, s.hp - n); s.streak += 1; if (p) p.score += n; if (s.streak >= 6 + g.list().length * 2 && g.t > s.dizzy) { s.streak = 0; s.dizzy = g.t + 4; s.next = g.t + 5; g.tell({ t: 'ev', k: 'dizzy' }); } } g.tell({ t: 'ev', k: 'struck', id: q.id, block, hp: s.hp }); }
      if (s.hp <= 0) { s.won = true; g.tell({ t: 'ev', k: 'fallen' }); g.finish(); return; } if (!up.length) { g.finish(); return; }
      if (g.t < s.dizzy) return; const by = [...up].sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))[0], want = wrap(Math.atan2(by.x, by.z) - s.h); if (!s.wind) s.h = wrap(s.h + Math.max(-dt * 0.85, Math.min(dt * 0.85, want)));
      if (s.wind && g.t >= s.wind) { s.waves.push(g.t); s.wind = 0; g.tell({ t: 'ev', k: 'stamp' }); } if (g.t >= s.next) { const cross = s.hp < s.max * 0.45; s.next = g.t + (cross ? 2.9 : 3.9); if (g.random() < 0.5 || g.s.last === 'spear') { g.s.last = 'stamp'; s.wind = g.t + 0.9; g.tell({ t: 'ev', k: 'wind' }); } else { g.s.last = 'spear'; const l = [...up].sort(() => g.random() - 0.5).slice(0, cross ? 4 : 2); for (const p of l) s.marks.push({ id: ++s.n, x: r1(p.x), z: r1(p.z), at: g.t + 1.5 }); g.tell({ t: 'ev', k: 'aim' }); } } },
    bot(g, p) { const s = g.s, me = Math.atan2(p.x, p.z), d = Math.hypot(p.x, p.z); let jump = false; for (const w of s.waves) { const soon = (d - ringAt(w, g.t)) / WAVE; if (soon > 0 && soon < 0.24 && p.ground) { if (p.seen !== w) { p.seen = w; p.miss = g.random() < 0.13 + p.seed * 0.1; } jump = !p.miss; } }
      const mark = s.marks.find((m) => g.t < m.at && Math.hypot(p.x - m.x, p.z - m.z) < 2.3); if (mark && p.seed > 0.12) { const a = Math.atan2(p.x - mark.x || p.seed - 0.5, p.z - mark.z || 0.2); steer(p, p.x + Math.sin(a) * 3, p.z + Math.cos(a) * 3, 1, jump); return; }
      if (p.kit > 0 && g.t > (p.nextPut ?? 0) + 0.5 + p.seed * 1.4 && !this.guarded(s, p, g.t)) this.act(g, p, { k: 'sling' });
      if (p.kit < 2) { const st = [...s.stones].sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[Math.floor(p.seed * 2)] ?? s.stones[0]; if (st) { steer(p, st.x, st.z, 0.85, jump); return; } }
      const side = wrap(me - s.h) >= 0 ? 1 : -1, a = me + (Math.abs(wrap(me - s.h)) < 1.3 ? side * 0.4 : 0); steer(p, Math.sin(a) * 9, Math.cos(a) * 9, 0.8, jump); },
    rank: (g) => g.list().sort((a, b) => b.score - a.score || b.alive - a.alive), unit: 'hits',
  },
  race: {
    name: 'Run the Race', line: 'Three laps by chariot. Slide round the bends for a push, and grab the gifts.', ref: 'Hebrews 12:1', min: 1, secs: 200, colour: '#d99a2e', speed: 27, race: true, act2: 'Use',
    setup(g) { g.s = { home: 0, got: {}, bales: [], n: 0 }; for (const p of g.list()) Object.assign(p, { gate: 0, lap: 0, kit: 0, car: { x: p.x, z: p.z, h: p.h, v: 0 }, line: (p.seed - 0.5) * 6, prog: 0 }); },
    view: (g) => ({ got: g.arena.track.gifts.filter((q) => g.t < (g.s.got[q.id] ?? 0)).map((q) => q.id), bales: g.s.bales.map((b) => [b.id, r1(b.x), r1(b.z)]), order: g.list().sort(MORE.race.ahead).map((p) => [p.id, Math.min(LAPS, p.lap + 1)]) }),
    ahead: (a, b) => (a.place ?? 99) - (b.place ?? 99) || b.prog - a.prog,
    act(g, p, m) { if (m.k !== 'use' || !p.kit || p.safe) return; const k = p.kit; p.kit = 0; g.tell({ t: 'ev', k: 'gift', id: p.id, n: k });
      if (k === 1) this.give(g, p, 'boost', 1.8); else if (k === 2) { for (const q of g.list()) if (q !== p && !q.safe && Math.hypot(q.x - p.x, q.z - p.z) < 17) this.give(g, q, 'spin', 1); } else { const a = p.car?.h ?? p.h; g.s.bales.push({ id: ++g.s.n, x: p.x - Math.sin(p.bot ? a : p.h) * 2.6, z: p.z - Math.cos(p.bot ? a : p.h) * 2.6, by: p.id, at: g.t }); if (g.s.bales.length > 14) g.s.bales.shift(); } },
    give(g, p, what, secs) { if (what === 'spin') { if (g.t < (p.free ?? 0)) return; p.free = g.t + 2.4; } if (p.bot) p.car[what] = Math.max(p.car[what] ?? 0, secs); g.tell({ t: 'ev', k: 'car', id: p.id, what, secs }); },
    tick(g) { const T = g.arena.track; for (const p of g.list()) { if (p.safe) continue; const q = T.near(p.x, p.z, p.spot ?? -1); p.spot = q.i; const gate = Math.floor((q.i / T.N) * GATES), next = (p.gate + 1) % GATES; if (gate === next) { p.gate = gate; if (!gate) p.lap++; } const f = q.i / T.N; p.prog = p.lap + (p.gate === 0 && f > 0.8 ? f - 1 : p.gate === GATES - 1 && f < 0.2 ? f + 1 : f);
        if (p.lap >= LAPS) { p.safe = true; p.place = ++g.s.home; p.score = r1(g.t); g.tell({ t: 'ev', k: 'safe', id: p.id, n: p.place }); if (g.s.home === 1) g.left = Math.min(g.left, 30); continue; }
        if (!p.kit) for (const b of T.gifts) if (g.t >= (g.s.got[b.id] ?? 0) && Math.hypot(p.x - b.x, p.z - b.z) < 1.9) { g.s.got[b.id] = g.t + 5; const back = g.list().sort(this.ahead).indexOf(p) / Math.max(1, g.list().length - 1), r = g.random(); p.kit = r < 0.34 + back * 0.3 ? 1 : r < 0.62 + back * 0.25 ? 2 : 3; p.hold = g.t + 1 + g.random() * 5; g.tell({ t: 'ev', k: 'got', id: p.id, n: p.kit }); break; }
        for (const b of [...g.s.bales]) if ((b.by !== p.id || g.t > b.at + 1.5) && Math.hypot(p.x - b.x, p.z - b.z) < 1.6) { g.s.bales.splice(g.s.bales.indexOf(b), 1); g.tell({ t: 'ev', k: 'bale', x: b.x, z: b.z }); this.give(g, p, 'spin', 1); } }
      if (g.list().every((p) => p.safe)) g.finish(); },
    bot(g, p, dt) { p.input = null; const c = p.car, T = g.arena.track; for (let i = 0; i < 4; i++) { const go = aim(c, T, p.line + Math.sin(g.t * 0.35 + p.seed * 9) * 0.9, 0.9 + p.seed * 0.1); drive(c, go, T, dt / 4); }
      for (const q of g.list()) if (q !== p && !q.safe) { const dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz); if (d < 1.9 && d > 0.01) { c.x += (dx / d) * (1.9 - d) * 0.5; c.z += (dz / d) * (1.9 - d) * 0.5; } } Object.assign(p, { x: c.x, y: 0, z: c.z, h: c.h, a: 0 }); if (p.kit && g.t > p.hold) this.act(g, p, { k: 'use' }); },
    rank(g) { return g.list().sort(this.ahead); }, unit: 'seconds',
  },
};
