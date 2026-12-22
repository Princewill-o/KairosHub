/**
 * Accounts that live on this device. Each player has a name, an optional PIN and a whole
 * save of their own: switching puts one save away and brings the other out. Nothing here
 * needs a connection. Signing in with an email (account.mjs) is what moves a save online.
 */
import { collect, pack, restore, unpack } from './saves.mjs';
const LIST = 'kslots-v1', SLOT = 'kslot:', HOLD = 'kslot-hold', ACCOUNTS = 'kairos-accounts-v1', SYNC = ['kairos-save-rev', 'kairos-save-sum'];
export const MAX_PLAYERS = 8;
const uid = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
async function lock(pin, salt) { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']); return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 60000 }, k, 256)); }
export const cleanName = (v) => { const n = String(v ?? '').replace(/\s+/g, ' ').trim(); if (!n) throw Error('Type a name first.'); if (n.length > 20) throw Error('Use 20 letters or fewer.'); if (!/^[\p{L}\p{N}][\p{L}\p{N} '_.-]*$/u.test(n)) throw Error('Use letters and numbers only.'); return n; };
const cleanPin = (v) => { const p = String(v ?? '').trim(); if (p && !/^\d{4}$/.test(p)) throw Error('A PIN is 4 numbers.'); return p; };
/** The guest inside a save carries the account's name, so the world shows it above your head. */
function nameGuest(storage, name) { let d; try { d = JSON.parse(storage.getItem(ACCOUNTS) || 'null'); } catch { d = null; } if (!d || !Array.isArray(d.players)) d = { parents: [], players: [], active: null }; let g = d.players.find((p) => p.guest && !p.cloud); if (!g) { g = { id: `guest-${uid()}`, name, band: 'guest', guest: true, character: 'kai', createdAt: new Date().toISOString() }; d.players.push(g); d.active ??= g.id; } g.name = name; storage.setItem(ACCOUNTS, JSON.stringify(d)); }
const guestName = (storage) => { try { return JSON.parse(storage.getItem(ACCOUNTS)).players.find((p) => p.guest).name || 'Explorer'; } catch { return 'Explorer'; } };

export function createPlayers(storage) {
  const write = (d) => storage.setItem(LIST, JSON.stringify(d));
  const read = () => { try { const d = JSON.parse(storage.getItem(LIST) || 'null'); if (d && Array.isArray(d.list) && d.list.some((p) => p.id === d.active)) return d; } catch { /* start again */ } const id = uid(); const d = { active: id, list: [{ id, name: guestName(storage), at: Date.now() }] }; try { write(d); } catch { /* full or private: still playable */ } return d; };
  const open = (p) => ({ id: p.id, name: p.name, at: p.at, locked: !!p.pin });
  /** Puts the save in play away. Throws, changing nothing, if there is no room. */
  const shelve = async (d) => { const code = await pack(collect(storage)); try { storage.setItem(SLOT + d.active, code); } catch { throw Error('There is not enough room on this device for another player.'); } };
  const bring = (keys) => { restore(keys, storage); for (const k of SYNC) storage.removeItem(k); storage.setItem(HOLD, '1'); };
  return {
    list: () => read().list.map(open), active: () => { const d = read(); return open(d.list.find((p) => p.id === d.active)); },
    async rename(name, pin) { const d = read(), me = d.list.find((p) => p.id === d.active), n = cleanName(name), q = pin === undefined ? undefined : cleanPin(pin); if (d.list.some((p) => p !== me && p.name.toLowerCase() === n.toLowerCase())) throw Error('Somebody here already has that name.'); me.name = n; if (q !== undefined) { delete me.pin; delete me.salt; if (q) { me.salt = uid(); me.pin = await lock(q, me.salt); } } nameGuest(storage, n); write(d); return open(me); },
    async add(name, pin = '') { const d = read(), n = cleanName(name), q = cleanPin(pin); if (d.list.length >= MAX_PLAYERS) throw Error(`This device holds ${MAX_PLAYERS} players.`); if (d.list.some((p) => p.name.toLowerCase() === n.toLowerCase())) throw Error('Somebody here already has that name.'); const p = { id: uid(), name: n, at: Date.now() }; if (q) { p.salt = uid(); p.pin = await lock(q, p.salt); } await shelve(d); bring({}); nameGuest(storage, n); d.list.push(p); d.active = p.id; write(d); return open(p); },
    async switchTo(id, pin = '') { const d = read(), p = d.list.find((x) => x.id === id); if (!p) throw Error('That player is not on this device.'); if (p.pin && (await lock(String(pin), p.salt)) !== p.pin) throw Error("That PIN isn't right."); if (id === d.active) return open(p); const code = storage.getItem(SLOT + id); if (!code) throw Error("That player's save is missing."); const save = await unpack(code); await shelve(d); bring(save.keys); storage.removeItem(SLOT + id); p.at = Date.now(); d.active = id; write(d); return open(p); },
    async remove(id, pin = '') { const d = read(), p = d.list.find((x) => x.id === id); if (!p || id === d.active) throw Error('Switch to another player first.'); if (p.pin && (await lock(String(pin), p.salt)) !== p.pin) throw Error("That PIN isn't right."); storage.removeItem(SLOT + id); d.list = d.list.filter((x) => x !== p); write(d); },
  };
}
/** A device where somebody just switched must not sync into whoever is still signed in online. */
export const syncHeld = (storage) => { try { return storage.getItem(HOLD) === '1'; } catch { return false; } };
export const releaseSync = (storage) => { try { storage.removeItem(HOLD); } catch { /* nothing held */ } };

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export function openPlayers({ logout = async () => {}, reload = () => location.reload(), signIn = () => { location.hash = '#account'; } } = {}) {
  const players = createPlayers(localStorage), d = document.createElement('dialog'); d.className = 'pl'; d.setAttribute('aria-labelledby', 'pl-h'); document.body.append(d);
  const say = (t) => { const el = d.querySelector('[role=status]'); if (el) el.textContent = t; }, done = async () => { say('Opening your game…'); try { await Promise.race([logout(), new Promise((r) => setTimeout(r, 1500))]); } catch { /* offline is fine */ } reload(); };
  const wrap = (f) => async (e) => { e.preventDefault(); const go = d.querySelector('[type=submit]'); if (go) go.disabled = true; try { await f(new FormData(e.target)); } catch (x) { say(x.message); if (go) go.disabled = false; } };
  const field = (label, name, extra) => `<label>${label}<input name="${name}" ${extra}></label>`, PIN = 'inputmode="numeric" type="password" autocomplete="off" maxlength="4" pattern="\\d{4}"';
  const home = () => { const me = players.active(), all = players.list(); d.innerHTML = `<h2 id="pl-h">Who's playing?</h2><ul>${all.map((p) => `<li><button data-id="${p.id}" ${p.id === me.id ? 'aria-current="true"' : ''}><i aria-hidden="true">${esc(p.name[0].toUpperCase())}</i><b>${esc(p.name)}</b><small>${p.id === me.id ? 'Playing now' : p.locked ? 'PIN' : 'Tap to play'}</small></button></li>`).join('')}${all.length < MAX_PLAYERS ? '<li><button data-new><i aria-hidden="true">+</i><b>New player</b><small>Their own save</small></button></li>' : ''}</ul><p>Every player has their own character, Grace, life and Bible Walk on this device. To carry one to another device, use More, then Your save.</p><p role="status"></p><div class="pl-row"><button data-edit>Change my name or PIN</button><button data-sign>Email account</button><button data-close>Close</button></div>`; };
  const form = (title, inner, go, act) => { d.innerHTML = `<h2 id="pl-h">${title}</h2><form>${inner}<p role="status"></p><div class="pl-row"><button type="submit" class="pl-go">${go}</button><button type="button" data-home>Back</button></div></form>`; d.querySelector('form').onsubmit = wrap(act); d.querySelector('input')?.focus(); };
  d.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; if ('close' in b.dataset) d.close(); if ('home' in b.dataset) home(); if ('sign' in b.dataset) { d.close(); signIn(); }
    if ('new' in b.dataset) form('New player', field('Name', 'name', 'maxlength="20" autocomplete="off" required') + field('PIN (4 numbers, if you want one)', 'pin', PIN), 'Start playing', async (f) => { await players.add(f.get('name'), f.get('pin')); await done(); });
    if ('edit' in b.dataset) form('Your name and PIN', field('Name', 'name', `maxlength="20" autocomplete="off" required value="${esc(players.active().name)}"`) + field('New PIN (leave empty for none)', 'pin', PIN), 'Save', async (f) => { await players.rename(f.get('name'), f.get('pin')); home(); say('Saved.'); });
    if (b.dataset.id) { const p = players.list().find((x) => x.id === b.dataset.id); if (b.getAttribute('aria-current')) return d.close(); if (p.locked) form(`Hello, ${esc(p.name)}`, field('Your PIN', 'pin', `${PIN} required`), 'Play', async (f) => { await players.switchTo(p.id, f.get('pin')); await done(); }); else { b.disabled = true; players.switchTo(p.id).then(done).catch((x) => { b.disabled = false; say(x.message); }); } }
  });
  d.addEventListener('close', () => d.remove()); home(); d.showModal(); return d;
}
