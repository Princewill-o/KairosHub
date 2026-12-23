/**
 * One party: a lobby, a round of a mode, the results, and round again. It knows nothing about
 * sockets, so it runs on the live server and, with computer players, inside the game offline.
 *
 * In   hi (handled by the hub)  m {x,y,z,h,a,g}  act {k,…}  mode {mode}  cup {on}  start  bots {n}  say {i}  emote {id}  ping {at}  bye
 * Out  room  go  s {left,ps,v}  ev  fix  end  pong
 */
import { arenaFor } from './arenas.mjs';
import { PHRASES } from './content.mjs';
import { CUP_MODES, CUP_POINTS, CUP_ROUNDS, MODES, MODE_IDS } from './modes.mjs';
import { blessings, blessView, carried, HIGH_JUMP, pace, spared, WINGS } from './blessings.mjs';
import { JUMP, RUN, seeded, solids, step, support } from './physics.mjs';
export const TICK = 100, READY = 3.4, DASH_WAIT = 1.4, MAX_PLAYERS = 12, KEEP_MS = 45_000, BOT_NAMES = ['Micah', 'Tabitha', 'Silas', 'Joanna', 'Asher', 'Phoebe', 'Titus', 'Naomi', 'Jared', 'Lydia', 'Caleb', 'Susanna'];
const num = (v, lo, hi, d) => (Number.isFinite(+v) ? Math.max(lo, Math.min(hi, +v)) : d), r2 = (n) => Math.round(n * 100) / 100;
const EMOTES = new Set(['wave', 'dance', 'clap', 'cheer', 'spin', 'bow', 'love', 'worship', 'laugh', 'pray', 'leap', 'sway']);

/** Sets and maps survive the trip to another machine; anything pointing into the arena is worked out again there. */
const flat = (k, v) => (v instanceof Set ? { $set: [...v] } : v instanceof Map ? { $map: [...v] } : k === 'send' || k === 'to' || k === 'input' ? undefined : v), full = (k, v) => (v && typeof v === 'object' ? (v.$set ? new Set(v.$set) : v.$map ? new Map(v.$map) : v) : v);
export function createParty({ code, mode = 'flood', open = false, now = () => Date.now(), random = Math.random, from = null, ready = READY }) {
  const players = new Map(); let seq = 0, host = null, phase = 'lobby', game = null, startAt = 0, endAt = 0, last = now(), played = [], results = null, wantBots = open ? 5 : 0, cup = null;
  if (!MODES[mode]) mode = 'flood';
  const send = (p, m) => { if (p.send) try { p.send(JSON.stringify(m)); } catch { /* it will close */ } };
  const tell = (m) => { const s = JSON.stringify(m); for (const p of players.values()) if (p.send) try { p.send(s); } catch { /* it will close */ } };
  const people = () => [...players.values()].filter((p) => !p.bot), list = () => [...players.values()].filter((p) => !p.watch);
  const pub = (p) => ({ id: p.id, name: p.name, avatar: p.avatar, bot: !!p.bot, away: !p.bot && !p.send, wins: p.wins, team: p.team ?? null, watch: !!p.watch });
  const room = () => ({ t: 'room', code, open, mode, phase, host, players: [...players.values()].map(pub), in: startAt ? Math.max(0, Math.ceil((startAt - now()) / 1000)) : null, results, bots: wantBots, cup: cup && { on: cup.on, n: cup.n, of: CUP_ROUNDS, pts: cup.pts, next: cup.list?.[cup.n] ?? null, done: !!cup.done } });
  const say = () => tell(room());
  const goMessage = () => ({ t: 'go', mode, seed: game.seed, left: r2(game.left), gt: r2(game.t), ready: r2(game.ready), at: list().map((p) => [p.id, r2(p.x), r2(p.y), r2(p.z), r2(p.h), p.team ?? null, p.n ?? 0]), full: MODES[mode].full?.(game) ?? {}, v: MODES[mode].view(game) });
  const setBots = (n) => { const bots = [...players.values()].filter((p) => p.bot), want = Math.max(0, Math.min(n, (MODES[mode].max ?? MAX_PLAYERS) - people().length)); while (bots.length > want) players.delete(bots.pop().id); while (bots.length < want) { const used = new Set([...players.values()].map((p) => p.name)), name = BOT_NAMES.find((x) => !used.has(x)) ?? `Friend ${seq}`, b = { id: `b${++seq}`, name, avatar: { npc: seq * 7 + 3 }, bot: true, wins: 0, seed: random() }; players.set(b.id, b); bots.push(b); } };
  /** A host who blinks keeps the job; one who has been away for a while passes it on. */
  const pickHost = () => { const h = players.get(host); if (h && (h.send || now() - h.gone < 8000)) return; host = people().find((p) => p.send)?.id ?? host; };

  /** Puts a player's own screen right. Moves sent before they heard about it carry the old number and are ignored. */
  const fix = (p) => { p.n = (p.n ?? 0) + 1; p.was = null; send(p, { t: 'fix', x: p.x, y: p.y, z: p.z, h: p.h, n: p.n }); };
  const table = (seed, gone, arena = arenaFor(mode, seed)) => ({ mode, seed, arena, gone, world: solids(arena.boxes, gone), players, list, random: seeded((seed ^ 0x5bd1 ^ Math.floor(random() * 1e9)) >>> 0), t: 0, ready: 0, left: MODES[mode].secs, tell, over: false, finish() { game.over = true; }, put(p, to) { Object.assign(p, to, { vy: 0, hop: undefined }); p.base = to.y; p.slack = 2; p.moved = now(); fix(p); },
    /** Knocks somebody. Their own screen moves them; a computer player is moved here. */
    push(p, x, z, up = 0) { if (p.bot) { p.kx = x; p.kz = z; if (up && p.ground) { p.vy = up; p.ground = false; } } else p.slack = Math.min(9, p.slack + 3.5); tell({ t: 'ev', k: 'push', id: p.id, x: r2(x), z: r2(z), up }); } });
  /** A short burst forward. Anybody in the way is knocked aside. */
  const dash = (p, x, z) => { const d = Math.hypot(x, z); if (!d || !p.alive || p.safe || game.t < (p.dashed ?? -9) + DASH_WAIT) return; x /= d; z /= d; p.dashed = game.t; p.slack = Math.min(9, p.slack + 2.6); if (p.bot) { p.kx = x * 10; p.kz = z * 10; } tell({ t: 'ev', k: 'dash', id: p.id }); MODES[mode].dashed?.(game, p, x, z); for (const q of list()) { if (q === p || !q.alive || q.safe) continue; const dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz); if (l < 2.3 && Math.abs(q.y - p.y) < 1 && (l < 0.4 || (dx * x + dz * z) / l > 0.45) && !spared(game, q)) { game.push(q, x * 8.5, z * 8.5, 4); tell({ t: 'ev', k: 'knock', id: q.id, by: p.id }); } } };
  if (from) { const d = JSON.parse(from, full); ({ seq, host, phase, startAt, endAt, played, results, wantBots, open, mode, cup } = d); for (const p of d.players) players.set(p.id, { ...p, send: null, gone: p.bot ? 0 : now(), moved: now(), said: 0 }); if (d.game) { game = table(d.game.seed, d.game.gone); game.t = d.game.t; game.ready = d.game.ready ?? 0; game.left = d.game.left; game.s = d.game.s; game.blessed = d.game.blessed; } }

  function begin() {
    if (phase === 'play' || !people().some((p) => p.send)) return; startAt = 0; if (cup?.on) { if (!cup.list || cup.done) { const l = [...CUP_MODES]; for (let a = l.length - 1; a > 0; a--) { const b = Math.floor(random() * (a + 1)); [l[a], l[b]] = [l[b], l[a]]; } cup = { on: true, n: 0, pts: {}, list: l.slice(0, CUP_ROUNDS) }; } mode = cup.list[cup.n]; } setBots(wantBots); const rules = MODES[mode], seed = Math.floor(random() * 1e9), arena = arenaFor(mode, seed), gone = new Set();
    const max = rules.max ?? MAX_PLAYERS; let i = 0; for (const p of players.values()) { p.watch = i >= max; if (p.watch) continue; Object.assign(p, { flung: undefined, alive: true, safe: false, place: undefined, outAt: undefined, score: 0, vy: 0, ground: true, a: 0, hop: undefined, to: null, carry: 0, kit: 0, free: undefined, stun: 0, input: null, team: null, moved: now(), slack: 0, base: undefined, air: 0, nextPut: 0, plan: null, hp: MODES[mode].hearts ?? 0, kx: 0, kz: 0, dashed: -9, n: 0, g: 0, was: null, spot: undefined, car: null, gift: 0, giftTo: 0, high: -9 }); Object.assign(p, arena.spawns[i % arena.spawns.length]); i++; }
    if (rules.teams) { const order = list().sort((a, b) => !!a.bot - !!b.bot); order.forEach((p, k) => { p.team = k % 2; Object.assign(p, arena.spawns.filter((s) => (s.x > 0) === !!p.team)[Math.floor(k / 2) % 6]); }); }
    game = table(seed, gone, arena); game.ready = ready;
    rules.setup(game); phase = 'play'; results = null; last = now(); say(); tell(goMessage());
  }
  function end() {
    const order = MODES[mode].rank(game), rules = MODES[mode], team = rules.teams ? game.s.win : null; results = { mode, unit: rules.unit, team, score: game.s.score ?? null, theme: game.s.theme ?? null, won: rules.team ? !!game.s.won : null, rank: order.map((p) => ({ id: p.id, name: p.name, score: p.score, team: p.team ?? null, bot: !!p.bot, safe: !!p.safe, alive: p.alive })) };
    const winners = rules.team ? (game.s.won ? order : []) : rules.teams ? order.filter((p) => p.team === team) : order.slice(0, 1); winners.forEach((p) => p.wins++); phase = 'results'; endAt = now(); played = [mode, ...played].slice(0, 4); game = null; for (const p of [...players.values()]) if (!p.bot && !p.send) players.delete(p.id); pickHost();
    if (cup?.on) { order.forEach((p, i) => { const n = rules.teams ? (p.team === team ? 8 : 3) : CUP_POINTS[i] ?? 1; cup.pts[p.id] = (cup.pts[p.id] ?? 0) + n; }); if (++cup.n >= CUP_ROUNDS) cup.done = true; else { mode = cup.list[cup.n]; startAt = now() + 12_000; } }
    else if (open) { const next = MODE_IDS.filter((m) => !played.includes(m)); mode = next[Math.floor(random() * next.length)]; startAt = now() + 16_000; } tell({ t: 'end', results }); say();
  }
  return {
    code, get open() { return open; }, get mode() { return mode; }, get phase() { return phase; }, get host() { return host; }, players, get game() { return game; },
    get size() { return people().length; }, get live() { return people().filter((p) => p.send).length; }, get full() { return people().length >= MAX_PLAYERS; },
    /** Everything needed to carry on somewhere else. */
    pack: () => JSON.stringify({ seq, host, phase, startAt, endAt, played, results, wantBots, open, mode, cup, players: [...players.values()], game: game && { seed: game.seed, gone: game.gone, t: game.t, ready: game.ready, left: game.left, s: game.s, blessed: game.blessed } }, flat), tell,
    summary: () => ({ code, mode, phase, players: people().length }),
    join({ name, avatar, send: out, token }) {
      if (people().length >= MAX_PLAYERS) return null; const p = { id: `p${++seq}`, name, avatar, token, send: out, wins: 0, seed: random(), watch: phase === 'play', said: 0, gone: 0 };
      players.set(p.id, p); pickHost(); setBots(phase === 'play' ? [...players.values()].filter((x) => x.bot).length : wantBots); send(p, { t: 'in', id: p.id, token, code }); if (open && phase !== 'play' && !startAt) startAt = now() + 12_000; say(); if (phase === 'play') send(p, goMessage()); return p;
    },
    /** The same player on a new connection. Everything they need arrives again. */
    resume(token, out) { const p = people().find((x) => x.token === token); if (!p) return null; const was = p.send; p.send = out; p.gone = 0; pickHost(); send(p, { t: 'in', id: p.id, token, code, again: true }); say(); if (phase === 'play') { send(p, goMessage()); p.slack = 1e9; } return { p, was }; },
    /** A connection closed. The place is kept for a while in case they come back. */
    drop(p, out) { if (players.get(p.id) !== p || p.send !== out) return; p.send = null; p.gone = now(); pickHost(); say(); },
    leave(p) { if (!players.delete(p.id)) return; pickHost(); if (game) tell({ t: 'ev', k: 'left', id: p.id }); say(); },
    message(p, m) {
      const t = now();
      if (m.t === 'ping') { send(p, { t: 'pong', at: num(m.at, 0, 1e15, 0) }); return; }
      if (m.t === 'm') { if (phase !== 'play' || p.watch || p.bot || game.ready > 0 || (m.n !== undefined && m.n !== (p.n ?? 0))) return; const rules = MODES[mode], quick = p.gift === 2 && game.t < p.giftTo + 1 ? 1.36 : 1, run = (rules.speed ?? RUN) * quick * (rules.quick?.(p) ?? 1), x = num(m.x, -400, 400, p.x), y = num(m.y, -60, 400, p.y), z = num(m.z, -400, 400, p.z), dt = Math.min(1, (t - p.moved) / 1000); p.moved = t; p.slack = Math.min(Math.max(run * 0.75, p.slack), p.slack > 1e6 ? run * 0.75 : p.slack + dt * run * 1.25 + 0.05); const far = Math.hypot(x - p.x, z - p.z); const top = support(game.world, x, z, y), foot = Math.abs(y - top) < 0.15; // A spring or eagle's wings carry you higher than your own legs.
        if (p.gift === WINGS && game.t < p.giftTo + 1.6) p.high = Math.max(p.high, game.t); const near = game.world.near(x, z).some((b) => b.k === 'spring' && Math.abs(x - b.x) < b.w / 2 + 1.1 && Math.abs(z - b.z) < b.d / 2 + 1.1 && y > b.y + b.h - 0.4 && y < b.y + b.h + 2.6); if (near) p.flung = game.t; const lift = game.t - (p.flung ?? -9) < 2.4 ? 6.2 : game.t - p.high < 1.5 ? 3.9 : 2.2;
        if (foot && y - (p.base ?? y) < lift) p.base = y;
        // Somebody who jumps again the moment they land may never be heard from on the ground, so being just above a ledge they could reach counts.
        else if (top > (p.base ?? y) && top - p.base < lift - 0.3) p.base = top; if (far > p.slack + 0.6 || y > (p.base ?? y) + lift) { fix(p); return; } p.slack -= far; Object.assign(p, { x, y, z, h: num(m.h, -10, 10, p.h), a: num(m.a, 0, 9, 0) | 0 });
        // The time their screen was showing decides whether a flame or a wave caught them, so a slow line is never punished.
        const g = Math.max(p.g ?? 0, num(m.g, game.t - 1, game.t + 0.2, game.t)); if (rules.sweep && p.alive && !p.safe && p.was && g > p.g) rules.sweep(game, p, p.g, g, p.was); p.g = g; p.was = { x: p.x, y: p.y, z: p.z }; return; }
      if (m.t === 'act') { if (phase !== 'play' || p.watch || game.ready > 0) return; if (m.k === 'dash') { if (MODES[mode].dash) dash(p, num(m.x, -1, 1, 0), num(m.z, -1, 1, 0)); return; } MODES[mode].act?.(game, p, m); return; }
      if (m.t === 'say' || m.t === 'emote') { if (t - p.said < 700) return; p.said = t; if (m.t === 'say' && PHRASES[m.i]) tell({ t: 'ev', k: 'say', id: p.id, i: m.i | 0 }); else if (m.t === 'emote' && EMOTES.has(m.id)) tell({ t: 'ev', k: 'emote', id: p.id, e: m.id }); return; }
      if (p.id !== host) return;
      if (m.t === 'cup' && phase !== 'play' && !open) { cup = m.on ? { on: true, n: 0, pts: {}, list: null } : null; startAt = 0; say(); }
      else if (m.t === 'mode' && phase !== 'play' && MODES[m.mode] && !open) { mode = m.mode; cup = null; startAt = 0; setBots(wantBots); say(); }
      else if (m.t === 'bots' && phase !== 'play') { wantBots = Math.round(num(m.n, 0, 7, 0)); setBots(wantBots); say(); }
      else if (m.t === 'start' && phase !== 'play') begin();
    },
    tick() {
      const t = now(), dt = Math.min(0.25, (t - last) / 1000); last = t; let changed = false; for (const p of people()) if (!p.send && t - p.gone > KEEP_MS) { players.delete(p.id); if (game) tell({ t: 'ev', k: 'left', id: p.id }); changed = true; } const was = host; pickHost(); if (changed || host !== was) say();
      if (phase !== 'play') { if (startAt && t >= startAt) begin(); return; }
      const rules = MODES[mode]; if (game.ready > 0) { game.ready -= dt; for (const p of people()) p.moved = t; tell({ t: 's', left: r2(game.left), gt: 0, ready: r2(Math.max(0, game.ready)), ps: list().map((p) => [p.id, r2(p.x), r2(p.y), r2(p.z), r2(p.h), 0, 1, 0, p.kit, p.hp]), v: rules.view(game) }); return; }
      const before = game.t; game.t += dt; game.left -= dt; for (const p of list()) if (p.bot && p.alive && !p.safe) { const was = { x: p.x, y: p.y, z: p.z }; if (rules.dash && random() < dt * (mode === 'jericho' ? 0.12 : 0.35)) { const q = list().find((o) => o !== p && o.alive && Math.abs(o.y - p.y) < 1 && Math.hypot(o.x - p.x, o.z - p.z) < 2); if (q) dash(p, q.x - p.x, q.z - p.z); } rules.bot(game, p, dt); if (p.input) { for (let i = 0; i < 4; i++) { step(p, p.input, game.world, dt / 4, RUN * pace(game, p) * (rules.quick?.(p) ?? 1), p.gift === WINGS && game.t < p.giftTo ? HIGH_JUMP : JUMP); p.input.jump = false; } const v = Math.hypot(p.input.x, p.input.z); if (v > 0.1) p.h = Math.atan2(p.input.x, p.input.z); p.a = !p.ground ? 2 : v > 0.1 ? 1 : 0; } if (rules.sweep && p.alive) rules.sweep(game, p, before, game.t, was); }
      // Nobody can hang in the air by going quiet: after a moment with nothing underfoot, they fall.
      if (!rules.race) for (const p of list()) if (!p.bot && p.alive && !p.safe) { if (support(game.world, p.x, p.z, p.y + 0.1) > p.y - 0.25) p.air = 0; else if ((p.air = (p.air ?? 0) + dt) > 2.4 || !p.send) p.y -= 14 * dt; }
      // Going quiet is no way to dodge a flame either.
      if (rules.sweep) for (const p of people()) if (!p.watch && p.alive && !p.safe && game.t - (p.g ?? 0) > 1.1) { const g = game.t - 0.6, at = { x: p.x, y: p.y, z: p.z }; rules.sweep(game, p, p.g ?? 0, g, at); p.g = g; }
      // Whatever happens, nobody is left falling: games without a drop of their own bring you back.
      if (!rules.race) for (const p of list()) if (p.alive && !p.safe && p.y < -14) game.put(p, { ...game.arena.spawns[0] }); if (rules.blessings) blessings(game, rules.blessings); rules.tick(game, dt); if (!game.over && game.left <= 0 && !(rules.time?.(game))) game.over = true;
      tell({ t: 's', left: r2(Math.max(0, game.left)), gt: r2(game.t), ps: list().map((p) => [p.id, r2(p.x), r2(p.y), r2(p.z), r2(p.h), p.a, (p.alive ? 1 : 0) | (p.safe ? 2 : 0) | (p.carry ? 4 : 0), p.score, p.kit, p.hp, carried(game, p)]), b: blessView(game), v: rules.view(game) }); if (game.over) end();
    },
  };
}
