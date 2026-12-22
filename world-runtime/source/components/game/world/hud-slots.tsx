"use client";
/**
 * Places for HUD pieces to live on a touch screen. A piece is written where its
 * logic is; on touch it is shown inside a named place (which lays its contents
 * out in a row or column), so buttons can never sit on top of each other.
 */
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { INPUT, type Mode } from "@/game/core/input-state";

type Store = { hosts: Map<string, HTMLElement>; subs: Set<() => void> };
const g = globalThis as unknown as { __kairosSlots?: Store };
const store: Store = (g.__kairosSlots ??= { hosts: new Map(), subs: new Set() });
const subscribe = (f: () => void) => { store.subs.add(f); return () => { store.subs.delete(f); }; };
export function SlotHost({ name, className }: { name: string; className?: string }) {
  const [el, setEl] = useState<HTMLElement | null>(null);
  useEffect(() => { if (!el) return; store.hosts.set(name, el); store.subs.forEach((f) => f()); return () => { if (store.hosts.get(name) === el) store.hosts.delete(name); queueMicrotask(() => store.subs.forEach((f) => f())); }; }, [el, name]);
  return <div ref={setEl} className={className} data-slot={name} />;
}
const onControls = (f: () => void) => { window.addEventListener("kairos-controls", f); return () => window.removeEventListener("kairos-controls", f); };
export function useInputMode(): Mode { return useSyncExternalStore(onControls, () => INPUT.mode, () => "keys"); }
export function useControls() { return useSyncExternalStore(onControls, () => INPUT.settings, () => INPUT.settings); }
/** Is this a touch device? Its layout stays put even while a controller is in use. */
export function useTouchLayout() { return useSyncExternalStore((f) => { const q = matchMedia("(pointer: coarse)"); q.addEventListener("change", f); return () => q.removeEventListener("change", f); }, () => matchMedia("(pointer: coarse)").matches, () => false); }
/** On touch: shown in the named place (or nowhere while that place is closed). Otherwise: exactly where it is. */
export function Slot({ name, children }: { name: string; children: ReactNode }) {
  const touch = useTouchLayout(), host = useSyncExternalStore(subscribe, () => store.hosts.get(name) ?? null, () => null);
  if (!touch) return <>{children}</>;
  return host ? createPortal(children, host) : null;
}
