"use client";
/** The building inventory: a quick row of nine, every item on its own shelf, search, and paint. */
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Eraser, LayoutGrid, RotateCw, Search, Undo2, X } from "lucide-react";
import { findItems, ITEMS, itemOf, SHELVES } from "../../../../../server/party/items.mjs";
import { COLOURS, FOR_STORY } from "../../../../../server/party/content.mjs";
export interface Tool { piece: number; colour: number; turn: number; dig: boolean }
interface Item { n: number; id: string; name: string; shelf: string; size: number[]; colour: number; paint: boolean }
const ALL = ITEMS as Item[], ACROSS = 14, ROWS = Math.ceil(ALL.length / ACROSS), PAINTS = ["Cream", "Sand", "Wood", "Dark wood", "Stone", "Slate", "Red", "Orange", "Gold", "Green", "Teal", "Blue", "Navy", "Purple", "Pink", "White", "Black", "Wine", "Brick", "Pale stone", "Forest", "Sky", "Peach", "Bronze"];
const big = (i: Item) => i.size[0] > 1 || i.size[2] > 1 || i.size[1] > 2;
export const Picture = ({ n }: { n: number }) => <i className="pt-pic" aria-hidden style={{ backgroundPosition: `${((n % ACROSS) / (ACROSS - 1)) * 100}% ${(Math.floor(n / ACROSS) / (ROWS - 1)) * 100}%`, backgroundSize: `${ACROSS * 100}% ${ROWS * 100}%` } as CSSProperties} />;
const starter = (theme: string) => [...new Set([...((FOR_STORY as Record<string, number[]>)[theme] ?? []).slice(0, 6), itemOf("block").n, itemOf("stairs").n, itemOf("bush").n, itemOf("palm").n, itemOf("stone").n])].slice(0, innerWidth < 760 ? 6 : 9);

export function BuildKit({ tool, setTool, theme, time, touch, undo, canUndo }: { tool: Tool; setTool: (f: (t: Tool) => Tool) => void; theme: string; time: string; touch: boolean; undo: () => void; canUndo: boolean }) {
  const [open, setOpen] = useState(false), [shelf, setShelf] = useState("story"), [q, setQ] = useState(""), [slots, setSlots] = useState<number[]>(() => starter(theme)), used = useRef<number[]>([]), opener = useRef<HTMLButtonElement>(null), panel = useRef<HTMLDivElement>(null), now = ALL[tool.piece] ?? ALL[0];
  const take = useCallback((n: number) => { setTool((t) => ({ ...t, piece: n, colour: ALL[n].colour, dig: false })); used.current = [n, ...used.current.filter((x) => x !== n)]; }, [setTool]);
  useEffect(() => { const s = starter(theme); setSlots(s); used.current = []; take(s[0]); }, [theme, take]);
  // Whatever is being held always has a place in the quick row; the one unused for longest makes way.
  useEffect(() => { setSlots((s) => { if (s.includes(tool.piece)) return s; const age = (n: number) => { const i = used.current.indexOf(n); return i < 0 ? 99 : i; }; let out = s.length - 1; for (let i = s.length - 1; i >= 0; i--) if (age(s[i]) > age(s[out])) out = i; return s.map((n, i) => (i === out ? tool.piece : n)); }); }, [tool.piece]);
  const close = useCallback(() => { setOpen(false); opener.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => { const kd = (e: KeyboardEvent) => { const typing = (e.target as HTMLElement)?.tagName === "INPUT", k = e.key.toLowerCase(); if (k === "escape" && open) { e.stopImmediatePropagation(); e.preventDefault(); close(); return; } if (typing || e.repeat || e.ctrlKey || e.metaKey) return; if (k === "e") { e.stopImmediatePropagation(); e.preventDefault(); if (open) close(); else setOpen(true); } else if (/^[1-9]$/.test(k) && slots[Number(k) - 1] !== undefined) take(slots[Number(k) - 1]); else if (k === "z") undo(); }; addEventListener("keydown", kd, true); return () => removeEventListener("keydown", kd, true); }, [open, slots, take, undo, close]);
  useEffect(() => { if (open) (touch ? panel.current : panel.current?.querySelector("input"))?.focus({ preventScroll: true }); else setQ(""); }, [open, touch]);
  const list = useMemo(() => (q.trim() ? (findItems(q) as Item[]) : shelf === "story" ? ((FOR_STORY as Record<string, number[]>)[theme] ?? []).map((n) => ALL[n]) : ALL.filter((i) => i.shelf === shelf)), [q, shelf, theme]);
  return <>
    <div className="pt-build">
      <div className="pt-row">
        <button ref={opener} type="button" className="pt-tool is-items" aria-expanded={open} onClick={() => setOpen(true)}><LayoutGrid aria-hidden /><span>Items</span></button>
        <div className="pt-slots" role="group" aria-label="Quick items">{slots.map((n, i) => <button key={n} type="button" aria-label={ALL[n].name} title={ALL[n].name} aria-pressed={!tool.dig && tool.piece === n} onClick={() => take(n)}><Picture n={n} />{!touch && <kbd>{i + 1}</kbd>}</button>)}</div>
        <button type="button" className="pt-tool" aria-label="Turn" onClick={() => setTool((t) => ({ ...t, turn: (t.turn + 1) & 3 }))}><RotateCw aria-hidden /><span>Turn</span></button>
        <button type="button" className="pt-tool" aria-label="Remove" aria-pressed={tool.dig} onClick={() => setTool((t) => ({ ...t, dig: !t.dig }))}><Eraser aria-hidden /><span>Remove</span></button>
        <button type="button" className="pt-tool" aria-label="Undo" disabled={!canUndo} onClick={undo}><Undo2 aria-hidden /><span>Undo</span></button>
      </div>
      <div className="pt-row"><p className="pt-held" aria-live="polite">{tool.dig ? "Tap a piece to remove it" : now.name}</p>{now.paint && !tool.dig ? <div className="pt-colours" role="group" aria-label="Paint">{COLOURS.map((c: string, i: number) => <button key={c} type="button" aria-label={PAINTS[i]} title={PAINTS[i]} aria-pressed={tool.colour === i} style={{ background: c }} onClick={() => setTool((t) => ({ ...t, colour: i }))} />)}</div> : <p className="pt-plain">{tool.dig ? "" : "Comes in its own colours"}</p>}</div>
    </div>
    {open && <div className="pt-bag" role="dialog" aria-modal="true" aria-label="All items" ref={panel} tabIndex={-1}>
      <header><h2>Items</h2><label><Search aria-hidden /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search, like manger or roof" aria-label="Search items" enterKeyHint="search" onKeyDown={(e) => { if (e.key !== "Enter") return; e.preventDefault(); if (list[0]) { take(list[0].n); close(); } }} /></label><b>{time}</b><button type="button" className="pt-round" aria-label="Close items" onClick={close}><X aria-hidden /></button></header>
      <div className="pt-shelves" role="group" aria-label="Shelves">{[["story", "For this story"], ...SHELVES].map(([id, name]) => <button key={id} type="button" aria-pressed={!q.trim() && shelf === id} onClick={() => { setQ(""); setShelf(id); panel.current?.querySelector(".pt-goods")?.scrollTo(0, 0); }}>{name}</button>)}</div>
      <div className="pt-goods">{list.map((i) => <button key={i.id} type="button" aria-pressed={tool.piece === i.n} onClick={() => { take(i.n); close(); }}><Picture n={i.n} /><span>{i.name}</span>{big(i) && <small aria-label={`${i.size[0]} wide, ${i.size[1]} tall, ${i.size[2]} deep`}>{i.size.join("×")}</small>}</button>)}{!list.length && <p>Nothing called that yet. Try a shorter word.</p>}</div>
    </div>}
  </>;
}
