/** The phone start screen: one landscape screen, no scrolling. Computers get landing.mjs. */
import { hold, isNative } from './phone.mjs';
import { openSaves } from './saves.mjs';
import { openPlayers, createPlayers } from './players.mjs';
import { familyApi } from './family-client.mjs';
import { startPad } from './controls.mjs';
const icon = { person: '<path d="M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Zm-8.5 9c.6-4.7 4-7 8.5-7s7.9 2.3 8.5 7Z"/>', key: '<path d="M14.5 3a6.5 6.5 0 0 0-6.2 8.500L2.5 17.300V21.500h4.200v-2.300H9v-2.300h2.300l1.2-1.200A6.5 6.5 0 1 0 14.5 3Zm2 6.500a1.7 1.7 0 1 1 0-3.4 1.7 1.7 0 0 1 0 3.400Z"/>', book: '<path d="M3 4.500C6 3.5 9 3.7 11.3 5v15C9 18.8 6 18.6 3 19.500Zm18 0c-3-1-6-.8-8.3.5v15c2.3-1.2 5.3-1.4 8.3-.500Z"/>', more: '<circle cx="5" cy="12" r="2.5"/><circle cx="12" cy="12" r="2.5"/><circle cx="19" cy="12" r="2.5"/>' };
const svg = (k) => `<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">${icon[k]}</svg>`;
export function mountPhoneStart(root, { name = '' } = {}) {
  root.innerHTML = `<main class="ps">
    <svg class="ps-land" viewBox="0 0 900 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path fill="#ffd58a" d="M0 0h900v420H0z"/><path fill="#ffc56b" d="M430 0h470v250L640 190z"/><circle cx="640" cy="150" r="74" fill="#fff0c2"/><path fill="#e59a62" d="M0 250l120-70 110 50 130-90 150 100 120-60 140 80 130-70v230H0z"/><path fill="#c97b57" d="M230 230l130-90 60 100-90 30zM630 180l140 80-60 40-110-40z"/><path fill="#7fb05e" d="M0 310l170-50 210 40 220-50 300 60v110H0z"/><path fill="#95c26c" d="M170 260l210 40-180 40L60 320zM600 250l300 60-220 30-160-40z"/><path fill="#5f9e4c" d="M0 370l260-40 330 34 310-34v90H0z"/></svg>
    <img class="ps-cast" src="assets/previews/kairos-cast.webp" width="1200" height="720" alt="" fetchpriority="high">
    <section class="ps-menu"><h1><img src="assets/brand/dove-badge.svg" alt="" width="52" height="52"><span>Kairos<br>World</span></h1>
      <a class="ps-go" href="#quickplay"><b>Play</b><span>Step into the Grand Lobby</span></a>
      <a class="ps-life" href="#party"><b>Fellowship Games</b><span>Live, with friends</span></a>
      <a class="ps-life" href="#life"><b>Kairos Life</b><span>Live a whole life, offline</span></a></section>
    <nav class="ps-foot" aria-label="More"><a href="#kids">${svg('book')}Bible walk</a><a href="#character">${svg('person')}Character</a><button type="button" class="ps-who">${svg('key')}<span></span></button><button type="button" aria-expanded="false">${svg('more')}More</button></nav>
    <dialog class="ps-more" aria-label="More"><h2>More</h2><a href="https://kharis.org" target="_blank" rel="noopener">Kharis Church</a><a href="support.html" target="_blank" rel="noopener">Help and support</a><a href="privacy.html" target="_blank" rel="noopener">Privacy</a><button type="button" class="ps-save">Your save</button><p>Progress saves on this device. You don't need an account to play.</p><form method="dialog"><button>Close</button></form></dialog></main>`;
  const more = root.querySelector('.ps-more'), open = root.querySelector('.ps-foot button[aria-expanded]'), who = root.querySelector('.ps-who'); open.onclick = () => { more.showModal(); open.setAttribute('aria-expanded', 'true'); }; more.onclose = () => open.setAttribute('aria-expanded', 'false');
  try { who.lastElementChild.textContent = createPlayers(localStorage).active().name; } catch { who.lastElementChild.textContent = 'Players'; } who.onclick = () => openPlayers({ logout: () => familyApi('/logout', {}) });
  // The first tap is the only moment a browser lets a page go full screen and hold the turn.
  root.querySelector('.ps-save').onclick = () => { more.close(); openSaves({ native: isNative(), api: name ? familyApi : null }); };
  root.querySelectorAll('.ps-menu a').forEach((a) => a.addEventListener('click', () => { void hold(); }));
  const pad = startPad({ menu: () => (more.open ? more : root) }); return { dispose() { pad(); } };
}
