"use client";
/**
 * The game's one HUD, on the web, on phones and on tablets, either way round.
 * See docs/design/hud.md for what is always shown, shown in context, or opened on demand.
 *
 * Left thumb moves, right thumb acts, and the sky between them turns the view.
 * Status and menus open as sheets: up from the bottom in portrait, in from the
 * side in landscape. Whatever is in front of you (a door, a person, a seat)
 * lines up above the action buttons instead of floating over the game.
 */
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as Press, type ReactNode } from "react";
import { ArrowUp, Book, BookOpen, Brain, Camera, Check, Droplets, Expand, Flag, HeartPulse, Map as MapIcon, Hand as Clap, Laugh, Pointer, Shield, HelpCircle, Waves, Footprints, Star, Flame, Heart, Music2, PartyPopper, RotateCw, Smile, Sparkles, Utensils, Zap, ChevronsUp, CircleHelp, Eye, Globe2, Hand, House, Menu, Settings2, Smartphone, Users, X } from "lucide-react";
import type { Avatar } from "@/game/core/cosmetics";
import { SEAT } from "@/game/core/camera-view";
import { INPUT, act, buzz, openPanel, saveControls, setMode, stopInput, tapKey } from "@/game/core/input-state";
import { levelProgress } from "@/game/core/progression";
import { gameDateAt } from "@/game/core/game-clock";
import { NEEDS, weatherAt } from "@/game/core/needs";
import { boundKey } from "@/game/core/input-state";
import { lowNeeds, nextGoal } from "@/game/core/hud-rules";
import { MOVES, type MoveId } from "@/game/core/toy-motion";
import { useNeeds } from "./use-needs";
import { did } from "@/game/core/missions";
import { useQuestDone, type Quest } from "./life-hud";
import { keyLabel, stickFrom } from "../../../../../public/controls.mjs";
import { SkinBust } from "../skin-bust";
import { SlotHost, useControls, useInputMode, useTouchLayout } from "./hud-slots";

type Turn = "portrait" | "landscape";
const useTurn = (): Turn => { const q = "(orientation: portrait)"; const [p, set] = useState(() => matchMedia(q).matches); useEffect(() => { const m = matchMedia(q), f = () => { set(m.matches); stopInput(); }; m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, []); return p ? "portrait" : "landscape"; };

/** A button you can press and hold; in layout mode the same button is dragged to a new place. */
function Key({ id, label, children, onDown, onUp, className = "", editing, turn }: { id: string; label: string; children: ReactNode; onDown: () => void; onUp?: () => void; className?: string; editing: boolean; turn: Turn }) {
  const s = useControls(), at = (s.layout[turn] as Record<string, { x: number; y: number }>)[id] ?? { x: 0, y: 0 }, from = useRef<{ px: number; py: number; x: number; y: number } | null>(null), [move, setMove] = useState<{ x: number; y: number } | null>(null), [down, setDown] = useState(false);
  const pos = move ?? at, start = (e: Press) => {
    e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId);
    if (editing) { from.current = { px: e.clientX, py: e.clientY, ...at }; setMove(at); return; }
    setDown(true); buzz("light"); onDown();
  };
  const drag = (e: Press) => { const f = from.current; if (editing && f) setMove({ x: f.x + (e.clientX - f.px) / innerWidth, y: f.y + (e.clientY - f.py) / innerHeight }); };
  const end = () => { if (editing && from.current && move) { saveControls({ ...INPUT.settings, layout: { ...INPUT.settings.layout, [turn]: { ...INPUT.settings.layout[turn], [id]: move } } }); from.current = null; setMove(null); return; } if (down) { setDown(false); onUp?.(); } };
  return <button type="button" data-touch={id} aria-label={label} className={`kx-key ${className} ${down ? "is-down" : ""}`} style={{ translate: `${pos.x * 100}vw ${pos.y * 100}dvh` }} onPointerDown={start} onPointerMove={drag} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end} onContextMenu={(e) => e.preventDefault()}
    onKeyDown={(e) => { if ((e.key === "Enter" || e.key === " ") && !e.repeat) { e.preventDefault(); onDown(); } }} onKeyUp={(e) => { if (e.key === "Enter" || e.key === " ") onUp?.(); }}>{children}</button>;
}

function Stick({ car, editing, turn }: { car: boolean; editing: boolean; turn: Turn }) {
  const s = useControls(), at = (s.layout[turn] as Record<string, { x: number; y: number }>).stick ?? { x: 0, y: 0 };
  const zone = useRef<HTMLDivElement>(null), ring = useRef<HTMLDivElement>(null), finger = useRef<number | null>(null), centre = useRef({ x: 0, y: 0, r: 50 }), ran = useRef(false);
  const [shift, setShift] = useState({ x: 0, y: 0 }), [knob, setKnob] = useState({ x: 0, y: 0, on: false, run: false });
  const [move, setMove] = useState<{ x: number; y: number } | null>(null), from = useRef({ px: 0, py: 0, x: 0, y: 0 });
  const update = (e: Press) => {
    const c = centre.current, v = stickFrom(e.clientX - c.x, e.clientY - c.y, c.r);
    INPUT.x = v.x; INPUT.y = car ? 0 : v.y; INPUT.run = v.run && !car;
    if (v.run !== ran.current) { ran.current = v.run; if (!car) buzz(v.run ? "medium" : "light"); }
    setKnob({ x: v.x * c.r, y: car ? 0 : v.y * c.r, on: true, run: v.run && !car });
  };
  const start = (e: Press) => {
    if (finger.current !== null) return; finger.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); setMode("touch");
    if (editing) { from.current = { px: e.clientX, py: e.clientY, ...at }; setMove(at); return; }
    const r = ring.current!.getBoundingClientRect(), rest = { x: r.left + r.width / 2 - shift.x, y: r.top + r.height / 2 - shift.y };
    // Floating: the stick comes to your thumb, wherever on this side it lands.
    if (s.stick === "floating") { const m = r.width / 2 + 6, z = zone.current!.getBoundingClientRect(), x = Math.max(z.left + m, Math.min(z.right - m, e.clientX)), y = Math.min(innerHeight - m, e.clientY); setShift({ x: x - rest.x, y: y - rest.y }); centre.current = { x, y, r: r.width / 2 }; }
    else centre.current = { ...rest, r: r.width / 2 };
    update(e);
  };
  const end = (e: Press) => {
    if (finger.current !== e.pointerId) return; finger.current = null;
    if (editing) { if (move) saveControls({ ...INPUT.settings, layout: { ...INPUT.settings.layout, [turn]: { ...INPUT.settings.layout[turn], stick: move } } }); setMove(null); return; }
    INPUT.x = INPUT.y = 0; INPUT.run = false; ran.current = false; setShift({ x: 0, y: 0 }); setKnob({ x: 0, y: 0, on: false, run: false });
  };
  useEffect(() => () => { INPUT.x = INPUT.y = 0; INPUT.run = false; }, []);
  const pos = move ?? at;
  return <div ref={zone} className="kx-zone" role="application" aria-label={car ? "Steering: push left or right" : "Move: push to walk, push to the edge to run"} data-touch="stick" onPointerDown={start} onPointerMove={(e) => { if (finger.current !== e.pointerId) return; if (editing) setMove({ x: from.current.x + (e.clientX - from.current.px) / innerWidth, y: from.current.y + (e.clientY - from.current.py) / innerHeight }); else update(e); }} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}>
    <div ref={ring} className={`kx-stick ${knob.on ? "is-on" : ""} ${knob.run ? "is-run" : ""} ${car ? "is-wheel" : ""}`} style={{ translate: `calc(${pos.x * 100}vw + ${shift.x}px) calc(${pos.y * 100}dvh + ${shift.y}px)` }}>
      <i style={{ translate: `${knob.x}px ${knob.y}px` }}>{car ? null : <ChevronsUp aria-hidden />}</i>
    </div>
  </div>;
}

const NEED_ICON: Record<string, ReactNode> = { energy: <Zap />, focus: <Brain />, mood: <Smile />, hunger: <Utensils />, social: <Users />, hygiene: <Droplets /> };
/** Needs stay out of sight until one runs low; then it appears with how much is left. */
function LowNeeds({ onOpen }: { onOpen: () => void }) {
  const { needs } = useNeeds();
  if (!needs) return null;
  return <>{lowNeeds(needs as unknown as Record<string, number>).map((n) => { const d = NEEDS.find((x) => x.id === n.id); return <button key={n.id} type="button" className={`kx-need ${n.urgent ? "is-urgent" : ""}`} aria-label={`${d?.label ?? n.id} is low: ${n.value} out of 100`} title={`${d?.label ?? n.id} is low`} onClick={onOpen} style={{ ["--n" as string]: `${n.value}%`, ["--c" as string]: d?.colour }}><i>{NEED_ICON[n.id] ?? <HeartPulse />}</i></button>; })}</>;
}
/** One goal at a time. Tap it to be shown the way. */
function Goal({ quests, onLocate, onOpen }: { quests: Quest[]; onLocate?: (q: Quest) => boolean; onOpen: () => void }) {
  const local = useQuestDone(quests), g = nextGoal(quests, local), [flash, setFlash] = useState(false), was = useRef(g?.done ?? 0);
  useEffect(() => { if (g && g.done > was.current) { setFlash(true); const t = setTimeout(() => setFlash(false), 2600); was.current = g.done; return () => clearTimeout(t); } was.current = g?.done ?? 0; }, [g?.done]);
  if (!g) return null;
  if (flash) return <p className="kx-goal is-done" role="status"><Check aria-hidden /> <span>Goal done!</span></p>;
  if (!g.quest) return null;
  const q = g.quest;
  return <button type="button" className="kx-goal" data-touch="tasks" onClick={() => { buzz("light"); if (!onLocate?.(q)) onOpen(); }}><Flag aria-hidden /><span>{q.title}</span><small>{g.done}/{g.total}</small></button>;
}
function Clock() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 5000); return () => clearInterval(t); }, []);
  const w = weatherAt(new Date(now));
  return <span className="kx-clock" title={w.kind}>{gameDateAt(now).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" })}<i>{w.temp}°</i></span>;
}
const MOVE_ICON: Record<MoveId, ReactNode> = { wave: <Hand />, dance: <Music2 />, clap: <Clap />, cheer: <PartyPopper />, spin: <RotateCw />, bow: <Smile />, love: <Heart />, worship: <Sparkles />, laugh: <Laugh />, point: <Pointer />, salute: <Shield />, shrug: <HelpCircle />, sway: <Waves />, shuffle: <Footprints />, leap: <Star />, pray: <Flame /> };
/** A ring of moves round the middle of the screen. Pick with a tap, a number key, or the controller. */
function MoveWheel({ onClose, church = false }: { onClose: () => void; church?: boolean }) {
  const box = useRef<HTMLDivElement>(null), [ring, setRing] = useState(0), shown = MOVES.slice(ring * 8, ring * 8 + 8), ringNow = useRef(0); ringNow.current = ring;
  const pick = (m: (typeof MOVES)[number]) => { buzz("medium"); (globalThis as { __kairosEmote?: { anim: string; until: number } }).__kairosEmote = { anim: m.id, until: performance.now() + m.secs * 1000 }; if (m.id === "worship" && church) did("worship"); onClose(); };
  useEffect(() => {
    box.current?.querySelector<HTMLElement>(".kx-move")?.focus({ preventScroll: true });
    const k = (e: KeyboardEvent) => { const n = +e.key; if (n >= 1 && n <= 8) { e.preventDefault(); e.stopPropagation(); pick(MOVES[ringNow.current * 8 + n - 1]); } else if (e.key === "Tab" && !e.shiftKey) { e.preventDefault(); setRing((v) => 1 - v); } else if (e.key === "Escape" || e.key.toLowerCase() === boundKey("moves")) { e.preventDefault(); e.stopPropagation(); onClose(); } };
    addEventListener("keydown", k, true); return () => removeEventListener("keydown", k, true);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <div className="kx-shade kx-wheelback" onClick={onClose}><div ref={box} className="kx-wheel" role="dialog" aria-modal="true" aria-label="Moves" onClick={(e) => e.stopPropagation()}>
    {shown.map((m, i) => <button key={m.id} type="button" className="kx-move" style={{ ["--a" as string]: `${i * 45 - 90}deg`, ["--i" as string]: i }} onClick={() => pick(m)}><span aria-hidden>{MOVE_ICON[m.id]}</span>{m.name}</button>)}
    <div className="kx-wheelmid"><button type="button" onClick={() => setRing(1 - ring)}>{ring ? "Moves 1" : "More"}</button><button type="button" className="kx-round" aria-label="Close" onClick={onClose}><X aria-hidden /></button></div>
  </div></div>;
}
/** Your money, with what you just earned or spent floating off it. */
function Money({ text }: { text: string }) {
  const value = Number(text.replace(/[^0-9.-]/g, "")), was = useRef(value), [pop, setPop] = useState<{ n: number; id: number } | null>(null);
  useEffect(() => { const d = value - was.current; was.current = value; if (!d || !Number.isFinite(d)) return; setPop({ n: d, id: Date.now() }); const t = setTimeout(() => setPop(null), 1700); return () => clearTimeout(t); }, [value]);
  return <small data-touch="wallet" className={pop ? "is-pop" : ""}>{text}{pop && <em key={pop.id} aria-hidden className={pop.n > 0 ? "" : "is-less"}>{pop.n > 0 ? "+" : "−"}{Math.abs(pop.n).toLocaleString()}</em>}</small>;
}
/** Where you just arrived: a title that leaves on its own. */
function PlaceTitle({ place }: { place: string }) {
  const [on, setOn] = useState(true);
  useEffect(() => { setOn(true); const t = setTimeout(() => setOn(false), 3400); return () => clearTimeout(t); }, [place]);
  return on && place ? <p className="kx-place" role="status">{place}</p> : null;
}

export function TouchHud({ avatar, name, money, xp = 0, car = false, bike = false, seats, onMenu, onGrace, story = false, place = "", quests = [], onLocate }: { avatar: Avatar; name: string; money?: string; xp?: number; car?: boolean; bike?: boolean; seats: boolean; onMenu: () => void; onGrace: (route?: string) => void; story?: boolean; place?: string; quests?: Quest[]; onLocate?: (q: Quest) => boolean }) {
  const touch = useTouchLayout(), mode = useInputMode(), s = useControls(), turn = useTurn();
  const [sheet, setSheet] = useState<null | "you" | "menu">(null), [busy, setBusy] = useState(false), [seated, setSeated] = useState(!!SEAT.seat), [editing, setEditing] = useState(false), [wheel, setWheel] = useState(false);
  const box = useRef<HTMLElement>(null);
  useEffect(() => { const t = setInterval(() => { const p = openPanel(); setBusy(!!p && !p.closest(".kx")); }, 200); return () => clearInterval(t); }, []);
  useEffect(() => { if (busy) { stopInput(); setSheet(null); setWheel(false); } }, [busy]);
  useEffect(() => { const f = (e: Event) => { if ((e as CustomEvent<string>).detail === "moves" && !car && !bike && !story) setWheel((v) => !v); }; addEventListener("kairos-act", f); return () => removeEventListener("kairos-act", f); }, [car, bike, story]);
  useEffect(() => { const f = (e: Event) => { const d = (e as CustomEvent<string>).detail; if (d === "sit" || d === "stand") setSeated(d === "sit"); }; addEventListener("kairos-seat", f); return () => removeEventListener("kairos-seat", f); }, []);
  useEffect(() => { const f = () => { setSheet(null); setEditing(true); }; addEventListener("kairos-edit-touch", f); return () => removeEventListener("kairos-edit-touch", f); }, []);
  useEffect(() => { if (sheet) box.current?.querySelector<HTMLElement>("button")?.focus({ preventScroll: true }); if (!sheet) return; const k = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); e.preventDefault(); setSheet(null); } }; addEventListener("keydown", k, true); return () => removeEventListener("keydown", k, true); }, [sheet]);
  const lp = levelProgress(xp), hidden = busy && !editing, playing = touch && !hidden && !sheet && (mode !== "pad" || editing);
  const Dock = ({ id, label, icon, on }: { id: string; label: string; icon: ReactNode; on: () => void }) => <button type="button" className={`kx-dock-${id}`} data-touch={id} aria-label={`${label} (${keyLabel(boundKey(id))})`} onClick={(e) => { e.currentTarget.blur(); on(); }}>{icon}<b>{label}</b><kbd>{keyLabel(boundKey(id))}</kbd></button>;
  const go = (f: () => void) => () => { buzz("light"); setSheet(null); setTimeout(f, 30); };
  const Tile = ({ icon, label, on }: { icon: ReactNode; label: string; on: () => void }) => <button type="button" className="kx-tile" onClick={go(on)}><span aria-hidden>{icon}</span>{label}</button>;
  const edit = { editing, turn };
  return <div className={`kx kx-${touch ? turn : "landscape kx-desk"} ${touch && s.hand === "left" ? "kx-left" : ""} ${hidden ? "kx-off" : ""} ${editing ? "kx-editing" : ""}`} style={{ ["--kx" as string]: s.size, ["--kx-fade" as string]: s.fade } as CSSProperties}>
    <div className="kx-top">
      <div className="kx-tl">
        <button type="button" className="kx-you" data-touch="life" aria-label={`${name}, level ${lp.level}${money ? `, ${money}` : ""}. Open your status`} onClick={() => { buzz(); setSheet("you"); }}>
          <span className="kx-face"><SkinBust avatar={avatar} size={42} /></span>
          <span className="kx-who"><b>{name}</b>{money ? <Money text={money} /> : <small>Bible story</small>}<i aria-hidden><u style={{ width: `${Math.round(lp.fraction * 100)}%` }} /></i></span>
        </button>
        <SlotHost name="life" className="kx-life" />
        {!story && <div className="kx-now"><LowNeeds onOpen={() => setSheet("you")} />{!car && <Goal quests={quests} onLocate={onLocate} onOpen={() => setSheet("you")} />}</div>}
      </div>
      <div className="kx-tr"><div className="kx-mapbox"><SlotHost name="map" className="kx-map" />{!story && <Clock />}</div><button type="button" className="kx-round" data-touch="settings" aria-label="Open the menu" onClick={() => { buzz(); setSheet("menu"); }}><Menu aria-hidden /></button></div>
    </div>
    {!story && <PlaceTitle place={place} />}
    <SlotHost name="toast" className="kx-toast" />
    {playing && <>
      <Stick key={`${turn}${car}`} car={car} {...edit} />
      <div className="kx-right">
        <SlotHost name="ctx" className="kx-ctx" />
        <div className="kx-keys">
          {car ? <>
            <Key id="gas" label="Accelerate" className="kx-gas" onDown={() => { INPUT.gas = 1; }} onUp={() => { INPUT.gas = 0; }} {...edit}><b>Go</b></Key>
            <Key id="brake" label="Brake, then reverse" className="kx-brake" onDown={() => { INPUT.brake = 1; }} onUp={() => { INPUT.brake = 0; }} {...edit}><b>Brake</b></Key>
          </> : <>
            <Key id="jump" label="Jump" className="kx-jump" onDown={() => tapKey(" ")} {...edit}><ArrowUp aria-hidden /><b>Jump</b></Key>
            {!bike && !story && <Key id="push" label={seated ? "Change your hands: rest, pray, raise" : "Push"} onDown={() => tapKey(seated ? "h" : "g")} {...edit}><Hand aria-hidden /><b>{seated ? "Hands" : "Push"}</b></Key>}
            {(seats || seated || editing) && <Key id="sit" label={seated ? "Stand up" : "Sit down"} onDown={() => tapKey("c")} {...edit}><SeatIcon up={seated} /><b>{seated ? "Stand" : "Sit"}</b></Key>}
            {!story && !bike && <Key id="moves" label="Moves: wave, dance, clap" className="kx-moves" onDown={() => {}} onUp={() => setTimeout(() => act("moves"), 60)} {...edit}><PartyPopper aria-hidden /><b>Moves</b></Key>}
            <Key id="view" label="Change view" onDown={() => tapKey("v")} {...edit}><Eye aria-hidden /><b>View</b></Key>
          </>}
          {!story && <Key id="phone" label="Open your phone" className="kx-phone" onDown={() => {}} onUp={() => { /* On release, a beat later: the same tap must not land on whatever opens. */ setTimeout(() => act("phone"), 60); }} {...edit}><Smartphone aria-hidden /><b>Phone</b></Key>}
        </div>
      </div>
    </>}
    {!touch && !hidden && !sheet && !story && <nav className="kx-dock" aria-label="Quick actions">
      {!car && !bike && <Dock id="moves" label="Moves" icon={<PartyPopper aria-hidden />} on={() => act("moves")} />}
      <Dock id="phone" label="Phone" icon={<Smartphone aria-hidden />} on={() => act("phone")} />
      <Dock id="bible" label="Bible" icon={<BookOpen aria-hidden />} on={() => act("bible")} />
      <Dock id="map" label="Map" icon={<MapIcon aria-hidden />} on={() => act("map")} />
    </nav>}
    {!playing && !hidden && !sheet && <div className="kx-right"><SlotHost name="ctx" className="kx-ctx" /></div>}
    {sheet && <div className="kx-shade" onClick={() => setSheet(null)}>
      <section ref={box} className={`kx-sheet kx-sheet-${sheet}`} role="dialog" aria-modal="true" aria-label={sheet === "you" ? "Your status" : "Menu"} onClick={(e) => e.stopPropagation()}>
        <header><h2>{sheet === "you" ? name : "Menu"}</h2><button type="button" className="kx-round" aria-label="Close" onClick={() => setSheet(null)}><X aria-hidden /></button></header>
        <div className="kx-scroll" data-scroll>
          {sheet === "you" ? <SlotHost name="info" className="kx-info" /> : <>
            <SlotHost name="menu" className="kx-go" />
            <div className="kx-tiles">
              {!story && <Tile icon={<Flag />} label="Missions" on={() => window.dispatchEvent(new CustomEvent("kairos-open-missions"))} />}
              {!story && <Tile icon={<Globe2 />} label="World map" on={() => onGrace("atlas")} />}
              {!story && <Tile icon={<Users />} label="Friends" on={() => onGrace("social")} />}
              <Tile icon={<Book />} label="Kids Bible walk" on={() => { (window.top ?? window).location.hash = "#kids"; }} />
              {!story && <Tile icon={<Camera />} label="Photo mode" on={() => window.dispatchEvent(new CustomEvent("kairos-act", { detail: "photo" }))} />}
              <Tile icon={<Settings2 />} label="Controls" on={() => window.dispatchEvent(new CustomEvent("kairos-open-controls"))} />
              {!story && <Tile icon={<CircleHelp />} label="How to play" on={() => window.dispatchEvent(new CustomEvent("kairos-replay-training"))} />}
              {!touch && <Tile icon={<Expand />} label="Full screen" on={() => { try { (window.parent.document.querySelector(".world-fullscreen") as HTMLElement | null)?.click(); } catch { /* not embedded */ } }} />}
              <Tile icon={<House />} label={story ? "Leave the story" : "Main menu"} on={onMenu} />
            </div>
            <SlotHost name="tools" className="kx-tools" />
          </>}
        </div>
      </section>
    </div>}
    {wheel && !hidden && !sheet && !editing && <MoveWheel church={seats} onClose={() => setWheel(false)} />}
    {editing && <div className="kx-edit" role="dialog" aria-label="Arrange your buttons">
      <p><b>Drag any button to where your thumb wants it.</b> This saves for {turn}. Turn your phone to arrange the other way.</p>
      <label>Size <input type="range" min="0.75" max="1.4" step="0.05" value={s.size} onChange={(e) => saveControls({ ...s, size: +e.target.value })} /></label>
      <div><button type="button" onClick={() => saveControls({ ...s, size: 1, layout: { ...s.layout, [turn]: {} } })}>Reset</button><button type="button" className="kx-gold" onClick={() => setEditing(false)}>Done</button></div>
    </div>}
  </div>;
}
const SeatIcon = ({ up }: { up: boolean }) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{up ? <><circle cx="12" cy="4.5" r="2" /><path d="M12 8v7m0 0-3 6m3-6 3 6M8 11l4-2 4 2" /></> : <><path d="M6 3v11h11v7M6 14v7M6 10h9" /></>}</svg>;
