/** Every party on this server: making one, joining by code, quick match, coming back after a dropped connection. */
import { createParty, TICK } from './party.mjs';
import { MODES } from './modes.mjs';
import { cleanName, safeAvatar } from '../world-protocol.mjs';
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', MAX_ROOMS = 200, EMPTY_MS = 60_000;
export const cleanCode = (c) => String(c ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
export function createHub({ now = () => Date.now(), random = Math.random, id = () => globalThis.crypto.randomUUID() } = {}) {
  const parties = new Map(), empty = new Map();
  const newCode = () => { let c; do c = Array.from({ length: 5 }, () => LETTERS[Math.floor(random() * LETTERS.length)]).join(''); while (parties.has(c)); return c; };
  const make = (o) => { if (parties.size >= MAX_ROOMS) return null; const p = createParty({ code: newCode(), now, random, ...o }); parties.set(p.code, p); return p; };
  return {
    parties, get size() { return parties.size; },
    /** Feed one connection in. Returns { message, close }. `shut(why)` ends the connection. */
    connect(send, shut = () => {}) {
      let party = null, me = null, count = 0, since = now(); const no = (why, retry = false) => { send(JSON.stringify({ t: 'no', why, retry })); };
      const out = (s) => send(s);
      return {
        message(raw) {
          if (typeof raw !== 'string' || raw.length > 60_000) return; const t = now(); if (t - since > 1000) { since = t; count = 0; } if (++count > 60) { if (count > 400) shut('Too fast'); return; }
          let m; try { m = JSON.parse(raw); } catch { return; } if (!m || typeof m !== 'object') return;
          if (me) { if (m.t === 'bye') { party.leave(me); me = null; shut('Bye'); } else party.message(me, m); return; }
          if (m.t === 'rooms') { send(JSON.stringify({ t: 'rooms', list: [...parties.values()].filter((p) => p.open && !p.full && p.live).map((p) => p.summary()).slice(0, 20) })); return; }
          if (m.t !== 'hi') return;
          const who = { name: cleanName(m.name), avatar: safeAvatar(m.avatar), send: out, token: id() };
          if (m.want === 'resume') { party = parties.get(cleanCode(m.code)); const back = party?.resume(String(m.token), out); if (!back) { party = null; no('That game has finished.', true); return; } me = back.p; return; }
          if (m.want === 'create') { party = make({ mode: MODES[m.mode] ? m.mode : 'flood' }); if (!party) { no('The server is full. Try again soon.'); return; } }
          else if (m.want === 'quick') { party = [...parties.values()].filter((p) => p.open && !p.full && p.live).sort((a, b) => (a.phase === 'play') - (b.phase === 'play') || b.size - a.size)[0] ?? make({ mode: MODES[m.mode] ? m.mode : 'flood', open: true }); if (!party) { no('The server is full. Try again soon.'); return; } }
          else { party = parties.get(cleanCode(m.code)); if (!party) { no("There isn't a game with that code. Check it with your friend.", true); return; } }
          me = party.join(who); if (!me) { party = null; no('That game is full.'); }
        },
        close() { if (party && me) party.drop(me, out); },
      };
    },
    tick() { const t = now(); for (const [c, p] of parties) { p.tick(); if (p.live) empty.delete(c); else { if (!empty.has(c)) empty.set(c, t); if (t - empty.get(c) > EMPTY_MS) { parties.delete(c); empty.delete(c); } } } },
  };
}
export { TICK };
