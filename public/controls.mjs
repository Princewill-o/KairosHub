// One control scheme for touch, keyboard and controller, shared by the world,
// the site around it and the kids' walk. Pure rules first, then the small
// runtime that turns a controller into the same actions as the keyboard.
export const CONTROLS_KEY = "kairos-controls-v1";
/** key: the key the game itself listens for. Rebinding maps your key onto it. */
export const ACTIONS = [
  { id: "forward", name: "Walk forward", key: "w", group: "Move" }, { id: "back", name: "Walk back", key: "s", group: "Move" },
  { id: "left", name: "Step left", key: "a", group: "Move" }, { id: "right", name: "Step right", key: "d", group: "Move" },
  { id: "turnLeft", name: "Look left", key: "arrowleft", group: "Move" }, { id: "turnRight", name: "Look right", key: "arrowright", group: "Move" },
  { id: "run", name: "Run", key: "shift", group: "Move", pad: 7 }, { id: "jump", name: "Jump, or brake in a car", key: " ", group: "Move", pad: 0 },
  { id: "interact", name: "Use what's in front of you", key: "e", group: "Do", pad: 2 }, { id: "talk", name: "Talk, or raise your fists", key: "f", group: "Do", pad: 3 },
  { id: "push", name: "Push", key: "g", group: "Do", pad: 1 }, { id: "sit", name: "Sit or stand", key: "c", group: "Do", pad: 5 }, { id: "hands", name: "Pray or raise hands (seated)", key: "h", group: "Do", pad: 4 },
  { id: "moves", name: "Moves: wave, dance, clap…", key: "x", group: "Do", pad: 10, open: true },
  { id: "view", name: "Change view", key: "v", group: "Open", pad: 11 }, { id: "phone", name: "Phone", key: "p", group: "Open", pad: 12, open: true },
  { id: "bible", name: "Bible", key: "b", group: "Open", pad: 13, open: true }, { id: "map", name: "Map", key: "m", group: "Open", pad: 8, open: true }, { id: "menu", name: "Menu", key: "escape", group: "Open", pad: 9, open: true },
];
export const PAD_ACTIONS = ACTIONS.filter((a) => a.pad !== undefined);
const byId = new Map(ACTIONS.map((a) => [a.id, a]));
export const TOUCH_ITEMS = ["stick", "jump", "push", "sit", "view", "moves", "phone", "gas", "brake"];
export const DEFAULTS = { hand: "right", stick: "floating", follow: true, look: 1, size: 1, fade: 0.92, haptics: true, turn: "auto", keys: {}, pad: {}, layout: { portrait: {}, landscape: {} } };

const num = (v, lo, hi, d) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d);
export const cleanKey = (k) => { const s = String(k ?? "").toLowerCase(); return s === "spacebar" ? " " : /^(?:.|arrow(?:up|down|left|right)|shift|control|alt|tab|enter|backspace|capslock|f\d{1,2}|home|end|pageup|pagedown|insert|delete)$/u.test(s) ? s : ""; };
/** Whatever was stored, hand back settings that are safe to use. */
export function normalizeControls(raw) {
  const r = raw && typeof raw === "object" ? raw : {}, out = structuredClone(DEFAULTS);
  if (r.hand === "left") out.hand = "left";
  if (r.stick === "fixed") out.stick = "fixed";
  if (["auto", "landscape", "portrait"].includes(r.turn)) out.turn = r.turn;
  for (const k of ["follow", "haptics"]) if (typeof r[k] === "boolean") out[k] = r[k];
  out.look = num(r.look, 0.3, 2.5, 1); out.size = num(r.size, 0.75, 1.4, 1); out.fade = num(r.fade, 0.35, 1, 0.92);
  for (const a of ACTIONS) { const k = cleanKey(r.keys?.[a.id]); if (k && k !== a.key && a.id !== "menu") out.keys[a.id] = k; }
  for (const a of PAD_ACTIONS) { const b = r.pad?.[a.id]; if (Number.isInteger(b) && b >= 0 && b <= 16 && b !== a.pad) out.pad[a.id] = b; }
  for (const o of ["portrait", "landscape"]) for (const i of TOUCH_ITEMS) { const p = r.layout?.[o]?.[i]; if (p && Number.isFinite(p.x) && Number.isFinite(p.y)) out.layout[o][i] = { x: num(p.x, -1, 1, 0), y: num(p.y, -1, 1, 0) }; }
  return out;
}
export const keyOf = (s, id) => s.keys[id] ?? byId.get(id).key;
export const padOf = (s, id) => s.pad[id] ?? byId.get(id).pad;
/** Give an action a new key. If another action had it, the two swap, so nothing is ever left without a key. */
export function bindKey(s, id, key) {
  const k = cleanKey(key); if (!k || k === "escape" || id === "menu") return s;
  const before = keyOf(s, id), clash = ACTIONS.find((a) => a.id !== id && keyOf(s, a.id) === k), keys = { ...s.keys, [id]: k };
  if (clash?.id === "menu") return s;
  if (clash) keys[clash.id] = before;
  return normalizeControls({ ...s, keys });
}
export function bindPad(s, id, button) {
  const before = padOf(s, id), clash = PAD_ACTIONS.find((a) => a.id !== id && padOf(s, a.id) === button), pad = { ...s.pad, [id]: button };
  if (clash) pad[clash.id] = before;
  return normalizeControls({ ...s, pad });
}
/** What the game should hear when this key is pressed: a key, or null to ignore it. */
export function translateKey(s, key) {
  const k = String(key).toLowerCase(), hit = ACTIONS.find((a) => keyOf(s, a.id) === k);
  if (hit) return hit.key;
  return ACTIONS.some((a) => a.key === k) ? null : k; // a key that was moved elsewhere goes quiet
}
const KEY_NAMES = { " ": "Space", arrowleft: "←", arrowright: "→", arrowup: "↑", arrowdown: "↓", escape: "Esc", control: "Ctrl", pageup: "PgUp", pagedown: "PgDn", capslock: "Caps" };
export const keyLabel = (k) => KEY_NAMES[k] ?? (k.length === 1 ? k.toUpperCase() : k[0].toUpperCase() + k.slice(1));
export const padKind = (id) => (/xbox|xinput|045e/i.test(id ?? "") ? "xbox" : /054c|playstation|dualshock|dualsense|wireless controller/i.test(id ?? "") ? "ps" : /057e|nintendo|joy-con|switch/i.test(id ?? "") ? "switch" : "xbox");
const PAD_NAMES = { xbox: ["A", "B", "X", "Y", "LB", "RB", "LT", "RT", "View", "Menu", "L3", "R3"], ps: ["✕", "○", "□", "△", "L1", "R1", "L2", "R2", "Create", "Options", "L3", "R3"], switch: ["B", "A", "Y", "X", "L", "R", "ZL", "ZR", "−", "+", "L3", "R3"] };
export const padLabel = (kind, b) => PAD_NAMES[kind]?.[b] ?? ["D-pad ↑", "D-pad ↓", "D-pad ←", "D-pad →", "Home"][b - 12] ?? `Button ${b + 1}`;
/** Ignore stick drift near the centre, and ease in from there. */
export function deadzone(x, y, dead = 0.18) { const l = Math.hypot(x, y); if (l < dead) return { x: 0, y: 0 }; const k = Math.min(1, (l - dead) / (1 - dead)) / l; return { x: x * k, y: y * k }; }
/** Stick position from a finger: clamped to the ring, with the outer edge meaning "run". */
export function stickFrom(dx, dy, radius) { const l = Math.hypot(dx, dy), k = l > radius ? radius / l : 1, x = (dx * k) / radius, y = (dy * k) / radius; return { x: Math.abs(x) < 0.12 && Math.abs(y) < 0.12 ? 0 : x, y: Math.abs(x) < 0.12 && Math.abs(y) < 0.12 ? 0 : y, run: l > radius * 1.12 }; }
/** The nearest focusable thing in a direction, for moving round menus with a controller. */
export function nextInDirection(from, list, dir) {
  const [dx, dy] = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir], cx = from.x + from.w / 2, cy = from.y + from.h / 2; let best = -1, score = Infinity;
  list.forEach((r, i) => { const x = r.x + r.w / 2 - cx, y = r.y + r.h / 2 - cy, along = x * dx + y * dy, off = Math.abs(x * dy) + Math.abs(y * dx); if (along < 4) return; const s = along + off * 2.2; if (s < score) { score = s; best = i; } });
  return best;
}

// ── Runtime ──
export function readControls(storage) { try { return normalizeControls(JSON.parse((storage ?? localStorage).getItem(CONTROLS_KEY) || "{}")); } catch { return normalizeControls(); } }
const FOCUS = 'button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex="0"]';
const seen = (e) => { const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth && getComputedStyle(e).visibility !== "hidden"; };
/** Move focus inside `root` with the d-pad or stick. */
export function moveFocus(root, dir) {
  const all = [...root.querySelectorAll(FOCUS)].filter(seen); if (!all.length) return; const now = all.includes(document.activeElement) ? document.activeElement : null;
  if (!now) { all[0].focus(); return; }
  if (now.matches('input[type="range"]') && (dir === "left" || dir === "right")) { dir === "left" ? now.stepDown() : now.stepUp(); now.dispatchEvent(new Event("input", { bubbles: true })); return; }
  const box = (e) => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }, rest = all.filter((e) => e !== now), i = nextInDirection(box(now), rest.map(box), dir);
  if (i >= 0) { rest[i].focus({ preventScroll: true }); rest[i].scrollIntoView({ block: "nearest", behavior: "auto" }); } else if (dir === "down" || dir === "up") now.closest('[role="dialog"]')?.scrollBy({ top: dir === "down" ? 120 : -120 });
}
/**
 * Read the first connected controller every frame. `h.menu()` returns the open
 * panel (or null): in a panel the controller moves focus; otherwise it plays.
 */
export function startPad(h) {
  let raf = 0, held = new Set(), repeat = 0, was = null, stopped = false;
  const tick = (now) => {
    raf = requestAnimationFrame(tick);
    const pad = [...(navigator.getGamepads?.() ?? [])].find((p) => p && p.connected && p.buttons.length >= 10);
    if (!pad || !document.hasFocus() || document.activeElement?.tagName === "IFRAME") { if (held.size || was) { h.axes?.({ x: 0, y: 0 }, { x: 0, y: 0 }, 0, 0); held.forEach((b) => h.button?.(b, false, null)); held = new Set(); was = null; } return; }
    const down = new Set(); pad.buttons.forEach((b, i) => { if (b.pressed || b.value > 0.45) down.add(i); });
    const move = deadzone(pad.axes[0] ?? 0, pad.axes[1] ?? 0), look = deadzone(pad.axes[2] ?? 0, pad.axes[3] ?? 0), menu = h.menu?.() ?? null;
    if (down.size || move.x || move.y || look.x || look.y) h.active?.(padKind(pad.id));
    if (h.capture?.(down)) { held = down; return; }
    if (menu) {
      if (was !== "menu") { h.axes?.({ x: 0, y: 0 }, { x: 0, y: 0 }, 0, 0); held.forEach((b) => h.button?.(b, false, null)); }
      const dir = down.has(12) || move.y < -0.55 ? "up" : down.has(13) || move.y > 0.55 ? "down" : down.has(14) || move.x < -0.55 ? "left" : down.has(15) || move.x > 0.55 ? "right" : null;
      if (dir && now > repeat) { moveFocus(menu, dir); repeat = now + (repeat ? 170 : 330); } if (!dir) repeat = 0;
      if (Math.abs(look.y) > 0.2) (menu.querySelector("[data-scroll]") ?? menu).scrollBy({ top: look.y * 14 });
      if (down.has(0) && !held.has(0)) { const a = document.activeElement; menu.contains(a) && a !== menu ? a.click() : moveFocus(menu, "down"); }
      if (down.has(1) && !held.has(1)) h.back?.();
    } else {
      h.axes?.(move, look, pad.buttons[7]?.value ?? 0, pad.buttons[6]?.value ?? 0);
      if (was !== "menu") { down.forEach((b) => { if (!held.has(b)) h.button?.(b, true, padKind(pad.id)); }); held.forEach((b) => { if (!down.has(b)) h.button?.(b, false, padKind(pad.id)); }); }
    }
    was = menu ? "menu" : "play"; held = down;
  };
  raf = requestAnimationFrame(tick);
  return () => { if (!stopped) { stopped = true; cancelAnimationFrame(raf); } };
}
/** A small tap through the phone: the app's own haptics, or vibration on Android browsers. */
export function buzz(kind = "light", on = true) {
  if (!on) return; try { const cap = window.top?.Capacitor?.Plugins?.Haptics ?? window.Capacitor?.Plugins?.Haptics; if (cap) { void cap.impact({ style: { light: "LIGHT", medium: "MEDIUM", heavy: "HEAVY" }[kind] }); return; } } catch { /* framed elsewhere */ }
  try { navigator.vibrate?.({ light: 8, medium: 16, heavy: 28 }[kind]); } catch { /* not supported */ }
}
/** Hold the screen one way round where the device allows it (both apps, and Android browsers in full screen). */
export async function holdScreen(turn) {
  try { const p = (window.top ?? window).Capacitor?.Plugins?.ScreenOrientation; if (p && (window.top ?? window).Capacitor.isNativePlatform?.()) { await (turn === "auto" ? p.unlock() : p.lock({ orientation: turn })); return true; } } catch { return false; }
  try { const o = (window.top ?? window).screen.orientation; if (turn === "auto") { o.unlock(); return true; } await o.lock(turn); return true; } catch { return false; }
}
