/**
 * Every party on this machine: making one, joining by code, quick match, and coming back.
 *
 * A live host may be several machines, and new connections can start landing on a different one.
 * So a party can move. `store` is a small cache all the machines share: a party's machine keeps a
 * recent copy there. Somebody who lands on the wrong machine knocks again until they reach the
 * right one; the party only moves when its machine has stopped being given new connections, since
 * moving it for every arrival would have it bouncing about. When it does move, everyone follows. With one machine the store is just this process's own memory.
 */
import { createParty, TICK } from './party.mjs';
import { MODES } from './modes.mjs';
import { RULES_VERSION } from './content.mjs';
import { cleanName, safeAvatar } from '../world-protocol.mjs';
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', MAX_ROOMS = 200, EMPTY_MS = 60_000, COPY_MS = 8_000, ASK_MS = 1_500, QUIET_MS = 5_000, CLAIM_MS = 250, CHECK_MS = 4_000, STALE_MS = 18_000;
export const cleanCode = (c) => String(c ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
export const memoryStore = () => { const m = new Map(); return { async get(k) { return m.get(k) ?? null; }, async set(k, v) { m.set(k, v); if (m.size > 2000) m.delete(m.keys().next().value); }, async delete(k) { m.delete(k); } }; };
export function createHub({ now = () => Date.now(), random = Math.random, id = () => globalThis.crypto.randomUUID(), store = null, name = 'here', ready = undefined } = {}) {
  let reached = -1e9; const parties = new Map(), empty = new Map(), taking = new Map();
  const quietly = (p) => Promise.resolve(p).catch((e) => { console.error('party store', e?.message); return null; });
  const newCode = () => { let c; do c = Array.from({ length: 5 }, () => LETTERS[Math.floor(random() * LETTERS.length)]).join(''); while (parties.has(c)); return c; };
  const make = (o) => { if (parties.size >= MAX_ROOMS) return null; const p = createParty({ code: newCode(), now, random, ready, ...o }); parties.set(p.code, p); copy(p); return p; };
  /** Leaves a copy for the other machines. `loose` means whoever asks next may have it. */
  const copy = (p, loose = false) => { p.copied = now(); p.born ??= now(); return store ? quietly(store.set(`party:${p.code}`, { at: now(), by: name, loose, live: !!p.live, state: p.pack() })) : null; };
  /** Gives a party up: the copy goes out first, then everyone is told to come and find it. */
  const release = async (p) => { if (p.going) return; p.going = true; await copy(p, true); if (parties.get(p.code) === p) { parties.delete(p.code); p.tell({ t: 'move' }); } };
  /** Takes a party over, if its machine has let it go or gone quiet. */
  const take = (code) => { if (!store || parties.size >= MAX_ROOMS) return null; if (!taking.has(code)) taking.set(code, (async () => { const c = await quietly(store.get(`party:${code}`)); if (parties.has(code)) return parties.get(code); if (!c?.state || !(c.loose || now() - c.at > STALE_MS || c.by === name)) {
      if (c?.state) { const a = await quietly(store.get(`ask:${code}`)), t = now(); await quietly(store.set(`ask:${code}`, { at: t, since: a && t - a.at < 3000 ? a.since : t })); return 'elsewhere'; } return null; } const p = createParty({ code, now, random, ready, from: c.state }); await copy(p);
    // Two machines can reach for the same party at once. The last to write its name has it; the other steps back.
    if (c.by !== name) { await new Promise((r) => setTimeout(r, CLAIM_MS)); const w = await quietly(store.get(`party:${code}`)); if (w && w.by !== name) return 'elsewhere'; }
    parties.set(code, p); return p; })().finally(() => taking.delete(code))); return taking.get(code); };
  /** If two copies of a party are ever running, exactly one stays: the machine whose name sorts first, unless nobody is on it. */
  const settle = (p) => quietly(store.get(`party:${p.code}`)).then((c) => { if (!c || c.by === name || p.going || parties.get(p.code) !== p) return; if (!c.loose && now() - c.at < STALE_MS && c.at > p.born && c.live && c.by < name) { p.going = true; parties.delete(p.code); p.tell({ t: 'move' }); } else void copy(p); });
  const find = async (code) => parties.get(code) ?? (code.length === 5 ? await take(code) : null);
  const openList = async () => { const l = (await quietly(store?.get('open'))) ?? {}; return Object.fromEntries(Object.entries(l).filter(([, v]) => now() - v.at < 25_000)); };
  let listed = 0;
  return {
    parties, get size() { return parties.size; },
    /** Feed one connection in. Returns { message, close }. `shut(why)` ends the connection. */
    connect(send, shut = () => {}) {
      reached = now();
      let party = null, me = null, count = 0, since = now(), busy = false, begged = 0, closed = false; const no = (why, retry = false, more = {}) => { send(JSON.stringify({ t: 'no', why, retry, ...more })); };
      const out = (s) => send(s), seat = (p) => { if (!p) { party = null; return; } me = p; if (closed) party.drop(me, out); };
      const enter = async (m) => {
        const who = { name: cleanName(m.name), avatar: safeAvatar(m.avatar), send: out, token: id() }, code = cleanCode(m.code);
        if (m.want === 'resume') { const f = await find(code); party = f === 'elsewhere' ? null : f; const back = party?.resume(String(m.token), out); if (!back) { if (f === 'elsewhere') { no('Finding your game…', true, { there: true }); return; } no('That game has finished.', true, party ? { stranger: true } : {}); party = null; return; } seat(back.p); return; }
        if (m.want === 'create') { party = make({ mode: MODES[m.mode] ? m.mode : 'flood' }); if (!party) { no('The server is full. Try again soon.'); return; } }
        else if (m.want === 'quick') { const near = [...parties.values()].filter((p) => p.open && !p.full && p.live && !p.going).sort((a, b) => (a.phase === 'play') - (b.phase === 'play') || b.size - a.size)[0]; const far = !near && store ? Object.entries(await openList()).find(([c, v]) => v.by !== name && v.n < 11 && !parties.has(c)) : null; if (far && !m.last) { no('Finding a game…', true, { code: far[0] }); return; } party = near ?? make({ mode: MODES[m.mode] ? m.mode : 'flood', open: true }); if (!party) { no('The server is full. Try again soon.'); return; } }
        else { const f = await find(code); if (f === 'elsewhere') { no('Finding your game…', true, { there: true }); return; } party = f; if (!party) { no("There isn't a game with that code. Check it with your friend.", true); return; } }
        const p = party.join(who); if (!p) { party = null; no('That game is full.'); return; } seat(p);
      };
      return {
        message(raw) {
          if (typeof raw !== 'string' || raw.length > 60_000) return; const t = now(); if (t - since > 1000) { since = t; count = 0; } if (++count > 60) { if (count > 400) shut('Too fast'); return; }
          let m; try { m = JSON.parse(raw); } catch { return; } if (!m || typeof m !== 'object') return;
          if (me) { if (m.t === 'bye') { party.leave(me); me = null; shut('Bye'); } else if (m.t === 'letgo') { if (store && (now() - reached > QUIET_MS || ++begged > 5)) void release(party); } else party.message(me, m); return; }
          if (m.t === 'rooms') { send(JSON.stringify({ t: 'rooms', list: [...parties.values()].filter((p) => p.open && !p.full && p.live).map((p) => p.summary()).slice(0, 20) })); return; }
          if (m.t !== 'hi' || busy) return; if (Number(m.v ?? 1) !== RULES_VERSION) { no('The games have been upgraded. Reload the page, or get the newest app, to play online. Practising offline still works.'); return; } busy = true; return enter(m).catch((e) => { console.error('party enter', e); no('Something went wrong. Try again.', true); }).finally(() => { busy = false; });
        },
        close() { closed = true; if (party && me) party.drop(me, out); },
      };
    },
    tick() {
      const t = now(); for (const [c, p] of parties) { p.tick(); if (store && !p.going && p.live) { if (t - (p.checked ?? 0) > CHECK_MS) { p.checked = t; void settle(p).then(() => { if (!p.going && now() - p.copied > COPY_MS - CHECK_MS) copy(p); }); } if (t - (p.asked ?? 0) > ASK_MS) { p.asked = t; void quietly(store.get(`ask:${c}`)).then((a) => { const n = now(), long = a ? a.at - (a.since ?? a.at) : 0; if (a && n - a.at < 4000 && !p.going && (long > 10_000 || (long > 1200 && n - reached > QUIET_MS))) { void quietly(store.delete(`ask:${c}`)); void release(p); } }); } }
        if (p.live) empty.delete(c); else { if (!empty.has(c)) empty.set(c, t); if (t - empty.get(c) > EMPTY_MS) { parties.delete(c); empty.delete(c); } } }
      if (store && t - listed > 8000) { listed = t; const mine = [...parties.values()].filter((p) => p.open && p.live && !p.going); if (mine.length) void openList().then((l) => quietly(store.set('open', { ...l, ...Object.fromEntries(mine.map((p) => [p.code, { at: t, n: p.size, by: name }])) }))); }
    },
  };
}
export { TICK };
