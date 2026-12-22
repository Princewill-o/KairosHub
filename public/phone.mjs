/**
 * Phones and tablets play in landscape, always.
 *  - In the apps the system holds the screen sideways, so nothing here has to.
 *  - In a phone browser the whole game lives in one frame (the stage). Held upright, the
 *    stage is turned a quarter so the game is still landscape; turned sideways, it fills
 *    the screen as it is. Nothing reloads when the phone turns.
 * Computers never load any of this.
 */
const q = (s) => { try { return matchMedia(s).matches; } catch { return false; } };
export const isPhone = () => q('(hover: none) and (pointer: coarse)');
export const isNative = () => Boolean(window.KAIROS_NATIVE || window.Capacitor?.isNativePlatform?.());
export const params = () => new URLSearchParams(location.search);
export const inStage = () => params().has('stage');
/** The phone version of a page: the app, or a page inside the stage. */
export const phonePage = () => inStage() || (isNative() && isPhone());
export const needsStage = () => isPhone() && !isNative() && !inStage() && !params().has('grace') && window.top === window;

/** Where the stage goes for a screen this size, and which edge each notch lands on. */
export function stageBox(w, h, inset = { top: 0, right: 0, bottom: 0, left: 0 }) {
  if (w >= h) return { turned: false, width: w, height: h, transform: 'none', inset };
  // A quarter turn to the right: the game's left edge is the top of the phone.
  return { turned: true, width: h, height: w, transform: `translateX(${w}px) rotate(90deg)`, inset: { left: inset.top, top: inset.right, right: inset.bottom, bottom: inset.left } };
}
export const hold = async () => {
  const top = window.top ?? window;
  try { if (!isNative() && !top.document.fullscreenElement) await top.document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }); } catch { /* iPhones have no full screen for pages. */ }
  try { await top.screen.orientation?.lock?.('landscape'); return true; } catch { return false; }
};
export function mountStage() {
  const search = params(); search.set('stage', '1');
  document.documentElement.classList.add('ph-shell');
  document.body.innerHTML = `<iframe class="ph-stage" title="Kairos" allow="autoplay; fullscreen; gamepad; microphone; camera; clipboard-write; screen-wake-lock; web-share" src="/?${search}${location.hash}"></iframe><i class="ph-probe" aria-hidden="true"></i><p class="ph-turn" role="status" hidden><svg viewBox="0 0 48 48" width="34" height="34" aria-hidden="true"><rect x="15" y="5" width="18" height="38" rx="4" fill="#fff7e6" stroke="#2a1c42" stroke-width="3"/><path d="M20 37h8" stroke="#2a1c42" stroke-width="3" stroke-linecap="round"/></svg><span>Turn your ${Math.min(screen.width, screen.height) >= 700 ? 'tablet' : 'phone'} sideways</span></p>`;
  const frame = document.querySelector('.ph-stage'), probe = document.querySelector('.ph-probe'), note = document.querySelector('.ph-turn'); let hide = 0, was = null;
  const fit = () => {
    const s = getComputedStyle(probe), px = (k) => parseFloat(s[k]) || 0, box = stageBox(innerWidth, innerHeight, { top: px('paddingTop'), right: px('paddingRight'), bottom: px('paddingBottom'), left: px('paddingLeft') });
    Object.assign(frame.style, { width: `${box.width}px`, height: `${box.height}px`, transform: box.transform });
    try { const d = frame.contentDocument?.documentElement; if (d) for (const [k, v] of Object.entries({ '--sat': 'top', '--sar': 'right', '--sab': 'bottom', '--sal': 'left' })) d.style.setProperty(k, `${box.inset[v]}px`); frame.contentWindow?.dispatchEvent(new Event('kairos:edges')); } catch { /* still loading */ }
    if (box.turned !== was) { was = box.turned; clearTimeout(hide); note.hidden = !box.turned; if (box.turned) hide = setTimeout(() => { note.hidden = true; }, 5000); }
  };
  addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 250)); frame.addEventListener('load', () => {
    fit(); const w = frame.contentWindow; if (!w) return; document.title = w.document.title || document.title;
    // The address bar follows the game, so links and refresh still work.
    w.addEventListener('hashchange', () => { try { history.replaceState(null, '', location.pathname + location.search + w.location.hash); } catch { /* cosmetic */ } });
  });
  addEventListener('hashchange', () => { try { if (frame.contentWindow.location.hash !== location.hash) frame.contentWindow.location.hash = location.hash; } catch { /* loading */ } });
  note.onclick = () => { note.hidden = true; }; fit();
}
