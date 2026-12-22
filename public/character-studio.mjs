import { accounts } from "./accounts.mjs";
import { avatarDefaults, avatarOptions, normalizeAvatar, createAvatarStore, avatarSvg } from "./avatar.mjs";

/**
 * The character studio. One place, used on the website and inside the world: the real 3D
 * person on one side, and picture buttons drawn from the same models on the other.
 * The pictures come from scripts/capture-people.mjs.
 */
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const COLOUR = new Set(["skin", "hairColor", "top", "legs", "shoe", "hatColor"]), TOGGLE = ["glasses", "scarf", "backpack"];
/** Tabs: what they hold, and which part of the body the camera moves to. */
export const STUDIO_TABS = [
  { id: "body", name: "Body", focus: "full", parts: [["skin", "Skin tone"], ["frame", "Body"], ["build", "Build"]] },
  { id: "face", name: "Face", focus: "face", parts: [["head", "Head shape"], ["eyes", "Eyes"], ["face", "Face"]] },
  { id: "hair", name: "Hair", focus: "face", parts: [["hair", "Hairstyle"], ["hairColor", "Hair colour"]] },
  { id: "tops", name: "Tops", focus: "top", parts: [["outfit", "Top or outfit"], ["top", "Colour"]] },
  { id: "bottoms", name: "Bottoms", focus: "legs", parts: [["trousers", "Trousers"], ["legs", "Trouser colour"], ["shoe", "Shoe colour"]] },
  { id: "extras", name: "Extras", focus: "face", parts: [["hat", "Hat"], ["hatColor", "Hat colour"], ["extras", "Wear with it"]] },
  { id: "outfits", name: "Outfits", focus: "full", parts: [] },
  { id: "saved", name: "My looks", focus: "full", parts: [] },
];
const MOVES = [["idle", "Stand"], ["wave", "Wave"], ["walk", "Walk"], ["dance", "Dance"], ["worship", "Worship"], ["leap", "Leap"], ["laugh", "Laugh"]];
const CLOTHES = ["outfit", "top", "trousers", "legs", "shoe", "hat", "hatColor", ...TOGGLE], HATS = ["none", "cap", "beanie", "fedora", "straw", "band", "headset"];
const pick = (list) => list[Math.floor(Math.random() * list.length)];

/** A random look that still goes together: natural hair colours, and one accent colour at a time. */
export function shuffleLook(now, rnd = pick) {
  const v = (key) => rnd(avatarOptions[key]).value, frame = v("frame"), fem = frame === "fem";
  const everyday = avatarOptions.outfit.map((o) => o.value).filter((o) => !["scrubs", "hivis", "uniform", "labcoat", "robe"].includes(o) && (fem || !["dress", "skirt", "abaya"].includes(o))), outfit = rnd(everyday);
  return normalizeAvatar({ ...now, skin64: undefined, skin: v("skin"), frame, build: v("build"), head: "auto", hair: rnd(fem ? ["bob", "long", "braids", "puffs", "bun", "ponytail", "afro", "curly", "locs"] : ["crop", "swoop", "curly", "afro", "locs", "cornrows", "flattop", "bald"]), hairColor: rnd(avatarOptions.hairColor.slice(0, 5)).value, eyes: v("eyes"), face: rnd(fem ? ["soft", "freckles"] : ["soft", "angular", "freckles", "beard", "fullbeard"]), outfit, top: v("top"), trousers: v("trousers"), legs: rnd(avatarOptions.legs.slice(0, 5)).value, shoe: v("shoe"), hat: outfit === "abaya" ? "hijab" : Math.random() < 0.6 ? "none" : rnd(HATS), hatColor: undefined, glasses: Math.random() < 0.25, scarf: Math.random() < 0.2, backpack: Math.random() < 0.2 });
}

/** Three saved looks for each player, on this device. */
export function savedLooks(player, storage = globalThis.localStorage) {
  const key = `kairos-looks-v1:${player}`;
  const read = () => { try { const v = JSON.parse(storage.getItem(key) ?? "[]"); return [0, 1, 2].map((i) => (v?.[i] ? normalizeAvatar(v[i]) : null)); } catch { return [null, null, null]; } };
  return { read, write(i, look) { const all = read(); all[i] = look; try { storage.setItem(key, JSON.stringify(all)); return true; } catch { return false; } } };
}

export function mountCharacterStudio(root, { onChange = () => {} } = {}) {
  const player = accounts.active()?.id || "guest", store = createAvatarStore(player), looks = savedLooks(player), inGrace = new URLSearchParams(location.search).get("grace") === "1";
  let value = store.get(), tab = "body", pose = "wave", undo = [], skins = null, cat = "All", live = false, note = "";
  root.innerHTML = `<section class="cst"><header><a class="kg-back" href="#bible">Games</a><h1>Your character</h1><p>Tap a picture to try it on. It saves as you go.</p></header>
    <div class="cst-body"><aside class="cst-stage"><div class="cst-view"></div><div class="cst-tools"><button type="button" data-do="undo" disabled>Undo</button><button type="button" data-do="shuffle">Surprise me</button><button type="button" data-do="reset">Start again</button></div><div class="cst-moves" role="group" aria-label="See a move">${MOVES.map(([id, n]) => `<button type="button" data-pose="${id}" aria-pressed="${id === pose}">${n}</button>`).join("")}</div></aside>
    <div class="cst-panel"><nav class="cst-tabs" role="tablist" aria-label="Parts of your character">${STUDIO_TABS.map((t) => `<button type="button" role="tab" id="cst-${t.id}" data-tab="${t.id}" aria-controls="cst-options" aria-selected="${t.id === tab}">${t.name}</button>`).join("")}</nav><div id="cst-options" class="cst-options" role="tabpanel" aria-labelledby="cst-body"></div></div></div>
    <div class="cst-foot"><p role="status" class="cst-status"></p><a class="cst-done" href="#bible">Done</a></div></section>`;
  const $ = (q) => root.querySelector(q), $$ = (q) => [...root.querySelectorAll(q)];

  // ── The 3D person, with the flat drawing until (or in case) WebGL isn't ready ──
  const view = $(".cst-view"); view.innerHTML = avatarSvg(value, "wave", { label: "Your character" });
  const frame = document.createElement("iframe"); frame.title = "Your character in 3D. Drag to turn."; frame.src = "/world/character.html"; frame.className = "is-loading"; view.append(frame);
  const show = (appearance = value) => { if (live) frame.contentWindow?.postMessage({ type: "kairos-character:preview", appearance, pose, focus: STUDIO_TABS.find((t) => t.id === tab).focus }, location.origin); else view.querySelector("svg")?.replaceWith(document.createRange().createContextualFragment(avatarSvg(value, "wave", { label: "Your character" }))); };
  const ready = (e) => { if (e.origin === location.origin && e.source === frame.contentWindow && e.data?.type === "kairos-character:ready") { live = true; frame.classList.remove("is-loading"); view.querySelector("svg")?.remove(); show(); } };
  addEventListener("message", ready);
  const status = (text) => { $(".cst-status").textContent = text; };

  function save(next, { keep = true } = {}) {
    if (keep) { undo.push(value); if (undo.length > 40) undo.shift(); }
    value = normalizeAvatar(next); store.set(value);
    try { localStorage.removeItem("kairos-skin-choice"); } catch { /* storage is optional */ }
    if (inGrace) parent.postMessage({ type: "kairos-grace:appearance", appearance: value }, location.origin);
    onChange(value); show(); marks(); status(store.saved ? "Saved on this device." : "This browser won't let us save, so your look lasts until you leave.");
  }
  function marks() {
    $$("[data-field]").forEach((b) => b.setAttribute("aria-pressed", String((value[b.dataset.field] ?? "") === b.dataset.option)));
    $$("[data-toggle]").forEach((b) => b.setAttribute("aria-pressed", String(!!value[b.dataset.toggle])));
    $$("[data-skin]").forEach((b) => b.setAttribute("aria-pressed", String((value.skin64 ?? "") === b.dataset.skin)));
    $$("input[type=color]").forEach((i) => { const v = value[i.dataset.any], own = v && !avatarOptions[i.dataset.any]?.some((o) => o.value === v); i.closest("label").classList.toggle("is-on", !!own); if (v) i.value = v; });
    $('[data-do="undo"]').disabled = !undo.length;
  }
  const picture = (key, o) => `<button type="button" class="cst-pic" data-field="${key}" data-option="${o.value}"><img src="/studio/${key}-${o.value}.webp" alt="" width="132" height="132" loading="lazy"><span>${esc(o.label)}</span></button>`;
  const swatches = (key, label) => `<div class="cst-swatches" role="group" aria-label="${label}">${key === "hatColor" ? `<button type="button" class="cst-auto" data-field="hatColor" data-option="">Match</button>` : ""}${(key === "hatColor" ? avatarOptions.top : avatarOptions[key]).map((o) => `<button type="button" class="cst-swatch" style="--c:${o.value}" data-field="${key}" data-option="${o.value}" aria-label="${label}: ${esc(o.label)}" title="${esc(o.label)}"></button>`).join("")}${key === "skin" ? "" : `<label class="cst-any" title="Any colour"><input type="color" data-any="${key}" value="${value[key] ?? value.top}" aria-label="${label}: any colour"><span aria-hidden="true">+</span></label>`}</div>`;

  function options() {
    const t = STUDIO_TABS.find((x) => x.id === tab), box = $("#cst-options"); box.setAttribute("aria-labelledby", "cst-" + tab);
    if (tab === "outfits") return outfits(box); if (tab === "saved") return saved(box);
    const dressed = value.skin64 && ["tops", "bottoms", "extras"].includes(tab);
    box.innerHTML = (dressed ? `<p class="cst-note">You're wearing a ready-made outfit. Pick anything here to go back to your own clothes.</p>` : "") + t.parts.map(([key, label]) => `<section><h2>${label}</h2>${key === "extras" ? `<div class="cst-grid">${TOGGLE.map((k) => `<button type="button" class="cst-pic" data-toggle="${k}"><img src="/studio/${k}.webp" alt="" width="132" height="132" loading="lazy"><span>${k[0].toUpperCase() + k.slice(1)}</span></button>`).join("")}</div>` : COLOUR.has(key) ? swatches(key, label) : `<div class="cst-grid">${avatarOptions[key].map((o) => picture(key, o)).join("")}</div>`}</section>`).join("");
    bind(box); marks();
  }
  function bind(box) {
    const own = (key) => (CLOTHES.includes(key) ? { skin64: undefined } : {});
    box.querySelectorAll("[data-field]").forEach((b) => (b.onclick = () => { const k = b.dataset.field, had = value.skin64; save({ ...value, ...own(k), [k]: b.dataset.option || undefined }); if (had && !value.skin64) options(); }));
    box.querySelectorAll("[data-toggle]").forEach((b) => (b.onclick = () => { const k = b.dataset.toggle, had = value.skin64; save({ ...value, ...own(k), [k]: !value[k] }); if (had && !value.skin64) options(); }));
    // While you drag through colours only the preview changes; letting go saves it.
    box.querySelectorAll("input[type=color]").forEach((i) => { let wait; i.oninput = () => { clearTimeout(wait); wait = setTimeout(() => show(normalizeAvatar({ ...value, ...own(i.dataset.any), [i.dataset.any]: i.value })), 90); }; i.onchange = () => { clearTimeout(wait); save({ ...value, ...own(i.dataset.any), [i.dataset.any]: i.value }); }; });
  }
  function outfits(box) {
    if (!skins) { box.innerHTML = `<p class="cst-note">Opening the wardrobe…</p>`; fetch("/skins/index.json").then((r) => r.json()).then((l) => { skins = l; }).catch(() => { skins = []; }).then(() => tab === "outfits" && options()); return; }
    if (!skins.length) { box.innerHTML = `<p class="cst-note">The wardrobe didn't load. Check your connection and open this tab again.</p>`; skins = null; return; }
    const cats = ["All", ...new Set(skins.map((e) => e.category))];
    box.innerHTML = `<p class="cst-note">${skins.length} ready-made outfits. You keep your own face and hair.</p><div class="cst-cats" role="group" aria-label="Kinds of outfit">${cats.map((c) => `<button type="button" data-cat="${esc(c)}" aria-pressed="${c === cat}">${esc(c)}</button>`).join("")}</div><div class="cst-grid"><button type="button" class="cst-pic cst-mine" data-skin=""><b aria-hidden="true">✓</b><span>My own clothes</span></button>${skins.filter((e) => cat === "All" || e.category === cat).map((e) => `<button type="button" class="cst-pic" data-skin="${e.file}"><img src="/skins/portraits/${esc(e.id)}.webp" alt="" width="132" height="132" loading="lazy"><span>${esc(e.name)}</span></button>`).join("")}</div>`;
    box.querySelectorAll("[data-cat]").forEach((b) => (b.onclick = () => { cat = b.dataset.cat; options(); }));
    box.querySelectorAll("[data-skin]").forEach((b) => (b.onclick = () => save({ ...value, skin64: b.dataset.skin || undefined }))); marks();
  }
  function saved(box) {
    const list = looks.read();
    box.innerHTML = `<p class="cst-note">Keep up to three looks and swap between them.</p><div class="cst-looks">${list.map((l, i) => `<article>${l?.skin64?.startsWith("/skins/") ? `<img src="/skins/portraits/${esc(l.skin64.slice(7, -4))}.webp" alt="Look ${i + 1}" width="170" height="170">` : l ? avatarSvg(l, "wave", { label: `Look ${i + 1}` }) : `<div class="cst-empty">Empty</div>`}<b>Look ${i + 1}</b><div>${l ? `<button type="button" data-wear="${i}">Wear</button>` : ""}<button type="button" data-keep="${i}">${l ? "Replace" : "Save my look here"}</button></div></article>`).join("")}</div>`;
    box.querySelectorAll("[data-wear]").forEach((b) => (b.onclick = () => save(looks.read()[+b.dataset.wear])));
    box.querySelectorAll("[data-keep]").forEach((b) => (b.onclick = () => { const ok = looks.write(+b.dataset.keep, value); options(); status(ok ? `Saved as look ${+b.dataset.keep + 1}.` : "This browser won't let us save looks."); }));
  }
  const open = (id, focus) => { tab = id; $$("[data-tab]").forEach((b) => { const on = b.dataset.tab === id; b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; if (on) { b.scrollIntoView({ block: "nearest", inline: "center" }); if (focus) b.focus(); } }); options(); $("#cst-options").scrollTop = 0; show(); };
  $$("[data-tab]").forEach((b, i) => { b.onclick = () => open(b.dataset.tab); b.onkeydown = (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); open(STUDIO_TABS[(i + d + STUDIO_TABS.length) % STUDIO_TABS.length].id, true); } }; });
  $$("[data-pose]").forEach((b) => (b.onclick = () => { pose = b.dataset.pose; $$("[data-pose]").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); if (live) frame.contentWindow?.postMessage({ type: "kairos-character:preview", pose, focus: "full" }, location.origin); }));
  $('[data-do="undo"]').onclick = () => { const back = undo.pop(); if (back) { save(back, { keep: false }); options(); } };
  $('[data-do="shuffle"]').onclick = () => { save(shuffleLook(value)); options(); };
  $('[data-do="reset"]').onclick = () => { save({ ...avatarDefaults }); options(); status("Back to the starting look. Undo brings yours back."); };
  open(tab); status(note);
  return { dispose() { removeEventListener("message", ready); frame.remove(); } };
}
