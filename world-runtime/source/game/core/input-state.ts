/**
 * What the player is asking for right now, whichever way they play. Touch, the
 * controller and the movement loop share this one object, even across bundles.
 */
import { ACTIONS, CONTROLS_KEY, buzz as tap, keyOf, normalizeControls, readControls, translateKey } from "../../../../public/controls.mjs";
export type Mode = "touch" | "keys" | "pad";
export type Controls = ReturnType<typeof normalizeControls>;
type Input = { x: number; y: number; lookX: number; run: boolean; gas: number; brake: number; mode: Mode; padKind: string; settings: Controls; mapped?: boolean };
const g = globalThis as unknown as { __kairosInput?: Input };
export const INPUT: Input = (g.__kairosInput ??= { x: 0, y: 0, lookX: 0, run: false, gas: 0, brake: 0, mode: "keys", padKind: "xbox", settings: normalizeControls({}) });
export const stopInput = () => { INPUT.x = INPUT.y = INPUT.lookX = INPUT.gas = INPUT.brake = 0; INPUT.run = false; };
const changed = () => window.dispatchEvent(new CustomEvent("kairos-controls"));
export function setMode(m: Mode) { if (INPUT.mode === m) return; INPUT.mode = m; stopInput(); changed(); }
export function loadControls() { INPUT.settings = readControls(); changed(); }
export function saveControls(next: unknown) { INPUT.settings = normalizeControls(next); try { localStorage.setItem(CONTROLS_KEY, JSON.stringify(INPUT.settings)); } catch { /* lasts for this visit */ } changed(); }
export const buzz = (kind: "light" | "medium" | "heavy" = "light") => tap(kind, INPUT.settings.haptics);

/** Play a key as if it had been pressed on a keyboard, so every system hears it the same way. */
const ours = new WeakSet<Event>();
export function sendKey(key: string, type: "keydown" | "keyup" = "keydown") { const e = new KeyboardEvent(type, { key, bubbles: true, cancelable: true }); ours.add(e); (document.body ?? window).dispatchEvent(e); }
export const tapKey = (key: string) => { sendKey(key); setTimeout(() => sendKey(key, "keyup"), 60); };
const visible = (e: Element) => (e as HTMLElement).getClientRects().length > 0;
/** The button for whatever is in front of you: a door, a person, a seat, a car. */
export const contextButton = () => [...document.querySelectorAll<HTMLButtonElement>('.arcade-btn, button[data-hud="action"], button[data-hud="family-talk"], button[data-hud="lucky"]')].find(visible) ?? null;
/** Do an action by name. */
export function act(id: string, down = true) {
  const a = ACTIONS.find((x) => x.id === id); if (!a) return;
  if (!down) { sendKey(a.key, "keyup"); return; }
  if (id === "interact") { const b = contextButton(); if (b) { b.click(); return; } }
  if ("open" in a) { window.dispatchEvent(new CustomEvent("kairos-act", { detail: id })); return; }
  sendKey(a.key);
}
const PANEL = '[role="dialog"], [aria-modal="true"], .kp-phone, .ip-room, .lh-back, .gs-studio, .lb-back, .pv-scene';
export const openPanel = () => { const all = [...document.querySelectorAll<HTMLElement>(PANEL)].filter(visible); return all.at(-1) ?? null; };

/** Your own key bindings: the pressed key becomes the key the game listens for. */
export function installKeys() {
  if (INPUT.mapped) return () => {}; INPUT.mapped = true;
  const typing = (t: EventTarget | null) => t instanceof HTMLElement && !!t.closest("input, textarea, select, [contenteditable=true], [data-capture]");
  const on = (e: KeyboardEvent) => {
    if (ours.has(e) || !e.isTrusted && !(window as unknown as { __kairosTestKeys?: boolean }).__kairosTestKeys || typing(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.type === "keydown") setMode("keys");
    if (openPanel()) return;
    const want = translateKey(INPUT.settings, e.key), a = ACTIONS.find((x) => x.key === want);
    if (want === e.key.toLowerCase() && !(a && "open" in a)) return;
    e.stopImmediatePropagation(); e.preventDefault();
    if (!want) return;
    if (a && "open" in a) { if (e.type === "keydown" && !e.repeat) act(a.id); } else sendKey(want, e.type as "keydown" | "keyup");
  };
  window.addEventListener("keydown", on, true); window.addEventListener("keyup", on, true);
  return () => { INPUT.mapped = false; window.removeEventListener("keydown", on, true); window.removeEventListener("keyup", on, true); };
}
export const boundKey = (id: string) => keyOf(INPUT.settings, id);
