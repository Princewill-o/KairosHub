/**
 * One save for the website and the app. Everything a player has done lives on their own
 * device first. The same save can be moved with a code or a file, and, when somebody is
 * signed in, kept in step through their account.
 */
const MINE = /^(kairos|illuminated|arcade)/, SKIP = /friends-key|crash-log|outbox|family-snapshot|scripture-web|world-files|world-server|save-(rev|sum)|mode-request|camera-zoom|kairos-controls|skin-choice-tmp/;
const PREFIX = 'KAIROS1.', REV = 'kairos-save-rev', SUM = 'kairos-save-sum';
export function collect(storage = localStorage) { const keys = {}; for (let i = 0; i < storage.length; i++) { const k = storage.key(i); if (MINE.test(k) && !SKIP.test(k)) keys[k] = storage.getItem(k); } return keys; }
export const checksum = (keys) => { let h = 0x811c9dc5; for (const k of Object.keys(keys).sort()) for (const c of `${k}=${keys[k]};`) h = Math.imul(h ^ c.codePointAt(0), 0x01000193) >>> 0; return h.toString(36); };
const squash = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
const b64 = (bytes) => { let s = ''; for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192)); return btoa(s); };
export async function pack(keys = collect(), at = Date.now()) { return PREFIX + b64(await squash(new TextEncoder().encode(JSON.stringify({ v: 1, at, keys })), new CompressionStream('gzip'))); }
export async function unpack(code) {
  const text = String(code).replace(/\s+/g, ''); if (!text.startsWith(PREFIX) || text.length > 4e6) throw Error("That isn't a Kairos save.");
  let save; try { save = JSON.parse(new TextDecoder().decode(await squash(Uint8Array.from(atob(text.slice(PREFIX.length)), (c) => c.charCodeAt(0)), new DecompressionStream('gzip')))); } catch { throw Error('That save is damaged or not complete. Copy all of it and try again.'); }
  if (save?.v !== 1 || !save.keys || typeof save.keys !== 'object') throw Error("That isn't a Kairos save.");
  save.keys = Object.fromEntries(Object.entries(save.keys).filter(([k, v]) => MINE.test(k) && !SKIP.test(k) && typeof v === 'string')); return save;
}
/** Puts a save in place of what is here. If the device runs out of room, everything goes back as it was. */
export function restore(keys, storage = localStorage) {
  const before = collect(storage); try { for (const k of Object.keys(before)) storage.removeItem(k); for (const [k, v] of Object.entries(keys)) storage.setItem(k, v); } catch { for (const k of Object.keys(collect(storage))) storage.removeItem(k); for (const [k, v] of Object.entries(before)) storage.setItem(k, v); throw Error('There is not enough room on this device for that save.'); }
}
/** What a sync should do, given what changed on each side since they last agreed. */
export const decide = ({ mine, last, rev, remoteRev }) => { const changed = mine !== last, moved = remoteRev !== rev; return remoteRev === 0 ? 'push' : moved ? (changed && last ? 'ask' : 'pull') : changed ? 'push' : 'same'; };
let busy = false;
/** Keeps this device and the account in step. Quiet when signed out or offline. `ask` picks a side when both have changed. */
export async function sync({ api, ask = async () => null, storage = localStorage, reload = () => location.reload(), sendOnly = false } = {}) {
  if (busy) return 'busy'; if (storage.getItem('kslot-hold') === '1') return 'signed-out'; busy = true;
  try {
    const remote = await api('/save'), keys = collect(storage), mine = checksum(keys), rev = Number(storage.getItem(REV)) || 0; let what = decide({ mine, last: storage.getItem(SUM), rev, remoteRev: remote.rev || 0 });
    if (sendOnly && what !== 'push') return what === 'same' ? 'same' : 'later';
    if (what === 'ask') { const side = await ask(remote.updatedAt); if (!side) return 'later'; what = side === 'device' ? 'push' : 'pull'; }
    if (what === 'push') { const r = await api('/save', { base: remote.rev || 0, data: await pack(keys) }); storage.setItem(REV, String(r.rev)); storage.setItem(SUM, mine); }
    if (what === 'pull') { const save = await unpack(remote.data); restore(save.keys, storage); storage.setItem(REV, String(remote.rev)); storage.setItem(SUM, checksum(collect(storage))); reload(); }
    return what;
  } catch (e) { return e?.status === 401 ? 'signed-out' : 'offline'; } finally { busy = false; }
}
/** Download everything, so the website plays with no connection at all. The apps already have it. */
export async function downloadAll(onProgress = () => {}, { fetcher = fetch, store = caches } = {}) {
  const files = await (await fetcher('/files.json')).json(), cache = await store.open(files.cache); let done = 0, bad = 0; const queue = [...files.files];
  await Promise.all(Array.from({ length: 6 }, async () => { while (queue.length) { const f = queue.shift(); try { if (!(await cache.match(f))) { const r = await fetcher(f); if (!r.ok) throw Error(); await cache.put(f, r); } } catch { bad++; } onProgress(++done, files.files.length); } }));
  if (bad) throw Error(`${bad} files didn't arrive. Try again when your connection is steady.`); try { localStorage.setItem('kairos-world-files-kept', files.cache); } catch { /* cosmetic */ } return files.files.length;
}
const css = 'border:0;border-radius:24px;padding:18px 22px;width:min(520px,86vw);max-height:88vh;overflow:auto;background:#fff7e6;color:#2a1c42;font:600 16px/1.45 Fredoka,system-ui,sans-serif';
export function openSaves({ native = false, api = null } = {}) {
  const d = document.createElement('dialog'); d.className = 'sv'; d.style.cssText = css; d.setAttribute('aria-label', 'Your save');
  d.innerHTML = `<h2>Your save</h2><p>Your progress is kept on this device. Move it to your phone, tablet or computer with a code.</p><div class="sv-row"><button data-do="copy">Copy my save code</button>${native ? '' : '<button data-do="file">Save to a file</button>'}</div><label>Bring a save here<textarea rows="3" placeholder="Paste a save code" spellcheck="false"></textarea></label><div class="sv-row"><button data-do="load">Use this code</button>${native ? '' : '<label class="sv-file">Open a file<input type="file" accept=".kairos,text/plain" hidden></label>'}</div>${api ? '<div class="sv-row"><button data-do="sync">Sync with my account</button></div>' : ''}${native ? '' : '<div class="sv-row"><button data-do="keep">Download the whole game</button></div>'}<p role="status" class="sv-say"></p><form method="dialog"><button>Close</button></form>`;
  document.body.append(d); const say = (t) => { d.querySelector('.sv-say').textContent = t; }, box = d.querySelector('textarea'); let sure = '';
  const use = async (code) => { try { const save = await unpack(code); if (sure !== code) { sure = code; say(`This save is from ${new Date(save.at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}. It will replace what's on this device. Press again to go ahead.`); return; } restore(save.keys); say('Done. Opening your game…'); setTimeout(() => location.reload(), 600); } catch (e) { say(e.message); } };
  const act = { copy: async () => { const code = await pack(); try { await navigator.clipboard.writeText(code); say('Copied. Paste it into Kairos on your other device.'); } catch { box.value = code; box.select(); say('Copy the code from the box above.'); } }, file: async () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([await pack()], { type: 'text/plain' })); a.download = `kairos-save-${new Date().toISOString().slice(0, 10)}.kairos`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); say('Saved to your downloads.'); }, load: () => use(box.value.trim()), sync: async () => { say('Syncing…'); const r = await sync({ api, ask }); say({ push: 'Your account now has this save.', pull: 'Your account save is here.', same: 'Already in step.', later: 'Nothing was changed.', 'signed-out': 'Sign in first, then sync.', offline: "Your account can't be reached right now. Your progress is safe on this device." }[r] ?? ''); }, keep: async () => { try { await downloadAll((n, all) => say(`Downloading: ${Math.round((n / all) * 100)}%`)); say('Done. Kairos now plays with no connection.'); } catch (e) { say(e.message || "That didn't finish. Try again."); } } };
  d.addEventListener('click', (e) => { const b = e.target.closest('[data-do]'); if (b) void act[b.dataset.do](); }); d.querySelector('input[type=file]')?.addEventListener('change', async (e) => { const f = e.target.files[0]; if (f) { box.value = (await f.text()).trim(); void use(box.value); } }); d.addEventListener('close', () => d.remove()); d.showModal(); return d;
}
/** Both this device and the account moved on: the player chooses, nothing is guessed. */
export const ask = (when) => new Promise((done) => { const d = document.createElement('dialog'); d.className = 'sv'; d.style.cssText = css; d.innerHTML = `<h2>Which save do you want?</h2><p>You've played on two devices since they last matched. Your account's save is from ${new Date(when).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}.</p><div class="sv-row"><button value="device">Keep this device</button><button value="account">Use my account's</button></div><form method="dialog"><button>Decide later</button></form>`; document.body.append(d); let side = null; d.addEventListener('click', (e) => { if (e.target.value) { side = e.target.value; d.close(); } }); d.addEventListener('close', () => { d.remove(); done(side); }); d.showModal(); });
