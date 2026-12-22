"use client";
/** Controls: touch layout, keyboard and controller mapping, and how the screen turns. */
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { INPUT, act, buzz, openPanel, saveControls, sendKey, setMode } from "@/game/core/input-state";
import { ACTIONS, PAD_ACTIONS, DEFAULTS, bindKey, bindPad, holdScreen, keyLabel, keyOf, normalizeControls, padLabel, padOf, startPad } from "../../../../../public/controls.mjs";
import { useControls, useInputMode, useTouchLayout } from "./hud-slots";

let capture: ((button: number) => void) | null = null, armed = false;
/** Plug the controller into the same actions as every other way of playing. */
export function playWithPad() {
  let running = false;
  return startPad({
    menu: openPanel,
    active: (kind) => { INPUT.padKind = kind; setMode("pad"); },
    axes: (move, look, rt, lt) => {
      if (INPUT.mode !== "pad") return;
      INPUT.x = move.x; INPUT.y = move.y; INPUT.lookX = look.x; INPUT.gas = rt > 0.08 ? rt : 0; INPUT.brake = lt > 0.08 ? lt : 0;
      if (!move.x && !move.y) running = false;
      INPUT.run = running || Math.hypot(move.x, move.y) > 0.98 && heldRun;
    },
    button: (b, down) => {
      const a = PAD_ACTIONS.find((x) => padOf(INPUT.settings, x.id) === b);
      if (b === 10 && down) running = !running;
      if (!a) return;
      if (a.id === "run") { heldRun = down; INPUT.run = down; return; }
      act(a.id, down); if (down) buzz("light");
    },
    back: () => { sendKey("Escape"); sendKey("Escape", "keyup"); },
    capture: (down) => { if (!capture) return false; if (!down.size) armed = true; else if (armed) { const f = capture; capture = null; f([...down][0]); } return true; },
  });
}
let heldRun = false;

type Tab = "touch" | "keys" | "pad";
export function ControlsPanel() {
  const s = useControls(), touch = useTouchLayout(), mode = useInputMode();
  const [open, setOpen] = useState(false), [tab, setTab] = useState<Tab>("keys"), [asking, setAsking] = useState<string | null>(null), [note, setNote] = useState("");
  const box = useRef<HTMLElement>(null);
  useEffect(() => { const f = () => { setTab(mode === "pad" ? "pad" : touch ? "touch" : "keys"); setNote(""); setOpen(true); }; addEventListener("kairos-open-controls", f); return () => removeEventListener("kairos-open-controls", f); }, [mode, touch]);
  useEffect(() => { if (open) box.current?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus(); }, [open]);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => {
      if (asking && tab === "keys") {
        e.preventDefault(); e.stopImmediatePropagation(); const id = asking; setAsking(null);
        if (e.key === "Escape") { setNote("Kept as it was."); return; }
        const next = bindKey(INPUT.settings, id, e.key);
        if (next === INPUT.settings) { setNote("That key can't be used. Try another."); return; }
        const swapped = ACTIONS.find((a) => a.id !== id && keyOf(INPUT.settings, a.id) !== keyOf(next, a.id)); saveControls(next);
        setNote(`${ACTIONS.find((a) => a.id === id)!.name} is now ${keyLabel(keyOf(next, id))}.${swapped ? ` ${swapped.name} moved to ${keyLabel(keyOf(next, swapped.id))}.` : ""}`); return;
      }
      if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); if (asking) { capture = null; setAsking(null); } else setOpen(false); }
    };
    addEventListener("keydown", k, true); return () => removeEventListener("keydown", k, true);
  }, [open, asking, tab]);
  // The site's own bar sits above this page, so ask it to step aside.
  useEffect(() => { try { parent.postMessage({ type: "kairos-world:panel", open }, location.origin); } catch { /* not embedded */ } }, [open]);
  if (!open) return null;
  const askPad = (id: string) => { setAsking(id); armed = false; capture = (b) => { const next = bindPad(INPUT.settings, id, b); saveControls(next); setAsking(null); setNote(`${ACTIONS.find((a) => a.id === id)!.name} is now ${padLabel(INPUT.padKind, b)}.`); }; };
  const set = (more: Partial<typeof s>) => saveControls({ ...s, ...more });
  const Pick = ({ label, hint, value, options, on }: { label: string; hint?: string; value: string; options: [string, string][]; on: (v: string) => void }) => <fieldset className="kc-row"><legend>{label}{hint && <small>{hint}</small>}</legend><div className="kc-seg">{options.map(([v, t]) => <button key={v} type="button" aria-pressed={v === value} onClick={() => on(v)}>{t}</button>)}</div></fieldset>;
  const canTurn = !!(window.top as unknown as { Capacitor?: unknown })?.Capacitor || /Android/i.test(navigator.userAgent);
  const list = tab === "pad" ? PAD_ACTIONS : ACTIONS;
  return <div className="kc-back" onClick={() => setOpen(false)}>
    <section ref={box} className="kc-panel" role="dialog" aria-modal="true" aria-labelledby="kc-title" onClick={(e) => e.stopPropagation()}>
      <header><h2 id="kc-title">Controls</h2><button type="button" className="kx-round" aria-label="Close controls" onClick={() => setOpen(false)}><X aria-hidden /></button></header>
      <nav role="tablist" aria-label="Ways to play">{([["touch", "Touch"], ["keys", "Keyboard"], ["pad", "Controller"]] as [Tab, string][]).map(([id, t]) => <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => { capture = null; setAsking(null); setNote(""); setTab(id); }}>{t}</button>)}</nav>
      <div className="kc-body" data-scroll>
        {tab === "touch" && <>
          <Pick label="Move with your" value={s.hand === "left" ? "left" : "right"} options={[["right", "Left thumb"], ["left", "Right thumb"]]} on={(v) => set({ hand: v as "left" })} />
          <Pick label="Thumbstick" hint="Floating comes to wherever your thumb lands." value={s.stick} options={[["floating", "Floating"], ["fixed", "Stays put"]]} on={(v) => set({ stick: v as "fixed" })} />
          <Pick label="View follows you" hint="Swings round as you walk, so one thumb is enough." value={s.follow ? "on" : "off"} options={[["on", "On"], ["off", "Off"]]} on={(v) => set({ follow: v === "on" })} />
          <label className="kc-row"><span>Button size</span><input type="range" min="0.75" max="1.4" step="0.05" value={s.size} onChange={(e) => set({ size: +e.target.value })} /></label>
          <label className="kc-row"><span>Button strength</span><input type="range" min="0.35" max="1" step="0.05" value={s.fade} onChange={(e) => set({ fade: +e.target.value })} /></label>
          <Pick label="Vibration" value={s.haptics ? "on" : "off"} options={[["on", "On"], ["off", "Off"]]} on={(v) => { set({ haptics: v === "on" }); if (v === "on") buzz("medium"); }} />
          {canTurn && <Pick label="Screen" value={s.turn} options={[["auto", "Turns with phone"], ["landscape", "Landscape"], ["portrait", "Portrait"]]} on={(v) => { set({ turn: v as "auto" }); void holdScreen(v).then((ok) => setNote(ok ? "" : "This browser only allows that in full screen. The app can do it.")); }} />}
          {touch && <button type="button" className="kc-wide" onClick={() => { setOpen(false); window.dispatchEvent(new CustomEvent("kairos-edit-touch")); }}>Move the buttons around</button>}
          <p className="kc-tip">Push the stick to its edge to run. Drag anywhere else to look round. Pinch to zoom.</p>
        </>}
        <label className="kc-row"><span>Look speed</span><input type="range" min="0.3" max="2.5" step="0.1" value={s.look} onChange={(e) => set({ look: +e.target.value })} /></label>
        {tab !== "touch" && <>
          {tab === "pad" && <p className="kc-tip">Works with Xbox, PlayStation, Switch and most Bluetooth controllers. Left stick walks, right stick looks, triggers drive. In menus, use the D-pad, {padLabel(INPUT.padKind, 0)} to choose and {padLabel(INPUT.padKind, 1)} to go back.</p>}
          {["Move", "Do", "Open"].map((g) => <section key={g} className="kc-group"><h3>{g}</h3>{list.filter((a) => a.group === g).map((a) => { const label = tab === "pad" ? padLabel(INPUT.padKind, padOf(s, a.id)) : keyLabel(keyOf(s, a.id)); return <div key={a.id} className="kc-bind"><span>{a.name}</span>{a.id === "menu" && tab === "keys" ? <kbd>{label}</kbd> : <button type="button" data-capture={asking === a.id || undefined} aria-label={`${a.name}: ${label}. Change`} aria-pressed={asking === a.id} onClick={() => { setNote(""); tab === "pad" ? askPad(a.id) : setAsking(a.id); }}>{asking === a.id ? (tab === "pad" ? "Press a button…" : "Press a key…") : label}</button>}</div>; })}</section>)}
          {tab === "keys" && <p className="kc-tip">The ↑ and ↓ arrows always walk too. Choosing a key that's in use swaps the two.</p>}
        </>}
      </div>
      <footer><p role="status">{note}</p><button type="button" onClick={() => { saveControls(normalizeControls(tab === "touch" ? { ...s, ...DEFAULTS, keys: s.keys, pad: s.pad } : tab === "keys" ? { ...s, keys: {} } : { ...s, pad: {} })); setNote("Back to the standard controls."); }}>Reset {tab === "touch" ? "touch" : tab === "keys" ? "keyboard" : "controller"}</button></footer>
    </section>
  </div>;
}

