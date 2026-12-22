/**
 * One party: a lobby, a round of a mode, the results, and round again. It knows nothing about
 * sockets, so it runs on the live server and, with computer players, inside the game offline.
 *
 * In   hi (handled by the hub)  m {x,y,z,h,a}  act {k,…}  mode {mode}  start  bots {n}  say {i}  emote {id}  ping {at}  bye
 * Out  room  go  s {left,ps,v}  ev  fix  end  pong
 */
import { arenaFor } from './arenas.mjs';
import { PHRASES } from './content.mjs';
import { MODES, MODE_IDS } from './modes.mjs';
import { RUN, seeded, solids, step, support } from './physics.mjs';
export const TICK = 100, MAX_PLAYERS = 12, KEEP_MS = 45_000, BOT_NAMES = ['Micah', 'Tabitha', 'Silas', 'Joanna', 'Asher', 'Phoebe', 'Titus', 'Naomi', 'Jared', 'Lydia', 'Caleb', 'Susanna'];
const num = (v, lo, hi, d) => (Number.isFinite(+v) ? Math.max(lo, Math.min(hi, +v)) : d), r2 = (n) => Math.round(n * 100) / 100;
const EMOTES = new Set(['wave', 'dance', 'clap', 'cheer', 'spin', 'bow', 'love', 'worship', 'laugh', 'pray', 'leap', 'sway']);

/** Sets and maps survive the trip to another machine; anything pointing into the arena is worked out again there. */
const flat = (k, v) => (v instanceof Set ? { $set: [...v] } : v instanceof Map ? { $map: [...v] } : k === 'send' || k === 'to' || k === 'input' ? undefined : v), full = (k, v) => (v && typeof v === 'object' ? (v.$set ? new Set(v.$set) : v.$map ? new Map(v.$map) : v) : v);
export function createParty({ code, mode = 'flood', open = false, now = () => Date.now(), random = Math.random, from = null }) {
  const players = new Map(); let seq = 0, host = null, phase = 'lobby', game = null, startAt = 0, endAt = 0, last = now(), played = [], results = null, wantBots = open ? 5 : 0;
  if (!MODES[mode]) mode = 'flood';
  const send = (p, m) => { if (p.send) try { p.send(JSON.stringify(m)); } catch { /* it will close */ } };
  const tell = (m) => { const s = JSON.stringify(m); for (const p of players.values()) if (p.send) try { p.send(s); } catch { /* it will close */ } };
  const people = () => [...players.values()].filter((p) => !p.bot), list = () => [...players.values()].filter((p) => !p.watch);
  const pub = (p) => ({ id: p.id, name: p.name, avatar: p.avatar, bot: !!p.bot, away: !p.bot && !p.send, wins: p.wins, team: p.team ?? null, watch: !!p.watch });
  const room = () => ({ t: 'room', code, open, mode, phase, host, players: [...players.values()].map(pub), in: startAt ? Math.max(0, Math.ceil((startAt - now()) / 1000)) : null, results, bots: wantBots });
  const say = () => tell(room());
  const goMessage = () => ({ t: 'go', mode, seed: game.seed, left: r2(game.left), at: list().map((p) => [p.id, r2(p.x), r2(p.y), r2(p.z), r2(p.h), p.team ?? null]), full: MODES[mode].full?.(game) ?? {}, v: MODES[mode].view(game) });
  const setBots = (n) => { const bots = [...players.values()].filter((p) => p.bot), want = Math.max(0, Math.min(n, (MODES[mode].max ?? MAX_PLAYERS) - people().length)); while (bots.length > want) players.delete(bots.pop().id); while (bots.length < want) { const used = new Set([...players.values()].map((p) => p.name)), name = BOT_NAMES.find((x) => !used.has(x)) ?? `Friend ${seq}`, b = { id: `b${++seq}`, name, avatar: { npc: seq * 7 + 3 }, bot: true, wins: 0, seed: random() }; players.set(b.id, b); bots.push(b); } };
  /** A host who blinks keeps the job; one who has been away for a while passes it on. */
  const pickHost = () => { const h = players.get(host); if (h && (h.send || now() - h.gone < 8000)) return; host = people().find((p) => p.send)?.id ?? host; };

  const table = (seed, gone, arena = arenaFor(mode, seed)) => ({ mode, seed, arena, gone, world: solids(arena.boxes, gone), players, list, random: seeded((seed ^ 0x5bd1 ^ Math.floor(random() * 1e9)) >>> 0), t: 0, left: MODES[mode].secs, tell, over: false, finish() { game.over = true; }, put(p, to) { Object.assign(p, to, { vy: 0, hop: undefined }); p.base = to.y; p.slack = 1e9; send(p, { t: 'fix', x: to.x, y: to.y, z: to.z, h: to.h }); } });
  if (from) { const d = JSON.parse(from, full); ({ seq, host, phase, startAt, endAt, played, results, wantBots, open, mode } = d); for (const p of d.players) players.set(p.id, { ...p, send: null, gone: p.bot ? 0 : now(), moved: now(), said: 0 }); if (d.game) { game = table(d.game.seed, d.game.gone); game.t = d.game.t; game.left = d.game.left; game.s = d.game.s; } }

  function begin() {
    if (phase === 'play' || !people().some((p) => p.send)) return; startAt = 0; setBots(wantBots); const rules = MODES[mode], seed = Math.floor(random() * 1e9), arena = arenaFor(mode, seed), gone = new Set();
    const max = rules.max ?? MAX_PLAYERS; let i = 0; for (const p of players.values()) { p.watch = i >= max; if (p.watch) continue; Object.assign(p, { alive: true, safe: false, place: undefined, outAt: undefined, score: 0, vy: 0, ground: true, a: 0, hop: undefined, to: null, carry: 0, kit: 0, free: undefined, stun: 0, input: null, team: null, moved: now(), slack: 0, base: undefined, air: 0, nextPut: 0, plan: null }); Object.assign(p, arena.spawns[i % arena.spawns.length]); i++; }
    if (rules.teams) { const order = list().sort((a, b) => !!a.bot - !!b.bot); order.forEach((p, k) => { p.team = k % 2; Object.assign(p, arena.spawns.filter((s) => (s.x > 0) === !!p.team)[Math.floor(k / 2) % 6]); }); }
    game = table(seed, gone, arena);
    rules.setup(game); phase = 'play'; results = null; last = now(); say(); tell(goMessage());
  }
  function end() {
    const order = MODES[mode].rank(game), rules = MODES[mode], team = rules.teams ? game.s.win : null; results = { mode, unit: rules.unit, team, score: game.s.score ?? null, theme: game.s.theme ?? null, rank: order.map((p) => ({ id: p.id, name: p.name, score: p.score, team: p.team ?? null, bot: !!p.bot, safe: !!p.safe, alive: p.alive })) };
    const winners = rules.teams ? order.filter((p) => p.team === team) : order.slice(0, 1); winners.forEach((p) => p.wins++); phase = 'results'; endAt = now(); played = [mode, ...played].slice(0, 4); game = null; for (const p of [...players.values()]) if (!p.bot && !p.send) players.delete(p.id); pickHost();
    if (open) { const next = MODE_IDS.filter((m) => !played.includes(m)); mode = next[Math.floor(random() * next.length)]; startAt = now() + 16_000; } tell({ t: 'end', results }); say();
  }
  return {
    code, get open() { return open; }, get mode() { return mode; }, get phase() { return phase; }, get host() { return host; }, players, get game() { return game; },
    get size() { return people().length; }, get live() { return people().filter((p) => p.send).length; }, get full() { return people().length >= MAX_PLAYERS; },
    /** Everything needed to carry on somewhere else. */
    pack: () => JSON.stringify({ seq, host, phase, startAt, endAt, played, results, wantBots, open, mode, players: [...players.values()], game: game && { seed: game.seed, gone: game.gone, t: game.t, left: game.left, s: game.s } }, flat), tell,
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
      if (m.t === 'm') { if (phase !== 'play' || p.watch || p.bot) return; const x = num(m.x, -400, 400, p.x), y = num(m.y, -60, 400, p.y), z = num(m.z, -400, 400, p.z), dt = Math.min(1, (t - p.moved) / 1000); p.moved = t; p.slack = Math.min(4, p.slack > 1e6 ? 4 : p.slack + dt * RUN * 1.25 + 0.05); const far = Math.hypot(x - p.x, z - p.z); const foot = Math.abs(y - support(game.world, x, z, y)) < 0.15; if (foot && y - (p.base ?? y) < 2.2) p.base = y; if (far > p.slack + 0.6 || y > (p.base ?? y) + 2.2) { send(p, { t: 'fix', x: p.x, y: p.y, z: p.z, h: p.h }); return; } p.slack = Math.max(0, p.slack - far); Object.assign(p, { x, y, z, h: num(m.h, -10, 10, p.h), a: num(m.a, 0, 9, 0) | 0 }); return; }
      if (m.t === 'act') { if (phase === 'play' && !p.watch) MODES[mode].act?.(game, p, m); return; }
      if (m.t === 'say' || m.t === 'emote') { if (t - p.said < 700) return; p.said = t; if (m.t === 'say' && PHRASES[m.i]) tell({ t: 'ev', k: 'say', id: p.id, i: m.i | 0 }); else if (m.t === 'emote' && EMOTES.has(m.id)) tell({ t: 'ev', k: 'emote', id: p.id, e: m.id }); return; }
      if (p.id !== host) return;
      if (m.t === 'mode' && phase !== 'play' && MODES[m.mode] && !open) { mode = m.mode; setBots(wantBots); say(); }
      else if (m.t === 'bots' && phase !== 'play') { wantBots = Math.round(num(m.n, 0, 7, 0)); setBots(wantBots); say(); }
      else if (m.t === 'start' && phase !== 'play') begin();
    },
    tick() {
      const t = now(), dt = Math.min(0.25, (t - last) / 1000); last = t; let changed = false; for (const p of people()) if (!p.send && t - p.gone > KEEP_MS) { players.delete(p.id); if (game) tell({ t: 'ev', k: 'left', id: p.id }); changed = true; } const was = host; pickHost(); if (changed || host !== was) say();
      if (phase !== 'play') { if (startAt && t >= startAt) begin(); return; }
      const rules = MODES[mode]; game.t += dt; game.left -= dt; for (const p of list()) if (p.bot && p.alive && !p.safe) { rules.bot(game, p, dt); if (p.input) { for (let i = 0; i < 4; i++) { step(p, p.input, game.world, dt / 4); p.input.jump = false; } const v = Math.hypot(p.input.x, p.input.z); if (v > 0.1) p.h = Math.atan2(p.input.x, p.input.z); p.a = !p.ground ? 2 : v > 0.1 ? 1 : 0; } }
      // Nobody can hang in the air by going quiet: after a moment with nothing underfoot, they fall.
      for (const p of list()) if (!p.bot && p.alive && !p.safe) { if (support(game.world, p.x, p.z, p.y + 0.1) > p.y - 0.25) p.air = 0; else if ((p.air = (p.air ?? 0) + dt) > 2.4 || !p.send) p.y -= 14 * dt; }
      rules.tick(game, dt); if (!game.over && game.left <= 0 && !(rules.time?.(game))) game.over = true;
      tell({ t: 's', left: r2(Math.max(0, game.left)), ps: list().map((p) => [p.id, r2(p.x), r2(p.y), r2(p.z), r2(p.h), p.a, (p.alive ? 1 : 0) | (p.safe ? 2 : 0) | (p.carry ? 4 : 0), p.score, p.kit]), v: rules.view(game) }); if (game.over) end();
    },
  };
}
