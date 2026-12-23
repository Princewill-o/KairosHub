/** The rules of each party mode. They run on the server; a player's own screen only ever suggests where that player is. */
import { ARMOUR, COLOURS, PIECES, QUESTIONS, SAMPLES, THEMES } from './content.mjs';
import { PLOT, PLOT_TALL, plotAt } from './arenas.mjs';
import { MORE } from './more.mjs';
import { canPlace, filled } from './items.mjs';
const near = (a, b, d) => Math.hypot(a.x - b.x, a.z - b.z) < d && Math.abs(a.y - b.y) < 1.8;
const pick = (g, l) => l[Math.floor(g.random() * l.length)];
/** Out of the round, in the order it happened. */
const out = (g, p, why) => { if (!p.alive) return; p.alive = false; p.outAt = g.t; g.tell({ t: 'ev', k: 'out', id: p.id, why }); };
const lastStanding = (g) => { const left = g.list().filter((p) => p.alive); return left.length <= (g.list().length > 1 ? 1 : 0); };
const bySurvival = (g) => g.list().sort((a, b) => (b.alive - a.alive) || (b.outAt ?? 0) - (a.outAt ?? 0) || b.score - a.score);
/** A computer player walks towards a point, jumping when something is in the way. */
const walk = (g, p, to, pace = 1) => { const dx = to.x - p.x, dz = to.z - p.z, d = Math.hypot(dx, dz); if (d < 0.25) { p.input = { x: 0, z: 0, jump: false }; return true; } const wob = Math.sin(g.t * 2 + p.seed * 9) * 0.25; p.input = { x: (dx / d + wob * (dz / d)) * pace, z: (dz / d - wob * (dx / d)) * pace, jump: !!p.bump || (to.y > p.y + 0.5 && d < 2.4) }; return false; };
/** A computer player hops along a path of points, so tricky jumps never look broken. */
const hop = (g, p, path, dt, pace) => { if (p.hop === undefined) { p.hop = 0; p.along = 0; p.from = { x: p.x, y: p.y, z: p.z }; } const to = path[p.hop]; if (!to) return true; const d = Math.max(0.6, Math.hypot(to.x - p.from.x, to.z - p.from.z)); p.along += (dt * pace) / d; const k = Math.min(1, p.along), up = Math.abs(to.y - p.from.y) > 0.3 || to.jump ? 1 : 0; p.x = p.from.x + (to.x - p.from.x) * k; p.z = p.from.z + (to.z - p.from.z) * k; p.y = p.from.y + (to.y - p.from.y) * Math.min(1, k * 1.25) + Math.sin(k * Math.PI) * (up ? 0.8 : 0); p.h = Math.atan2(to.x - p.from.x, to.z - p.from.z); p.a = up && k > 0.1 && k < 0.9 ? 2 : 1; if (k >= 1) { p.hop++; p.along = -g.random() * p.lag; p.from = { ...to }; } return false; };
export const LIMITS = { cells: 500 };

export const MODES = {
  build: {
    name: 'Bible Build Battle', line: 'Everyone builds the same story. Then you tour every build and give it stars.', ref: 'Proverbs 24:3', min: 1, secs: 180, colour: '#8f5bc9', max: 8, build: true,
    setup(g) { const t = pick(g, THEMES); g.s = { theme: t[0], ref: t[1], plots: {}, show: -1, votes: {}, order: g.list().map((p) => p.id) }; g.s.order.forEach((id, i) => { const p = g.players.get(id); p.plot = i; g.s.plots[id] = {}; Object.assign(p, g.arena.spawns[i], { h: Math.PI }); if (p.bot) p.plan = [...(SAMPLES[t[0]] ?? SAMPLES.any)]; }); },
    view: (g) => ({ theme: g.s.theme, ref: g.s.ref, order: g.s.order, show: g.s.show }), full: (g) => ({ plots: g.s.plots }),
    act(g, p, m) {
      if (m.k === 'put' || m.k === 'dig') { if (g.s.show >= 0) return; const [x, y, z] = [m.x, m.y, m.z].map(Number), mine = g.s.plots[p.id]; if (!mine || ![x, y, z].every(Number.isInteger) || x < 0 || z < 0 || y < 0 || x >= PLOT || z >= PLOT || y >= PLOT_TALL) return; const own = filled(mine); if (m.k === 'dig') { const at = own.get(`${x},${y},${z}`); if (!at) return; delete mine[at]; g.tell({ t: 'ev', k: 'dig', id: p.id, at }); return; }
        const piece = Number(m.piece), colour = Number(m.colour), turn = Number(m.turn) & 3; if (!PIECES[piece] || !COLOURS[colour] || Object.keys(mine).length >= LIMITS.cells || !canPlace(own, x, y, z, piece, turn, PLOT, PLOT_TALL)) return; const at = `${x},${y},${z}`; mine[at] = [piece, colour, turn]; g.tell({ t: 'ev', k: 'put', id: p.id, at, v: mine[at] }); }
      else if (m.k === 'stars' && g.s.show >= 0) { const id = g.s.order[g.s.show], n = Math.round(Number(m.n)); if (id === p.id || !(n >= 1 && n <= 5)) return; (g.s.votes[id] ??= {})[p.id] = n; }
    },
    bot(g, p) { if (g.s.show < 0) { if (p.plan?.length && g.t > (p.nextPut ?? 4)) { const [x, y, z, a, b, c] = p.plan.shift(); this.act(g, p, { k: 'put', x, y, z, piece: a, colour: b, turn: c }); p.nextPut = g.t + 1 + g.random() * 2.4; } p.input = { x: 0, z: 0 }; } else { const id = g.s.order[g.s.show]; if (id !== p.id && !g.s.votes[id]?.[p.id] && g.t > p.nextPut) this.act(g, p, { k: 'stars', n: 3 + Math.floor(g.random() * 3) }); } },
    tick(g) { if (g.s.show < 0) return; if (g.t >= g.s.next) this.tour(g); },
    /** Time up means the tour starts; after the last plot the round is over. */
    time(g) { if (g.s.show >= 0) return false; this.tour(g); return true; },
    tour(g) { do g.s.show++; while (g.s.order[g.s.show] && !g.players.has(g.s.order[g.s.show])); const id = g.s.order[g.s.show]; if (!id) { g.finish(); return; } const i = g.players.get(id).plot, c = plotAt(i); g.s.next = g.t + (g.list().length > 5 ? 9 : 12); g.left = Math.max(1, (g.s.order.length - g.s.show) * 12); g.list().forEach((p, j) => { const a = (j / g.list().length) * Math.PI - Math.PI * 0.0; g.put(p, { x: c.x + Math.cos(a) * 8.6, y: 0.1, z: c.z + Math.sin(a) * 8.6, h: Math.atan2(-Math.cos(a), -Math.sin(a)) }); p.nextPut = g.t + 2 + g.random() * 4; }); g.tell({ t: 'ev', k: 'tour', id, secs: g.s.next - g.t }); },
    rank(g) { for (const p of g.list()) { const v = Object.values(g.s.votes[p.id] ?? {}); p.score = v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10 : 0; } return g.list().sort((a, b) => b.score - a.score); }, unit: 'stars',
  },
  flood: {
    name: 'Higher Ground', line: 'The rain is falling. Climb to the ark before the water reaches you.', ref: 'Genesis 7', min: 1, secs: 130, colour: '#4a9ad9',
    setup(g) { g.s = { water: -4, safe: 0 }; for (const p of g.list()) p.lag = 0.5 + g.random() * 1.6; }, view: (g) => ({ water: Math.round(g.s.water * 100) / 100 }),
    tick(g, dt) { if (g.t > 4) g.s.water += dt * Math.min(0.92, 0.42 + g.t * 0.006); for (const p of g.list()) { if (!p.alive || p.safe) continue; if (p.y >= g.arena.deck - 0.1 && Math.abs(p.x) < 4.6 && Math.abs(p.z) < 4.6) { p.safe = true; p.place = ++g.s.safe; p.score = 100 - g.s.safe; g.tell({ t: 'ev', k: 'safe', id: p.id, n: g.s.safe }); } else if (p.y < g.s.water - 0.3) out(g, p, 'water'); } if (g.list().every((p) => p.safe || !p.alive)) g.finish(); },
    bot(g, p, dt) { p.input = null; hop(g, p, g.arena.paths[p.seed > 0.5 ? 1 : 0], dt, 4.4); },
    rank: (g) => g.list().sort((a, b) => (a.place ?? 99) - (b.place ?? 99) || (b.outAt ?? 999) - (a.outAt ?? 999)), unit: '',
  },
  jericho: {
    name: 'Walls of Jericho', line: 'The wall crumbles wherever you tread. Keep moving and be the last one up.', ref: 'Joshua 6', min: 1, secs: 150, colour: '#d9a574', dash: true,
    setup(g) { g.s = { due: new Map() }; }, view: () => ({}), full: (g) => ({ gone: [...g.gone] }),
    tick(g) { if (g.t > 3) for (const p of g.list()) if (p.alive) for (const b of g.world.near(p.x, p.z)) if (!g.gone.has(b.id) && !g.s.due.has(b.id) && Math.abs(p.x - b.x) < b.w / 2 + 0.15 && Math.abs(p.z - b.z) < b.d / 2 + 0.15 && Math.abs(p.y - (b.y + b.h)) < 0.2) { g.s.due.set(b.id, g.t + 0.9); g.tell({ t: 'ev', k: 'crack', b: b.id }); }
      const fell = []; for (const [id, at] of g.s.due) if (g.t >= at) { g.s.due.delete(id); g.gone.add(id); fell.push(id); } if (fell.length) g.tell({ t: 'ev', k: 'fall', bs: fell }); for (const p of g.list()) if (p.y < -5) out(g, p, 'fell'); if (lastStanding(g)) g.finish(); },
    bot(g, p) { const S = g.arena.S, good = (b) => !g.gone.has(b.id) && !g.s.due.has(b.id), level = (b) => Math.abs(b.y + b.h - p.y) < 0.6; if (!p.ground && p.vy < -1) p.to = null;
      // Steps to a neighbouring stone that still has plenty of others round it.
      if (!p.to || !good(p.to) || Math.hypot(p.to.x - p.x, p.to.z - p.z) < 0.5) { const near = g.arena.boxes.filter((b) => good(b) && level(b) && Math.hypot(b.x - p.x, b.z - p.z) < S * 3.2), worth = (b) => { const d = Math.hypot(b.x - p.x, b.z - p.z); return near.filter((q) => Math.hypot(q.x - b.x, q.z - b.z) < S * 1.6).length + g.random() * (1.5 + p.seed * 3) - (d > S * 1.6 ? 5 : 0) - (d < 0.7 ? 9 : 0); }; let best = -99; p.to = null; for (const b of near) { const w = worth(b); if (w > best) { best = w; p.to = b; } } }
      if (!p.to) { p.input = { x: 0, z: 0, jump: true }; return; } walk(g, p, { x: p.to.x, y: p.y, z: p.to.z }, 0.72 + p.seed * 0.2); const d = Math.hypot(p.input.x, p.input.z) || 1, ahead = g.world.near(p.x, p.z).find((b) => level(b) && !g.gone.has(b.id) && Math.abs(p.x + (p.input.x / d) * 0.7 - b.x) < S / 2 && Math.abs(p.z + (p.input.z / d) * 0.7 - b.z) < S / 2); p.input.jump = !ahead; },
    rank: bySurvival, unit: '',
  },
  sheep: {
    name: 'The Lost Sheep', line: 'Two teams of shepherds. Carry sheep home to your fold. Touch a rival and their sheep runs free.', ref: 'Luke 15:4', min: 1, secs: 120, colour: '#7fbf5a', teams: ['Blue fold', 'Red fold'], dash: true,
    setup(g) { g.s = { sheep: [], score: [0, 0], n: 0 }; for (let i = 0; i < 9; i++) this.lamb(g); }, view: (g) => ({ score: g.s.score, sheep: g.s.sheep.map((s) => [s.id, Math.round(s.x * 10) / 10, Math.round(s.z * 10) / 10, s.by ?? 0]) }),
    lamb(g) { g.s.sheep.push({ id: ++g.s.n, x: (g.random() - 0.5) * 18, z: (g.random() - 0.5) * 26, y: 0, a: g.random() * 6 }); },
    tick(g, dt) { for (const s of [...g.s.sheep]) { const by = s.by && g.players.get(s.by); if (by) { s.x = by.x; s.z = by.z; const f = g.arena.folds[by.team]; if (Math.abs(by.x - f.x) < 3 && Math.abs(by.z - f.z) < 5) { g.s.sheep.splice(g.s.sheep.indexOf(s), 1); by.carry = 0; by.score++; g.s.score[by.team]++; g.tell({ t: 'ev', k: 'home', id: by.id }); this.lamb(g); } continue; } s.by = 0; s.a += (g.random() - 0.5) * dt * 4; const run = g.t < (s.wild ?? 0) ? 3 : 0.5, nx = s.x + Math.sin(s.a) * dt * run, nz = s.z + Math.cos(s.a) * dt * run; if (Math.abs(nx) < 14 && Math.abs(nz) < 14) { s.x = nx; s.z = nz; } else s.a += 2; for (const p of g.list()) if (!s.by && !p.carry && g.t > (s.wild ?? 0) - 1 && g.t > (p.stun ?? 0) && near(p, s, 1.1)) { s.by = p.id; p.carry = s.id; p.held = g.t; g.tell({ t: 'ev', k: 'got', id: p.id }); } }
      for (const p of g.list()) if (p.carry && g.t - p.held > 1) for (const q of g.list()) if (q.team !== p.team && g.t > (q.stun ?? 0) && near(p, q, 1)) { const s = g.s.sheep.find((x) => x.id === p.carry); p.carry = 0; p.stun = g.t + 1.2; if (s) { s.by = 0; s.wild = g.t + 1.6; s.a = g.random() * 6; } g.tell({ t: 'ev', k: 'tag', id: p.id, by: q.id }); break; } },
    bot(g, p) { if (p.carry) { walk(g, p, { ...g.arena.folds[p.team], y: 0 }, 0.8); return; } if (!p.to || g.t > p.until) { const free = g.s.sheep.filter((s) => !s.by), rival = g.list().find((q) => q.team !== p.team && q.carry); p.to = rival && p.seed > 0.55 ? rival : free.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[Math.floor(p.seed * 3)] ?? free[0]; p.until = g.t + 1.4; } if (p.to) walk(g, p, { x: p.to.x, y: 0, z: p.to.z }, 0.78); },
    rank(g) { const w = g.s.score[0] === g.s.score[1] ? -1 : g.s.score[0] > g.s.score[1] ? 0 : 1; g.s.win = w; return g.list().sort((a, b) => (b.team === w) - (a.team === w) || b.score - a.score); }, unit: 'sheep',
  },
  armour: {
    name: 'Armour of God', line: 'Find all six pieces. Watch for the lion: if he catches you, you drop one.', ref: 'Ephesians 6; 1 Peter 5:8', min: 1, secs: 150, colour: '#e8b93e', dash: true,
    setup(g) { g.s = { items: [], n: 0, lion: { x: 0, z: 18, a: Math.PI, rest: 5 } }; for (const p of g.list()) p.kit = 0; for (let i = 0; i < 12; i++) this.drop(g, i % 6); }, view: (g) => ({ items: g.s.items.map((i) => [i.id, i.kind, i.x, i.y, i.z]), lion: [Math.round(g.s.lion.x * 10) / 10, Math.round(g.s.lion.z * 10) / 10, Math.round(g.s.lion.a * 100) / 100, g.t < g.s.lion.rest ? 0 : 1] }),
    drop(g, kind, at) { const free = g.arena.spots.filter((s) => !g.s.items.some((i) => i.x === s[0] && i.z === s[2])), s = at ?? pick(g, free.length ? free : g.arena.spots); g.s.items.push({ id: ++g.s.n, kind, x: Math.round(s[0] * 10) / 10, y: Math.round(s[1] * 10) / 10, z: Math.round(s[2] * 10) / 10, at: g.t }); },
    tick(g, dt) { for (const i of [...g.s.items]) for (const p of g.list()) if (!(p.kit & (1 << i.kind)) && near(p, i, 1.1) && g.t - i.at > 0.8) { p.kit |= 1 << i.kind; p.score = this.count(p.kit); g.s.items.splice(g.s.items.indexOf(i), 1); g.tell({ t: 'ev', k: 'piece', id: p.id, n: i.kind }); this.drop(g, i.kind); if (p.score === 6) { g.finish(); return; } break; }
      const l = g.s.lion; if (g.t < l.rest) return; const prey = g.list().filter((p) => p.y < 1 && g.t > (p.free ?? 4)).sort((a, b) => Math.hypot(a.x - l.x, a.z - l.z) - Math.hypot(b.x - l.x, b.z - l.z))[0]; if (!prey) return; const dx = prey.x - l.x, dz = prey.z - l.z, d = Math.hypot(dx, dz); l.a = Math.atan2(dx, dz); const v = Math.min(5, 3.6 + g.t * 0.01) * dt, nx = l.x + (dx / d) * v, nz = l.z + (dz / d) * v, wall = (x, z) => g.world.near(x, z).some((b) => b.h > 0.5 && b.y >= 0 && Math.abs(x - b.x) < b.w / 2 + 0.5 && Math.abs(z - b.z) < b.d / 2 + 0.5); if (!wall(nx, l.z)) l.x = nx; if (!wall(l.x, nz)) l.z = nz;
      if (d < 1.2) { const has = ARMOUR.map((_, i) => i).filter((i) => prey.kit & (1 << i)); prey.free = g.t + 6; l.rest = g.t + 3; if (has.length) { const k = pick(g, has); prey.kit &= ~(1 << k); prey.score = this.count(prey.kit); this.drop(g, k); g.tell({ t: 'ev', k: 'roar', id: prey.id, n: k }); } else g.tell({ t: 'ev', k: 'roar', id: prey.id, n: -1 }); } },
    count: (k) => { let n = 0; for (let i = 0; i < 6; i++) if (k & (1 << i)) n++; return n; },
    bot(g, p) { if (!p.to || g.t > p.until || p.kit & (1 << p.to.kind)) { p.to = g.s.items.filter((i) => !(p.kit & (1 << i.kind)) && i.y < 0.5).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; p.until = g.t + 5; } walk(g, p, p.to ?? { x: Math.sin(g.t * 0.3 + p.seed * 6) * 8, y: 0, z: Math.cos(g.t * 0.3 + p.seed * 6) * 8 }, 0.72); },
    rank: (g) => g.list().sort((a, b) => b.score - a.score), unit: 'pieces',
  },
  redsea: {
    name: 'Through the Sea', line: 'Race across on dry ground. The waters are closing behind you.', ref: 'Exodus 14', min: 1, secs: 100, colour: '#2f8a9a',
    setup(g) { g.s = { wave: -16, home: 0 }; for (const p of g.list()) { p.lag = 0.15 + g.random() * 0.7; p.check = 0; } }, view: (g) => ({ wave: Math.round(g.s.wave * 10) / 10 }),
    tick(g, dt) { if (g.t > 3) g.s.wave += dt * Math.min(4.1, 1.6 + g.t * 0.045); for (const p of g.list()) { if (!p.alive || p.safe) continue; if (p.y < -4) { const z = g.arena.checks[p.check]; g.put(p, { x: 0, y: 0.1, z, h: 0 }); g.tell({ t: 'ev', k: 'back', id: p.id }); } else if (p.y > -0.5) while (g.arena.checks[p.check + 1] !== undefined && p.z >= g.arena.checks[p.check + 1]) p.check++; if (p.z >= g.arena.end && p.y > -0.5) { p.safe = true; p.place = ++g.s.home; p.score = Math.round(g.t * 10) / 10; g.tell({ t: 'ev', k: 'safe', id: p.id, n: p.place }); } else if (p.z < g.s.wave) out(g, p, 'water'); } if (g.list().every((p) => p.safe || !p.alive)) g.finish(); },
    bot(g, p, dt) { p.input = null; hop(g, p, g.arena.path, dt, 4.3 + p.seed * 0.9); },
    rank: (g) => g.list().sort((a, b) => (a.place ?? 99) - (b.place ?? 99) || b.z - a.z), unit: 'seconds',
  },
  manna: {
    name: 'Manna Rush', line: 'Bread from heaven! Gather all you can. Quail is worth three, but leave the wormy pieces.', ref: 'Exodus 16', min: 1, secs: 75, colour: '#f2d06a', dash: true,
    setup(g) { g.s = { bits: [], n: 0, due: 1 }; }, view: (g) => ({ bits: g.s.bits.map((b) => [b.id, b.kind, b.x, b.z, Math.round(Math.max(0, b.land - g.t) * 10) / 10]) }),
    tick(g) { if (g.t >= g.s.due && g.s.bits.length < 34) { g.s.due = g.t + 0.32; const r = g.random(); g.s.bits.push({ id: ++g.s.n, kind: r < 0.1 ? 1 : r < 0.25 ? 2 : 0, x: Math.round((g.random() - 0.5) * 270) / 10, z: Math.round((g.random() - 0.5) * 270) / 10, y: 0, land: g.t + 1.4 }); } g.s.bits = g.s.bits.filter((b) => g.t - b.land < 14); for (const b of [...g.s.bits]) if (g.t >= b.land - 0.15) for (const p of g.list()) if (Math.hypot(p.x - b.x, p.z - b.z) < 1 && p.y < 2.2) { const n = [1, 3, -2][b.kind]; p.score = Math.max(0, p.score + n); g.s.bits.splice(g.s.bits.indexOf(b), 1); g.tell({ t: 'ev', k: 'eat', id: p.id, n }); break; } },
    bot(g, p) { if (!g.s.bits.includes(p.to) || g.t > p.until) { p.to = g.s.bits.filter((b) => b.kind !== 2 || p.seed < 0.2).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[Math.floor(p.seed * 2.4)]; p.until = g.t + 4; } if (p.to) walk(g, p, { x: p.to.x, y: 0, z: p.to.z }, 0.72); else p.input = { x: 0, z: 0 }; },
    rank: (g) => g.list().sort((a, b) => b.score - a.score), unit: 'manna',
  },
  narrow: {
    name: 'The Narrow Way', line: 'Read the question and stand on the right answer. The other floors give way.', ref: 'Matthew 7:14', min: 1, secs: 200, colour: '#d9608a',
    setup(g) { g.s = { round: 0, asked: new Set(), phase: 'wait', until: 2 }; }, view: (g) => ({ round: g.s.round, phase: g.s.phase, q: g.s.q?.text ?? null, opts: g.s.q?.opts ?? null, in: Math.max(0, Math.round((g.s.until - g.t) * 10) / 10), right: g.s.phase === 'fall' ? g.s.q.right : -1, ref: g.s.phase === 'fall' ? g.s.q.ref : null }), full: (g) => ({ gone: [...g.gone] }),
    ask(g) { const left = QUESTIONS.map((_, i) => i).filter((i) => !g.s.asked.has(i)), i = pick(g, left); g.s.asked.add(i); const [text, yes, no, ref] = QUESTIONS[i], opts = [yes, ...no]; for (let a = 3; a > 0; a--) { const b = Math.floor(g.random() * (a + 1)); [opts[a], opts[b]] = [opts[b], opts[a]]; } g.s.q = { text, opts, ref, right: opts.indexOf(yes) }; g.s.round++; g.s.phase = 'ask'; g.s.until = g.t + Math.max(7, 12 - g.s.round * 0.5); for (const p of g.list()) if (p.bot) p.to = g.arena.boxes[g.random() < 0.72 ? g.s.q.right : Math.floor(g.random() * 4)]; },
    tick(g) { for (const p of g.list()) if (p.alive && p.y < -7) out(g, p, 'fell'); if (g.t < g.s.until) return; if (g.s.phase === 'ask') { g.s.phase = 'fall'; g.s.until = g.t + 3.2; const bs = g.arena.boxes.filter((b) => b.id !== g.s.q.right).map((b) => b.id); const safe = g.arena.boxes[g.s.q.right], ok = g.list().filter((p) => p.alive && Math.abs(p.x - safe.x) < safe.w / 2 + 0.3 && Math.abs(p.z - safe.z) < safe.d / 2 + 0.3); g.s.mercy = !ok.length; ok.forEach((p) => p.score++); if (!g.s.mercy) { bs.forEach((b) => g.gone.add(b)); g.tell({ t: 'ev', k: 'fall', bs }); } else g.tell({ t: 'ev', k: 'mercy' }); }
      else { g.gone.clear(); g.tell({ t: 'ev', k: 'mend' }); if ((g.s.round && lastStanding(g)) || g.s.round >= 10) { g.finish(); return; } this.ask(g); } },
    bot(g, p) { if (g.s.phase === 'ask' && p.to) walk(g, p, { x: p.to.x + (p.seed - 0.5) * 3, y: 0, z: p.to.z + (p.seed * 7 % 1 - 0.5) * 3 }, 0.6); else p.input = { x: 0, z: 0 }; },
    rank: (g) => g.list().sort((a, b) => (b.alive - a.alive) || b.score - a.score || (b.outAt ?? 0) - (a.outAt ?? 0)), unit: 'answers',
  },
  ...MORE,
};
export const MODE_IDS = Object.keys(MODES);
/** The cup is five short games in a row; building takes longer, so it stays out. */
export const CUP_ROUNDS = 5, CUP_POINTS = [10, 8, 6, 5, 4, 3, 2, 1], CUP_MODES = MODE_IDS.filter((m) => m !== 'build');
