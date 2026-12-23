/**
 * Blessings: things found in most of the games that help for a little while. One set of rules for
 * every game, so a player only has to learn them once.
 */
export const BLESSINGS = [null,
  { id: 'wings', name: "Eagle's wings", line: 'Jump twice as high', ref: 'Isaiah 40:31', secs: 9, colour: '#8fd0f2' },
  { id: 'feet', name: "Hinds' feet", line: 'Run faster', ref: 'Psalm 18:33', secs: 8, colour: '#8fd45f' },
  { id: 'shield', name: 'Shield of faith', line: 'Blocks the next hit', ref: 'Ephesians 6:16', secs: 40, colour: '#ffd257' },
  { id: 'trumpet', name: 'Trumpet blast', line: 'Pushes everyone back', ref: 'Joshua 6:20', secs: 0, colour: '#ff9a5a' }];
export const WINGS = 1, FEET = 2, SHIELD_OF_FAITH = 3, TRUMPET = 4, FAST = 1.32, HIGH_JUMP = 11.6, AGAIN = 11;
const r1 = (n) => Math.round(n * 10) / 10;
export const has = (g, p, k) => p.gift === k && g.t < (p.giftTo ?? 0);
export const pace = (g, p) => (has(g, p, FEET) ? FAST : 1);
/** Uses up a shield if they have one. Returns true when it took the hit. */
export function spared(g, p) { if (!has(g, p, SHIELD_OF_FAITH)) return false; p.gift = 0; p.giftTo = 0; p.free = Math.max(p.free ?? 0, g.t + 1.2); g.tell({ t: 'ev', k: 'spared', id: p.id }); return true; }
export function bless(g, p, k) {
  const b = BLESSINGS[k]; g.tell({ t: 'ev', k: 'bless', id: p.id, n: k, secs: b.secs });
  if (k === TRUMPET) { for (const q of g.list()) { if (q === p || !q.alive || q.safe || (p.team !== null && p.team === q.team)) continue; const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz); if (d < 6.5 && Math.abs(q.y - p.y) < 2.5 && !spared(g, q)) g.push(q, (dx / (d || 1)) * 12, (dz / (d || 1)) * 12, 5); } return; }
  p.gift = k; p.giftTo = g.t + b.secs;
}
/** Puts them out, hands them over, and brings each back a while later. `g.blessed` holds one entry for every spot. */
export function blessings(g, kinds) {
  const spots = g.arena.bless ?? []; if (!spots.length || !kinds?.length) return; g.blessed ??= spots.map((_, i) => ({ k: kinds[Math.floor(g.random() * kinds.length)], at: 3 + (i % 4) * 2 }));
  spots.forEach((s, i) => { const b = g.blessed[i]; if (g.t < b.at) return; const under = s.on !== undefined && g.gone.has(s.on); if (under) return; for (const p of g.list()) if (p.alive && !p.safe && Math.hypot(p.x - s.x, p.z - s.z) < 1 && Math.abs(p.y - s.y) < 1.4) { bless(g, p, b.k); b.k = kinds[Math.floor(g.random() * kinds.length)]; b.at = g.t + AGAIN; break; } });
}
export const blessView = (g) => (g.arena.bless ?? []).map((s, i) => { const b = g.blessed?.[i]; return b && g.t >= b.at && !(s.on !== undefined && g.gone.has(s.on)) ? [i, b.k, r1(s.x), r1(s.y), r1(s.z)] : null; }).filter(Boolean);
/** What a player is carrying and how many seconds are left. */
export const carried = (g, p) => { const left = (p.giftTo ?? 0) - g.t; return p.gift && left > 0 ? [p.gift, r1(left)] : 0; };
