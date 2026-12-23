/**
 * People in the lobbies. Each one always has something to do: look over a door and go through it,
 * sit down, queue at the desk, stop for a chat with friends, or wave to you. They find their own
 * way round the furniture and step round each other. Plain numbers only, so it can be tested.
 */
export interface Spot { x: number; z: number; h: number }
export interface Seat extends Spot { ax: number; az: number }
export interface CrowdPlan { cols: number; rows: number; open: (x: number, z: number) => boolean; n: number; seed?: number; doors?: Spot[]; seats?: Seat[]; sights?: Spot[]; queue?: Spot & { dx: number; dz: number; places: number }; middle?: Spot; slow?: number; greets?: string[]; chats?: string[][] }
type Task = "idle" | "door" | "seat" | "chat" | "queue" | "sight" | "wander" | "greet" | "held";
export interface Person { id: number; x: number; z: number; h: number; speed: number; moving: boolean; visible: boolean; seated: boolean; pose: string; prop: string | null; task: Task; say: { text: string; until: number } | null; speaking: boolean }
interface Mind extends Person { vx: number; vz: number; path: Spot[]; until: number; goal: Spot | null; stuck: number; best: number; tries: number; seat: Seat | null; group: Group | null; place: number; greeted: number; resume: { path: Spot[]; until: number; task: Task; pose: string; prop: string | null } | null; rest: number; door: Spot | null; pushed: boolean; down: number }
interface Group { x: number; z: number; r: number; who: Mind[]; begun: number; ends: number; turn: number; next: number; line: number; lines: string[] | null; laugh: boolean }
export interface Eye { x: number; z: number }
const R = 0.36, TAU = Math.PI * 2, wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const seeded = (s: number) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

export function createCrowd(plan: CrowdPlan) {
  const { cols, rows } = plan, rnd = seeded(plan.seed ?? 7), pick = <T,>(l: T[]) => l[Math.floor(rnd() * l.length)], between = (a: number, b: number) => a + rnd() * (b - a), W = cols, free: number[] = [], ok = new Uint8Array(cols * rows);
  for (let z = 0; z < rows; z++) for (let x = 0; x < cols; x++) if (plan.open(x + 0.5, z + 0.5)) { ok[z * W + x] = 1; free.push(z * W + x); }
  const clear = (x: number, z: number) => x > 0 && z > 0 && x < cols && z < rows && !!ok[Math.floor(z) * W + Math.floor(x)], fits = (x: number, z: number) => clear(x - R, z - R) && clear(x + R, z - R) && clear(x - R, z + R) && clear(x + R, z + R);
  const sees = (a: Eye, b: Eye) => { const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / 0.3); for (let i = 1; i < n; i++) if (!fits(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n)) return false; return true; };
  /** Shortest way over open floor, then pulled tight so nobody walks in steps. */
  function route(a: Eye, b: Eye): Spot[] | null {
    if (sees(a, b)) return [{ x: b.x, z: b.z, h: 0 }]; const near = (q: Eye) => { const cx = Math.floor(q.x), cz = Math.floor(q.z); let best = -1, d = 9; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const x = cx + i, z = cz + j; if (x < 0 || z < 0 || x >= cols || z >= rows || !ok[z * W + x]) continue; const l = Math.hypot(x + 0.5 - q.x, z + 0.5 - q.z); if (l < d) { d = l; best = z * W + x; } } return best; }, s = near(a), e = near(b); if (s < 0 || e < 0) return null;
    const from = new Int32Array(cols * rows).fill(-1), cost = new Float32Array(cols * rows).fill(1e9), ex = e % W, ez = Math.floor(e / W), buckets: number[][] = []; const add = (i: number, f: number) => { (buckets[Math.floor(f * 2)] ??= []).push(i); }; cost[s] = 0; from[s] = s; add(s, Math.hypot(ex - (s % W), ez - Math.floor(s / W))); const shut = new Uint8Array(cols * rows);
    find: for (let f = 0; f < buckets.length; f++) while (buckets[f]?.length) { const c = buckets[f].pop()!; if (shut[c]) continue; shut[c] = 1; if (c === e) break find; const x = c % W, z = Math.floor(c / W); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { if (!i && !j) continue; const X = x + i, Z = z + j; if (X < 0 || Z < 0 || X >= cols || Z >= rows) continue; const q = Z * W + X; if (!ok[q] || shut[q] || (i && j && (!ok[z * W + X] || !ok[Z * W + x]))) continue; const g = cost[c] + (i && j ? 1.414 : 1); if (g < cost[q]) { cost[q] = g; from[q] = c; add(q, Math.max(f / 2, g + Math.hypot(ex - X, ez - Z))); } } }
    if (from[e] < 0) return null; const back: Spot[] = [{ x: b.x, z: b.z, h: 0 }]; for (let c = e; c !== s; c = from[c]) back.push({ x: (c % W) + 0.5, z: Math.floor(c / W) + 0.5, h: 0 }); back.reverse(); const out: Spot[] = []; let at: Eye = a; for (let i = 0; i < back.length; ) { let far = i; for (let k = i + 1; k < back.length && k < i + 24; k++) if (sees(at, back[k])) far = k; out.push(back[far]); at = back[far]; i = far + 1; } return out;
  }
  const seats = plan.seats ?? [], doors = plan.doors ?? [], sights = plan.sights ?? [], taken = new Set<Seat>(), line: Mind[] = [], groups: Group[] = []; let t = 0, lastHello = -9, held = -1;
  const floor = (): Spot => { const c = pick(free); return { x: (c % W) + 0.5, z: Math.floor(c / W) + 0.5, h: rnd() * TAU }; };
  const spread = (used: Eye[]) => { let best = floor(), d = -1; for (let i = 0; i < 12; i++) { const q = floor(), l = Math.min(9, ...used.map((u) => Math.hypot(u.x - q.x, u.z - q.z))); if (l > d && fits(q.x, q.z)) { d = l; best = q; } } return best; };
  const people: Mind[] = []; for (let id = 0; id < plan.n; id++) { const q = spread(people); people.push({ id, x: q.x, z: q.z, h: q.h, speed: between(1.25, 1.95) * (plan.slow ?? 1), moving: false, visible: true, seated: false, pose: "idle", prop: null, task: "idle", say: null, speaking: false, vx: 0, vz: 0, path: [], until: between(0.2, 3), goal: null, stuck: 0, best: 1e9, tries: 0, seat: null, group: null, place: -1, greeted: -99, resume: null, rest: 0, door: null, pushed: false, down: 0 }); }
  /** Some people start sitting down, so the room never looks as if it just opened. */
  people.forEach((p, i) => { if (i % 4 === 1 && seats.length > i) { const s = pick(seats.filter((q) => !taken.has(q))); if (s) { taken.add(s); Object.assign(p, { seat: s, task: "seat", seated: true, x: s.x, z: s.z, h: s.h, until: between(5, 24) }); lounge(p); } } });
  function lounge(p: Mind) { const [pose, prop] = pick<[string, string | null]>([["sit", null], ["sit", null], ["sit-phone", "phone"], ["sit-eat", "sandwich"], ["sit-drink", "cup"]]); p.pose = pose; p.prop = prop; }
  const go = (p: Mind, to: Spot, task: Task) => { const w = route(p, to); if (!w) return false; Object.assign(p, { path: w, goal: to, task, pose: "idle", prop: null, stuck: 0, best: 1e9, speaking: false }); return true; };
  function leave(p: Mind) { if (p.seat) { const s = p.seat; taken.delete(s); p.seat = null; if (p.seated) { p.seated = false; p.x = s.ax; p.z = s.az; } } const i = line.indexOf(p); if (i >= 0) line.splice(i, 1); if (p.group) { const g = p.group; g.who.splice(g.who.indexOf(p), 1); p.group = null; if (g.who.length < 2) end(g); } p.place = -1; p.path = []; p.goal = null; p.pose = "idle"; p.prop = null; p.speaking = false; p.task = "idle"; p.door = null; }
  function end(g: Group) { const i = groups.indexOf(g); if (i >= 0) groups.splice(i, 1); for (const p of [...g.who]) { p.group = null; p.speaking = false; p.task = "idle"; p.path = []; p.prop = null; p.pose = g.begun ? pick(["wave", "wave", "highfive", "bow"]) : "idle"; p.until = t + (g.begun ? 1.5 : 0.4); } g.who = []; }
  function meet(p: Mind) { const old = groups.find((g) => g.who.length < 4 && Math.hypot(g.x - p.x, g.z - p.z) < 9 && (!g.begun || g.ends - t > 6)); if (old && rnd() < 0.4) { join(p, old); return true; }
    const friend = people.filter((q) => q !== p && q.visible && !q.group && !q.seated && (q.task === "idle" || q.task === "wander" || q.task === "sight") && Math.hypot(q.x - p.x, q.z - p.z) < 13).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; if (!friend) return false;
    for (let i = 0; i < 9; i++) { const k = i / 9, x = p.x + (friend.x - p.x) * (0.5 + (i % 2 ? k : -k) * 0.5) + (rnd() - 0.5) * i * 0.4, z = p.z + (friend.z - p.z) * (0.5 + (i % 2 ? k : -k) * 0.5) + (rnd() - 0.5) * i * 0.4; if (![0, 1, 2, 3].every((a) => fits(x + Math.cos(a * 1.57) * 1.15, z + Math.sin(a * 1.57) * 1.15)) || groups.some((g) => Math.hypot(g.x - x, g.z - z) < 3) || seats.some((s) => Math.hypot(s.ax - x, s.az - z) < 1.6) || doors.some((d) => Math.hypot(d.x - x, d.z - z) < 2.6)) continue; const g: Group = { x, z, r: 0.72, who: [], begun: 0, ends: t + 15, turn: 0, next: 0, line: 0, lines: plan.chats && rnd() < 0.75 ? pick(plan.chats) : null, laugh: false }; groups.push(g); leave(friend); join(p, g); join(friend, g); return !!p.group; }
    return false; }
  function join(p: Mind, g: Group) { leave(p); g.who.push(p); p.group = g; p.task = "chat"; g.r = 0.6 + g.who.length * 0.09; ring(g); }
  function ring(g: Group) { const base = Math.atan2(g.who[0].z - g.z, g.who[0].x - g.x), rest = g.who.slice(1).sort((a, b) => wrap(Math.atan2(a.z - g.z, a.x - g.x) - base + Math.PI) - wrap(Math.atan2(b.z - g.z, b.x - g.x) - base + Math.PI)); [g.who[0], ...rest].forEach((p, i, l) => { const a = base + (i / l.length) * TAU, to = { x: g.x + Math.cos(a) * g.r, z: g.z + Math.sin(a) * g.r, h: Math.atan2(-Math.cos(a), -Math.sin(a)) }; if (Math.hypot(p.x - to.x, p.z - to.z) > 0.2 && !go(p, to, "chat")) leave(p); else p.goal = to; }); }
  function choose(p: Mind) {
    leave(p); p.tries = 0; for (let i = 0; i < 6; i++) { const k = rnd();
      if (k < 0.24 && doors.length) { const d = pick(doors); if (people.filter((q) => q.door === d).length < 2 && go(p, { x: d.x + (rnd() - 0.5) * 1.6, z: d.z + 1.6 + rnd() * 1.1, h: d.h }, "door")) { p.door = d; return; } }
      else if (k < 0.42 && seats.length) { const near = seats.filter((s) => !taken.has(s)).sort((a, b) => Math.hypot(a.ax - p.x, a.az - p.z) - Math.hypot(b.ax - p.x, b.az - p.z)), s = near[Math.floor(rnd() * Math.min(8, near.length))]; if (s && go(p, { x: s.ax, z: s.az, h: s.h }, "seat")) { taken.add(s); p.seat = s; return; } }
      else if (k < 0.68) { if (meet(p)) return; }
      else if (k < 0.78 && plan.queue && line.length < plan.queue.places) { const q = plan.queue; line.push(p); p.place = line.length - 1; if (go(p, { x: q.x + q.dx * p.place, z: q.z + q.dz * p.place, h: q.h }, "queue")) return; line.splice(line.indexOf(p), 1); }
      else if (k < 0.9 && sights.length) { const s = pick(sights); if (go(p, { x: s.x + (rnd() - 0.5) * 1.8, z: s.z + (rnd() - 0.5) * 0.8, h: s.h }, "sight")) return; }
      else { const f = floor(); if (fits(f.x, f.z) && go(p, f, "wander")) return; } }
    p.until = t + between(1, 3);
  }
  const face = (p: Mind, h: number, dt: number, rate = 7) => { const d = wrap(h - p.h); p.h = wrap(p.h + Math.max(-rate * dt, Math.min(rate * dt, d))); };
  function arrived(p: Mind) { p.path = []; p.moving = false; if (p.goal && !p.seated) p.rest = p.goal.h;
    if (p.task === "seat" && p.seat) { p.seated = true; p.x = p.seat.x; p.z = p.seat.z; p.h = p.seat.h; lounge(p); p.until = t + between(9, 26); }
    else if (p.task === "door" && p.door) { p.pose = pick(["idle", "point", "think", "idle"]); p.until = t + between(1.6, 4.5); }
    else if (p.task === "sight") { const [pose, prop] = pick<[string, string | null]>([["photo", "camera"], ["phone", "phone"], ["drink", "cup"], ["point", null], ["think", null], ["read", "book"], ["eat", "bread"]]); p.pose = pose; p.prop = prop; p.until = t + between(3.5, 8); }
    else if (p.task === "wander") { p.pose = pick(["idle", "idle", "phone", "yawn", "sway"]); p.prop = p.pose === "phone" ? "phone" : null; p.until = t + between(1.2, 4); } }
  function walk(p: Mind, dt: number, eyes: Eye[]) {
    const to = p.path[0], dx = to.x - p.x, dz = to.z - p.z, d = Math.hypot(dx, dz), last = p.path.length === 1; if (d < (last ? 0.12 : 0.4)) { p.path.shift(); p.best = 1e9; if (!p.path.length) arrived(p); return; }
    let ax = dx / d, az = dz / d; const pace = p.speed * (last ? Math.min(1, 0.35 + d * 0.9) : 1); let slow = 1;
    // Look ahead: pass on the right of anybody coming, and drop back behind somebody slower.
    const by = (x: number, z: number, wide: number) => { const ox = x - p.x, oz = z - p.z, l = Math.hypot(ox, oz); if (l > 1.9 || l < 1e-3) return; const ahead = (ox * dx + oz * dz) / (l * d); if (l < wide) { const f = (wide - l) / wide; ax -= (ox / l) * f * 1.7; az -= (oz / l) * f * 1.7; } if (ahead > 0.55 && l < d + 0.3) { const f = (1.9 - l) / 1.9, side = Math.sign(ox * dz - oz * dx) || 1, s = Math.abs(ox * dz - oz * dx) / (l * d) < 0.16 ? 1 : side; ax += (-dz / d) * f * 1.25 * s; az += (dx / d) * f * 1.25 * s; if (l < 0.95) slow = Math.min(slow, 0.55); } };
    for (const q of people) if (q !== p && q.visible && !(q.seated && p.seat) && !(p.group && q.group === p.group && d < 1)) by(q.x, q.z, 0.8); for (const e of eyes) by(e.x, e.z, 1.05);
    const l = Math.hypot(ax, az) || 1, ease = Math.min(1, dt * 7); p.vx += ((ax / l) * pace * slow - p.vx) * ease; p.vz += ((az / l) * pace * slow - p.vz) * ease;
    const nx = p.x + p.vx * dt, nz = p.z + p.vz * dt, now = fits(p.x, p.z), can = (x: number, z: number) => fits(x, z) || (!now && clear(x, z)); if (can(nx, nz)) { p.x = nx; p.z = nz; } else if (can(nx, p.z)) { p.x = nx; p.vz = 0; } else if (can(p.x, nz)) { p.z = nz; p.vx = 0; } else { p.vx *= 0.4; p.vz *= 0.4; }
    const v = Math.hypot(p.vx, p.vz); p.moving = v > 0.25; if (p.moving) face(p, Math.atan2(p.vx, p.vz), dt, 6.5);
    if (d < p.best - 0.12) { p.best = d; p.stuck = 0; } else if ((p.stuck += dt) > 1.6) { p.stuck = 0; p.best = 1e9; if (last && d < 0.7 && p.task !== "seat") { arrived(p); return; } if (++p.tries > 3) { choose(p); return; } const w = p.goal && route(p, p.goal); if (w) p.path = w; else choose(p); }
  }
  function talk(g: Group) {
    const here = g.who.filter((p) => !p.path.length); if (!g.begun) { if (here.length >= 2 && here.length === g.who.length) { g.begun = t; g.ends = t + between(9, 19); g.next = t; g.turn = Math.floor(rnd() * g.who.length); } else if (t > g.ends) end(g); return; }
    if (t > g.ends || here.length < 2) { if (t > g.ends || g.who.length < 2) end(g); return; }
    if (t >= g.next) { g.turn = (g.turn + 1) % g.who.length; g.laugh = rnd() < 0.2; g.next = t + between(1.9, 3.3); const who = g.who[g.turn]; g.who.forEach((p) => { if (p.path.length) return; const speaks = p === who; p.speaking = speaks && !g.laugh; p.pose = g.laugh ? pick(["laugh", "laugh", "clap"]) : speaks ? pick(["talk", "talk", "point", "talk", "shrug"]) : rnd() < 0.16 ? "think" : "idle"; }); if (g.lines && !g.laugh && !who.path.length && g.line < g.lines.length) who.say = { text: g.lines[g.line++], until: g.next + 0.2 }; }
    const s = g.who[g.turn]; for (const p of g.who) if (!p.path.length) { const o = p === s ? { x: g.x, z: g.z } : s; p.rest = Math.atan2(o.x - p.x, o.z - p.z); }
  }
  return {
    people: people as Person[], groups, get time() { return t; },
    /** Somebody you are talking to stays put and looks at you. */
    hold(id: number) { held = id; },
    /** You walked into somebody: they give way. */
    nudge(id: number, x: number, z: number) { const p = people[id]; if (!p || p.seated) return; if (fits(p.x + x, p.z + z)) { p.x += x; p.z += z; } p.pushed = true; },
    /** Knocked over: they stay where they fell for a moment, then get on with their day. */
    fall(id: number, secs: number) { const p = people[id]; if (!p) return; leave(p); p.down = t + secs; p.moving = false; p.until = t + secs + 0.5; },
    step(dt: number, eyes: Eye[] = []) {
      dt = Math.min(0.1, dt); t += dt; for (const g of [...groups]) talk(g); const you = eyes[0];
      if (held < 0 && you && t - lastHello > 6 && plan.greets?.length) { const p = people.find((q) => q.visible && !q.seated && !q.group && q.task !== "queue" && q.task !== "greet" && t - q.greeted > 45 && Math.hypot(q.x - you.x, q.z - you.z) < 3.4 && Math.hypot(q.x - you.x, q.z - you.z) > 0.9); if (p) { lastHello = t; p.greeted = t; p.resume = { path: p.path, until: Math.max(0.4, p.until - t), task: p.task, pose: p.pose, prop: p.prop }; Object.assign(p, { path: [], task: "greet", pose: "wave", prop: null, until: t + 3.4, moving: false, vx: 0, vz: 0, say: { text: pick(plan.greets), until: t + 3.4 }, speaking: true }); } }
      for (const p of people) {
        if (p.say && p.say.until < t) p.say = null; if (!p.visible) { if (t > p.until) { const d = pick(doors); Object.assign(p, { visible: true, x: d.x, z: d.z + 0.4, h: 0, vx: 0, vz: 0, task: "idle", door: null }); if (!go(p, { x: d.x + (rnd() - 0.5) * 2, z: d.z + 3.4, h: 0 }, "wander")) choose(p); } continue; }
        if (p.down > t) { p.moving = false; continue; }
        if (p.id === held && you) { if (p.task !== "held" && !p.seated) { if (p.task === "greet") p.resume = null; leave(p); p.task = "held"; } p.moving = false; p.pose = p.seated ? "sit" : "talk"; p.prop = null; if (!p.seated) face(p, Math.atan2(you.x - p.x, you.z - p.z), dt); p.until = t + 0.6; continue; } if (p.task === "held") p.task = "idle";
        if (p.task === "greet") { if (you) face(p, Math.atan2(you.x - p.x, you.z - p.z), dt); if (t > p.until) { const r = p.resume; p.resume = null; p.speaking = false; if (r && r.task !== "idle") { Object.assign(p, { task: r.task, path: r.path, pose: r.pose, prop: r.prop, until: t + r.until, best: 1e9, stuck: 0 }); if (r.path.length && p.goal) p.path = route(p, p.goal) ?? r.path; } else choose(p); } continue; }
        if (p.path.length) { walk(p, dt, eyes); if (p.path.length || p.seated) continue; } p.moving = false; p.vx = p.vz = 0; if (p.seated) { if (t > p.until) choose(p); continue; }
        if (p.pushed && p.goal && p.group && Math.hypot(p.x - p.goal.x, p.z - p.goal.z) > 0.5) go(p, p.goal, p.task); p.pushed = false;
        // Nobody stands inside anybody else.
        for (const q of people) if (q !== p && q.visible && !q.seated && !q.path.length) { const dx = p.x - q.x, dz = p.z - q.z, l = Math.hypot(dx, dz); if (l < 0.72) { const a = l > 1e-3 ? Math.atan2(dz, dx) : p.id, m = (0.72 - l) * Math.min(1, dt * 5), x = p.x + Math.cos(a) * m, z = p.z + Math.sin(a) * m; if (fits(x, z)) { p.x = x; p.z = z; } } }
        if (p.group) { face(p, p.rest, dt, 5); continue; } if (p.goal) face(p, p.rest, dt, 5);
        if (p.task === "queue" && plan.queue) { const q = plan.queue, i = line.indexOf(p); if (i < p.place) { p.place = i; go(p, { x: q.x + q.dx * i, z: q.z + q.dz * i, h: q.h }, "queue"); p.until = 0; continue; } if (i === 0) { if (!p.until || p.until < 1) { p.until = t + between(4, 7); p.pose = "talk"; } else if (t > p.until) { choose(p); } } else { p.until = 0; p.pose = (Math.floor(t / 5) + p.id) % 4 ? "idle" : "phone"; p.prop = p.pose === "phone" ? "phone" : null; } continue; }
        if (t > p.until) { if (p.task === "door" && p.door && rnd() < 0.6) { const d = p.door; if (Math.hypot(p.x - d.x, p.z - d.z) > 0.7) { if (go(p, { x: d.x, z: d.z + 0.45, h: d.h }, "door")) { p.door = d; p.until = -1; continue; } } } choose(p); }
      }
      // Through a door: whoever has walked right up to one is gone for a while.
      for (const p of people) if (p.visible && p.task === "door" && p.door && !p.path.length && Math.hypot(p.x - p.door.x, p.z - p.door.z) < 0.75) { p.visible = false; p.moving = false; p.door = null; p.task = "idle"; p.pose = "idle"; p.prop = null; p.goal = null; p.until = t + between(4, 14); }
    },
  };
}
export type LobbyCrowd = ReturnType<typeof createCrowd>;
