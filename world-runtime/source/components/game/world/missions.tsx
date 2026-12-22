"use client";
/** The missions panel: one mission at a time, each growing out of a Kharis message. */
import { useEffect, useMemo, useRef, useState } from "react";
import { Award, Check, ChevronLeft, X } from "lucide-react";
import { messageById, readStudy } from "../../../../../public/kharis-messages.mjs";
import { countsFor, HOW, MISSION_EVENT, MISSIONS, missionById, nextMission, readMissions, startMission, stepNow, writeMissions, type Mission, type MissionSave } from "@/game/core/missions";
import type { Quest } from "./life-hud";

const studied = (id: string) => !!(readStudy() as Record<string, { done?: boolean }>)[id]?.done;
export function useMissions() {
  const [save, setSave] = useState<MissionSave>(() => readMissions());
  useEffect(() => { const f = () => setSave(readMissions()); addEventListener(MISSION_EVENT, f); return () => removeEventListener(MISSION_EVENT, f); }, []);
  const quests = useMemo<Quest[]>(() => { const x = missionById(save.active); if (!x) { const n = nextMission(save); return n ? [{ id: "mission-new", title: `New mission: ${n.title}`, tag: "Mission" }] : []; } const got = countsFor(save, x); return x.steps.map((s, i) => ({ id: `${x.id}-${i}`, title: s.n > 1 ? `${s.say} (${got[i]} of ${s.n})` : s.say, tag: HOW[s.do].tag, done: got[i] >= s.n })); }, [save]);
  return { save, quests, begin: (id: string) => { const v = startMission(readMissions(), id, studied(id)); writeMissions(v); setSave(v); }, stop: () => { const v = { ...readMissions(), active: null }; writeMissions(v); setSave(v); } };
}
export function MissionsPanel({ missions, onStudy, onClose }: { missions: ReturnType<typeof useMissions>; onStudy: (id: string) => void; onClose: () => void }) {
  const { save } = missions, [open, setOpen] = useState<string | null>(save.active), box = useRef<HTMLElement>(null), x = missionById(open), done = Object.keys(save.done).length;
  useEffect(() => { box.current?.querySelector<HTMLElement>(".ms-body button")?.focus({ preventScroll: true }); }, [open]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); onClose(); } }; addEventListener("keydown", k, true); return () => removeEventListener("keydown", k, true); }, [onClose]);
  return <div className="ms-shade" onClick={onClose}><section ref={box} className="ms" role="dialog" aria-modal="true" aria-label="Missions" onClick={(e) => e.stopPropagation()}>
    <header>{x ? <button type="button" className="ms-round" aria-label="All missions" onClick={() => setOpen(null)}><ChevronLeft aria-hidden /></button> : null}<h2>{x ? x.title : "Missions"}</h2><span>{done} of {MISSIONS.length} done</span><button type="button" className="ms-round" aria-label="Close" onClick={onClose}><X aria-hidden /></button></header>
    <div className="ms-body" data-scroll>{x ? <One x={x} missions={missions} onStudy={onStudy} /> : <ul className="ms-list">{MISSIONS.map((q) => { const msg = messageById(q.id), over = !!save.done[q.id], on = save.active === q.id, got = countsFor(save, q), parts = q.steps.filter((s, i) => got[i] >= s.n).length; return <li key={q.id}><button type="button" className={over ? "is-done" : on ? "is-on" : ""} onClick={() => setOpen(q.id)}><b>{q.title}</b><small>{msg?.title}</small><em>{over ? <><Award aria-hidden /> {q.badge}</> : on ? `On now · ${parts} of ${q.steps.length}` : `${q.grace} Grace`}</em></button></li>; })}</ul>}</div>
  </section></div>;
}
function One({ x, missions, onStudy }: { x: Mission; missions: ReturnType<typeof useMissions>; onStudy: (id: string) => void }) {
  const { save } = missions, msg = messageById(x.id), got = countsFor(save, x), on = save.active === x.id, over = !!save.done[x.id], now = stepNow(save, x);
  return <div className="ms-one"><div><p className="ms-call">{x.call}</p><p className="ms-from">From the message <b>{msg?.title}</b>, {msg?.ref}</p><blockquote>{msg?.verse}</blockquote>
    <div className="ms-keys">{over ? <p className="ms-badge"><Award aria-hidden /> {x.badge}</p> : on ? <button type="button" className="ms-quiet" onClick={missions.stop}>Set it aside</button> : <button type="button" className="ms-go" onClick={() => missions.begin(x.id)}>{save.active ? "Switch to this mission" : "Take this mission"}</button>}<button type="button" className="ms-quiet" onClick={() => onStudy(x.id)}>Open the study</button></div></div>
    <ol>{x.steps.map((s, i) => { const full = got[i] >= s.n; return <li key={i} className={full ? "is-done" : on && i === now ? "is-now" : ""}><i>{full ? <Check aria-hidden /> : i + 1}</i><span><b>{s.say}</b><small>{full ? "Done" : HOW[s.do].hint}</small></span>{s.n > 1 && <em>{Math.min(got[i], s.n)}/{s.n}</em>}</li>; })}</ol></div>;
}
