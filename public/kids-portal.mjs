// The Kairos Kids portal: the Bible story start to finish as a 3D walk, with
// a verse, questions and a star at each stop, and lesson plans for teachers.
import { ERAS, STORIES, lessonPlan, storyAt } from "./kids-bible.mjs";
import { createAvatarStore } from "./avatar.mjs";
import { startPad } from "./controls.mjs";

const KEY = "kairos-kids-walk:v1";
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const eraOf = (s) => ERAS.find((e) => e.id === s.era);
const pic = (s) => `/kids/${s.id}.webp`;

export function readWalk(storage = globalThis.localStorage) {
  try { const raw = JSON.parse(storage?.getItem(KEY) || "{}"), done = {}; for (const s of STORIES) { const d = raw.done?.[s.id]; if (d) done[s.id] = { scene: Math.max(0, Math.min(s.scenes.length - 1, d.scene | 0)), walk: !!d.walk, verse: !!d.verse, quiz: !!d.quiz }; } return { done }; } catch { return { done: {} }; }
}
export function writeWalk(walk, storage = globalThis.localStorage) { try { storage?.setItem(KEY, JSON.stringify(walk)); } catch { /* private browsing: progress lasts for this visit */ } }
export const isStar = (d) => !!(d?.walk && d.verse && d.quiz);
export const nextStory = (walk) => STORIES.find((s) => !isStar(walk.done[s.id])) ?? STORIES[0];
/** The verse as word tiles: up to nine pieces, so a long verse stays playable for small children. */
export function verseTiles(text) { const w = text.split(" "), size = Math.max(1, Math.ceil(w.length / 9)); const out = []; for (let i = 0; i < w.length; i += size) out.push(w.slice(i, i + size).join(" ")); return out; }
/** A stable shuffle that never hands the tiles over already solved. */
export function mix(list, seed = 1) { const a = list.map((v, i) => ({ v, i })); let r = seed * 9301 + 49297; for (let i = a.length - 1; i > 0; i--) { r = (r * 9301 + 49297) % 233280; const j = Math.floor((r / 233280) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } if (a.length > 1 && a.every((x, i) => x.v === list[i])) a.push(a.shift()); return a; }

export function mountKids(root, { route = "kids" } = {}) {
  const [, part = "", id = ""] = route.split("?")[0].split("/");
  let walk = readWalk(), cleanup = [];
  const quiet = () => { try { speechSynthesis.cancel(); } catch { /* no voice on this device */ } };
  const speak = (text, done) => { quiet(); try { const u = new SpeechSynthesisUtterance(text); u.lang = "en-GB"; u.rate = 0.92; u.onend = () => done?.(); const v = speechSynthesis.getVoices().find((x) => x.lang === "en-GB"); if (v) u.voice = v; speechSynthesis.speak(u); return true; } catch { return false; } };
  document.documentElement.classList.add("kids-open"); cleanup.push(startPad({ menu: () => root, back: () => { location.hash = part ? (part === "teach" && id ? "#kids/teach" : "#kids") : "#landing"; } }), quiet, () => document.documentElement.classList.remove("kids-open"));
  const bar = (mode) => `<header class="kb-bar"><a class="kb-brand" href="#landing"><img src="/assets/brand/dove-badge.svg" alt="">Kairos Kids</a><nav aria-label="Kids portal"><a href="#kids" ${mode === "kids" ? 'aria-current="page"' : ""}>Bible walk</a><a href="#kids/teach" ${mode === "teach" ? 'aria-current="page"' : ""}>For teachers</a></nav></header>`;

  if (part === "teach") id && storyAt(id) >= 0 ? plan(STORIES[storyAt(id)]) : teachers();
  else if (part && storyAt(part) >= 0) play(STORIES[storyAt(part)]);
  else home();

  function home() {
    const next = nextStory(walk), stars = STORIES.filter((s) => isStar(walk.done[s.id])).length, begun = Object.keys(walk.done).length > 0;
    root.innerHTML = `<div class="kb">${bar("kids")}<main>
      <section class="kb-hero"><img src="${pic(next)}" alt="" class="kb-hero-pic"><div><h1>Walk the whole Bible story</h1><p>${STORIES.length} stops, from the very first day to God's new world. Walk into each scene, meet the people, and learn a verse to keep.</p><p class="kb-actions"><a class="kb-go" href="#kids/${next.id}">${begun ? "Carry on" : "Start walking"}: ${esc(next.title)}</a></p><p class="kb-count" role="status"><b>${stars}</b> of ${STORIES.length} stars</p></div></section>
      ${ERAS.map((e) => { const list = STORIES.filter((s) => s.era === e.id); return `<section class="kb-era" style="--era:${e.color}" aria-labelledby="era-${e.id}"><div class="kb-era-head"><h2 id="era-${e.id}">${esc(e.name)}</h2><span>${esc(e.years)}</span></div><ol class="kb-path" start="${storyAt(list[0].id) + 1}">${list.map((s) => { const d = walk.done[s.id], star = isStar(d); return `<li><a href="#kids/${s.id}" class="${star ? "is-star" : ""} ${s === next ? "is-next" : ""}"><span class="kb-pic"><img src="${pic(s)}" alt="" loading="lazy" width="400" height="300"><b>${storyAt(s.id) + 1}</b>${star ? '<i aria-label="Star earned">★</i>' : ""}</span><strong>${esc(s.title)}</strong><small>${esc(s.ref)}</small></a></li>`; }).join("")}</ol></section>`; }).join("")}
      <p class="kb-note">Stars are saved on this device only. No names, no sign-in. The stories are retold in our own words, so read them in your Bible too.</p></main></div>`;
  }

  function teachers() {
    root.innerHTML = `<div class="kb">${bar("teach")}<main class="kb-teach"><h1>Lessons for your class</h1><p class="kb-lead">Every stop on the walk has a ready lesson: a timed plan, a big idea, a memory verse, a craft, questions and a prayer. Pick one, print it, and put the 3D walk on your big screen.</p>
      ${ERAS.map((e) => `<section style="--era:${e.color}"><h2>${esc(e.name)}</h2><table><thead><tr><th scope="col">Lesson</th><th scope="col">Bible</th><th scope="col">Big idea</th></tr></thead><tbody>${STORIES.filter((s) => s.era === e.id).map((s) => `<tr><td><a href="#kids/teach/${s.id}">${storyAt(s.id) + 1}. ${esc(s.title)}</a></td><td>${esc(s.ref)}</td><td>${esc(s.idea)}</td></tr>`).join("")}</tbody></table></section>`).join("")}</main></div>`;
  }

  function plan(s, minutes = 40) {
    const i = storyAt(s.id), before = STORIES[i - 1], after = STORIES[i + 1];
    root.innerHTML = `<div class="kb">${bar("teach")}<main class="kb-plan" style="--era:${eraOf(s).color}">
      <div class="kb-plan-tools"><a href="#kids/teach">All lessons</a><label>Lesson length <select id="kb-min">${[20, 30, 40, 60].map((m) => `<option ${m === minutes ? "selected" : ""} value="${m}">${m} minutes</option>`).join("")}</select></label><button type="button" id="kb-print">Print this lesson</button><a class="kb-go" href="#kids/${s.id}">Open the 3D walk</a></div>
      <header><p>Lesson ${i + 1} · ${esc(s.ref)}</p><h1>${esc(s.title)}</h1><p class="kb-idea">${esc(s.idea)}</p></header>
      <blockquote><p>“${esc(s.verse.text)}”</p><cite>${esc(s.verse.ref)}, KJV</cite></blockquote>
      <h2>Your plan</h2><ol class="kb-steps">${lessonPlan(s, minutes).map((p) => `<li><b>${p.minutes} min</b><div><h3>${esc(p.title)}</h3><p>${esc(p.text)}</p></div></li>`).join("")}</ol>
      <h2>The story, scene by scene</h2><ol class="kb-script">${s.scenes.map((c) => `<li>${esc(c.text)}</li>`).join("")}</ol>
      <h2>Check they've got it</h2><ul class="kb-qa">${s.quiz.map((q) => `<li>${esc(q.ask)} <b>${esc(q.right)}</b></li>`).join("")}</ul>
      <h2>Talk about it</h2><ul>${s.talk.map((q) => `<li>${esc(q)}</li>`).join("")}</ul>
      <h2>Pray</h2><p class="kb-pray">${esc(s.prayer)}</p>
      <nav class="kb-near" aria-label="Other lessons">${before ? `<a href="#kids/teach/${before.id}">← ${esc(before.title)}</a>` : "<span></span>"}${after ? `<a href="#kids/teach/${after.id}">${esc(after.title)} →</a>` : ""}</nav></main></div>`;
    root.querySelector("#kb-min").onchange = (e) => plan(s, +e.target.value);
    root.querySelector("#kb-print").onclick = () => print();
  }

  function play(s) {
    const index = storyAt(s.id), era = eraOf(s), after = STORIES[index + 1]; let mine = walk.done[s.id] ?? { scene: 0, walk: false, verse: false, quiz: false };
    let scene = mine.walk ? 0 : mine.scene, loaded = false, flat = false, busy = false, reading = false;
    const save = (more) => { mine = { ...mine, ...more }; walk = readWalk(); walk.done[s.id] = mine; writeWalk(walk); };
    root.innerHTML = `<div class="kb-play" style="--era:${era.color}"><iframe title="3D scene: ${esc(s.title)}" src="/world/kids.html"></iframe><img class="kb-still" src="${pic(s)}" alt="">
      <div class="kb-top"><a href="#kids" class="kb-out" aria-label="Back to the Bible walk">✕</a><div><b>${esc(s.title)}</b><span>${esc(s.ref)}</span></div><ol class="kb-dots" aria-label="Scenes">${s.scenes.map((_, i) => `<li><button type="button" data-scene="${i}" aria-label="Scene ${i + 1} of ${s.scenes.length}"></button></li>`).join("")}</ol></div>
      <section class="kb-card" aria-live="polite"></section></div>`;
    const frame = root.querySelector("iframe"), card = root.querySelector(".kb-card"), page = root.querySelector(".kb-play");
    const send = (m) => frame.contentWindow?.postMessage(m, location.origin);
    const dots = () => root.querySelectorAll("[data-scene]").forEach((b) => { b.classList.toggle("on", +b.dataset.scene === scene); b.classList.toggle("past", mine.walk || +b.dataset.scene < scene); });
    const stopReading = () => { reading = false; quiet(); };
    function show(people = []) {
      busy = false; stopReading(); dots(); if (!mine.walk) save({ scene });
      const last = scene === s.scenes.length - 1;
      card.innerHTML = `<p class="kb-text">${esc(s.scenes[scene].text)}</p>${people.length ? `<p class="kb-who">In this scene: ${esc(people.map((n, i) => (i ? n.replace(/^(An?|The) /, (w) => w.toLowerCase()) : n)).join(", "))}</p>` : ""}<div class="kb-row"><button type="button" class="kb-soft" data-back ${scene ? "" : "disabled"}>Back</button><button type="button" class="kb-soft" data-read aria-pressed="false">Read to me</button><button type="button" class="kb-go" data-on>${last ? "Learn the verse" : "Walk on"} →</button></div>`;
      card.querySelector("[data-back]").onclick = () => go(scene - 1);
      card.querySelector("[data-on]").onclick = forward;
      card.querySelector("[data-read]").onclick = (e) => { const b = e.currentTarget; if (reading) { stopReading(); b.textContent = "Read to me"; b.setAttribute("aria-pressed", "false"); return; } reading = speak(s.scenes[scene].text, () => { reading = false; if (b.isConnected) { b.textContent = "Read to me"; b.setAttribute("aria-pressed", "false"); } }); if (reading) { b.textContent = "Stop reading"; b.setAttribute("aria-pressed", "true"); } };
    }
    function go(to) {
      if (busy || to < 0 || to >= s.scenes.length) return;
      stopReading();
      if (flat || !loaded) { scene = to; show(); return; }
      busy = true; card.innerHTML = `<p class="kb-walking">Walking to the next scene… hold the screen to run.</p>`; send({ type: "kairos-kids:go", scene: to });
    }
    function forward() { if (busy) return; if (scene === s.scenes.length - 1) { save({ walk: true }); dots(); verse(); } else go(scene + 1); }
    root.querySelectorAll("[data-scene]").forEach((b) => (b.onclick = () => { const to = +b.dataset.scene; if (to !== scene) go(to); else if (!busy) show(); }));

    function verse() {
      stopReading(); page.classList.add("is-panel"); const tiles = verseTiles(s.verse.text), order = mix(tiles, index + 3); let at = 0;
      card.innerHTML = `<h2>Keep this verse</h2><p class="kb-verse" aria-label="${esc(s.verse.text)}">${tiles.map((w) => `<span>${esc(w)}</span>`).join(" ")}</p><p class="kb-ref">${esc(s.verse.ref)}, KJV</p><div class="kb-row"><button type="button" class="kb-soft" data-hear>Hear it</button><button type="button" class="kb-go" data-hide>Hide the words</button></div>`;
      card.querySelector("[data-hear]").onclick = () => speak(s.verse.text);
      card.querySelector("[data-hide]").onclick = () => {
        card.innerHTML = `<h2>Put the verse in order</h2><p class="kb-verse is-hidden">${tiles.map((w) => `<span>${esc(w)}</span>`).join(" ")}</p><p class="kb-say" role="status">Tap the words, first to last.</p><div class="kb-tiles">${order.map((t) => `<button type="button" data-tile="${t.i}">${esc(t.v)}</button>`).join("")}</div>`;
        const spots = card.querySelectorAll(".kb-verse span"), sayIt = card.querySelector(".kb-say");
        card.querySelectorAll("[data-tile]").forEach((b) => (b.onclick = () => {
          if (tiles[+b.dataset.tile] !== tiles[at]) { b.classList.remove("no"); void b.offsetWidth; b.classList.add("no"); sayIt.textContent = "Not that one yet. Have another look."; return; }
          spots[at].classList.add("found"); b.disabled = true; at++; sayIt.textContent = at < tiles.length ? "Yes! What comes next?" : "";
          if (at === tiles.length) { save({ verse: true }); card.insertAdjacentHTML("beforeend", `<div class="kb-row"><button type="button" class="kb-go" data-quiz>You know it! Answer three questions →</button></div>`); const n = card.querySelector("[data-quiz]"); n.onclick = () => quiz(0); n.focus(); }
        }));
      };
    }
    function quiz(n) {
      if (n >= s.quiz.length) { save({ quiz: true }); finish(); return; }
      const q = s.quiz[n], options = mix([q.right, ...q.wrong], index * 3 + n + 1);
      card.innerHTML = `<p class="kb-step">Question ${n + 1} of ${s.quiz.length}</p><h2>${esc(q.ask)}</h2><div class="kb-options">${options.map((o) => `<button type="button" data-right="${o.i === 0}">${esc(o.v)}</button>`).join("")}</div><p class="kb-say" role="status"></p>`;
      card.querySelectorAll(".kb-options button").forEach((b) => (b.onclick = () => {
        if (b.dataset.right !== "true") { b.disabled = true; b.classList.add("no"); card.querySelector(".kb-say").textContent = "Not quite. Try another one."; return; }
        card.querySelectorAll(".kb-options button").forEach((x) => (x.disabled = true)); b.classList.add("yes"); card.querySelector(".kb-say").textContent = "That's right!";
        card.insertAdjacentHTML("beforeend", `<div class="kb-row"><button type="button" class="kb-go" data-next>${n + 1 < s.quiz.length ? "Next question" : "Finish"} →</button></div>`); const x = card.querySelector("[data-next]"); x.onclick = () => quiz(n + 1); x.focus();
      }));
    }
    function finish() {
      card.innerHTML = `<p class="kb-bigstar" aria-hidden="true">★</p><h2>You earned the star for ${esc(s.title)}</h2><p class="kb-idea">${esc(s.idea)}</p><p class="kb-pray"><b>Pray:</b> ${esc(s.prayer)}</p><div class="kb-row"><a class="kb-soft" href="#kids">See my path</a>${after ? `<a class="kb-go" href="#kids/${after.id}">Next: ${esc(after.title)} →</a>` : '<a class="kb-go" href="#kids">You walked the whole story!</a>'}</div>`;
    }
    const giveUp = () => { if (loaded) return; flat = true; page.classList.add("is-flat"); show(); };
    const timer = setTimeout(giveUp, 25000);
    const hear = (e) => {
      if (e.origin !== location.origin || e.source !== frame.contentWindow) return; const d = e.data ?? {};
      if (d.type === "kairos-kids:loaded") send({ type: "kairos-kids:open", index, scene, appearance: createAvatarStore(localStorage.getItem("kairos-active-player") || "guest").get() });
      if (d.type === "kairos-kids:ready") { loaded = true; page.classList.add("is-live"); }
      if (d.type === "kairos-kids:arrived") { scene = d.scene; if (!page.classList.contains("is-panel")) show(d.people); }
      if (d.type === "kairos-kids:forward" && !page.classList.contains("is-panel")) forward();
      if (d.type === "kairos-kids:exit") location.hash = "#kids";
      if (d.type === "kairos-kids:failed") giveUp();
    };
    addEventListener("message", hear); cleanup.push(() => { removeEventListener("message", hear); clearTimeout(timer); });
    card.innerHTML = `<p class="kb-text">${esc(s.scenes[scene].text)}</p><p class="kb-who">Getting the scene ready…</p>`; dots();
  }
  return { dispose() { cleanup.forEach((f) => f()); cleanup = []; } };
}
