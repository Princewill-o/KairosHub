"use client";
/** Where next? Countries and holy places, opened from the Grand Lobby and the airport. */
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { LANDS, type Land } from "@/game/core/lands";
export function LandsPanel({ kind, here, onGo, onClose }: { kind: Land["kind"]; here?: string; onGo: (l: Land) => void; onClose: () => void }) {
  const [tab, setTab] = useState(kind), box = useRef<HTMLElement>(null);
  useEffect(() => { box.current?.querySelector<HTMLElement>(".ln-list button")?.focus({ preventScroll: true }); }, [tab]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); onClose(); } }; addEventListener("keydown", k, true); return () => removeEventListener("keydown", k, true); }, [onClose]);
  return <div className="ms-shade" onClick={onClose}><section ref={box} className="ms ln" role="dialog" aria-modal="true" aria-label="Places to visit" onClick={(e) => e.stopPropagation()}>
    <header><h2>Where next?</h2><div className="ln-tabs" role="tablist">{(["country", "holy"] as const).map((t) => <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)}>{t === "country" ? "Countries" : "Holy places"}</button>)}</div><button type="button" className="ms-round" aria-label="Close" onClick={onClose}><X aria-hidden /></button></header>
    <div className="ms-body" data-scroll><ul className="ln-list">{LANDS.filter((l) => l.kind === tab).map((l) => <li key={l.id}><button type="button" disabled={here === l.id} style={{ "--a": l.pal.sky, "--b": l.pal.ground[0], "--c": l.colour } as React.CSSProperties} onClick={() => onGo(l)}><i aria-hidden><u /><s /></i><b>{l.kind === "country" ? l.region : l.name}</b><small>{l.kind === "country" ? `${l.name} · ` : ""}{l.line}</small></button></li>)}</ul></div>
  </section></div>;
}
