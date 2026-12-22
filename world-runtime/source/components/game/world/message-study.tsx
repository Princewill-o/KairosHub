"use client";
/**
 * Messages from Kharis Church and Kharis Phase Two, broken down to understand and live out:
 * the big idea, the setting, each point with its scripture, hard words, a check, and one
 * thing to do this week. Your character reads, thinks and prays along beside the panel.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { BookOpen, Check, ExternalLink, Headphones } from "lucide-react";
import { drawLesson } from "../../../../../public/motion-lessons.mjs";
import { KP2_SERVICES, KP2_SOURCE, MESSAGES, NOTE, PODCAST, messageDate, newEpisodes, readStudy, saveStudy, serviceName } from "../../../../../public/kharis-messages.mjs";

type Message = (typeof MESSAGES)[number];
type Study = Record<string, { step?: number; done?: boolean; live?: number; score?: number }>;
type Episode = { title: string; date: string | null; link: string; kp2: boolean; ref: string | null };
const PAGES = ["Big idea", "Break it down", "Words", "Check", "Live it"];
const own = () => readStudy(localStorage) as Study;

export function MessageList({ onOpen }: { onOpen: (id: string) => void }) {
  const [show, setShow] = useState<"all" | "sunday" | "kp2">("all"), [fresh, setFresh] = useState<Episode[]>([]);
  const study = useMemo(own, []);
  useEffect(() => { const ctl = new AbortController(); fetch("/api/kharis", { signal: ctl.signal }).then((r) => (r.ok ? r.json() : null)).then((d) => d && setFresh((newEpisodes(d.episodes) as Episode[]).filter((e) => (e.date ?? "") > (MESSAGES[0].date ?? "")))).catch(() => { /* the studies below work without a connection */ }); return () => ctl.abort(); }, []);
  const list = MESSAGES.filter((m) => show === "all" || m.service === show), top = MESSAGES[0], done = MESSAGES.filter((m) => study[m.id]?.done).length;
  return <div className="km2">
    {show === "all" && <button className="km2-top" onClick={() => onOpen(top.id)}><Motion m={top} still /><span><small>NEWEST STUDY · {messageDate(top)}</small><b>{top.title}</b><em>{top.idea}</em></span></button>}
    <div className="km2-filter" role="group" aria-label="Choose a service">{([["all", "All"], ["sunday", "Kharis Church"], ["kp2", "Kharis Phase Two"]] as const).map(([id, label]) => <button key={id} aria-pressed={show === id} onClick={() => setShow(id)}>{label}</button>)}<span>{done} of {MESSAGES.length} studied</span></div>
    {fresh.filter((e) => show === "all" || e.kp2 === (show === "kp2")).map((e) => <a key={e.link} className="km2-row is-new" href={e.link} target="_blank" rel="noreferrer"><Headphones aria-hidden /><span><b>{e.title}</b><small>{e.ref ? e.ref + " · " : ""}Just published. Listen now, study notes to follow.</small></span><ExternalLink aria-hidden /></a>)}
    {list.map((m) => <button key={m.id} className="km2-row" onClick={() => onOpen(m.id)}>{study[m.id]?.done ? <Check aria-hidden /> : <BookOpen aria-hidden />}<span><b>{m.title}</b><small>{m.speaker} · {messageDate(m)} · {m.ref}</small></span><i className={m.service === "kp2" ? "is-kp2" : ""}>{m.service === "kp2" ? "KP2" : m.theme}</i></button>)}
    {show === "kp2" && <section className="km2-services"><h3>Where Kharis Phase Two meets</h3><ul>{KP2_SERVICES.map((s) => <li key={s.place}><b>{s.place}</b><span>{s.when}</span><small>{s.venue}</small></li>)}</ul><p>From <a href={KP2_SOURCE} target="_blank" rel="noreferrer">kharis.org/kp2</a>, checked December 2026. Times can change, so check there before you travel.</p></section>}
    <p className="km2-note">{NOTE} <a href={PODCAST} target="_blank" rel="noreferrer">All messages</a></p>
  </div>;
}

/** The message's picture, built from low-poly pieces that fly together. */
function Motion({ m, still = false }: { m: Message; still?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!, ctx = c.getContext("2d")!, t0 = performance.now(), calm = still || matchMedia("(prefers-reduced-motion: reduce)").matches; let raf = 0;
    const lesson = { id: m.id, kicker: serviceName(m), title: m.title, ref: m.ref, verse: m.verse, emblem: m.emblem, categories: [], sermon: { video: "", start: 0, end: 0, title: m.title } };
    const frame = () => {
      const d = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight; if (w && h) { if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); } ctx.setTransform(d, 0, 0, d, 0, 0); drawLesson(ctx, lesson, calm ? 9.5 : Math.min((performance.now() - t0) / 1000, 10.6), w, h, { loop: false }); }
      if (!calm || !w) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame); return () => cancelAnimationFrame(raf);
  }, [m, still]);
  return <canvas ref={ref} className="km2-motion" aria-hidden />;
}

/** The answers in a fixed but mixed order, so the right one isn't always first. */
const mixed = <T,>(list: T[], seed: string) => { return list.map((x, i) => { let k = 7 + i * 131; for (const c of seed) k = (Math.imul(k ^ c.charCodeAt(0), 2654435761) >>> 0) % 1000003; return { x, k }; }).sort((a, b) => a.k - b.k).map((o) => o.x); };

export function MessageStudy({ message: m, onEmote, onDone, onBack, game }: { message: Message; onEmote: (anim: string) => void; onDone: (score: number) => void; onBack: () => void; game?: () => void }) {
  const before = useMemo(() => own()[m.id], [m]);
  const [page, setPage] = useState(0), [point, setPoint] = useState(0), [ask, setAsk] = useState(0), [picked, setPicked] = useState<string | null>(null), [right, setRight] = useState(0), [live, setLive] = useState<number | null>(before?.live ?? null), [ended, setEnded] = useState(!!before?.done);
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => { onEmote(["read", "think", "read", "think", "pray"][page]); saveStudy(m.id, { step: page }, localStorage); top.current?.scrollIntoView({ block: "start" }); top.current?.focus({ preventScroll: true }); }, [page, point]); // eslint-disable-line react-hooks/exhaustive-deps
  const q = m.check[ask], options = useMemo(() => (q ? mixed(q.options, m.id + ask) : []), [q, m.id, ask]), hit = q?.options.find((o) => o.label === picked);
  const finish = () => { const score = Math.round((right / m.check.length) * 100); saveStudy(m.id, { done: true, live: live ?? 0, score }, localStorage); if (!ended) onDone(score); setEnded(true); onEmote("cheer"); };
  return <div className="km2 km2-study" ref={top} tabIndex={-1}>
    <button className="kh-back" onClick={onBack}>‹ Messages</button>
    <ol className="km2-steps">{PAGES.map((name, i) => <li key={name}><button aria-current={page === i ? "step" : undefined} className={i < page ? "is-done" : ""} onClick={() => setPage(i)}><i>{i + 1}</i>{name}</button></li>)}</ol>
    <div className="km2-page" key={page === 1 ? "p" + point : page === 3 ? "c" + ask : page}>
      {page === 0 && <>
        <Motion m={m} />
        <small className="km2-by">{serviceName(m)} · {m.speaker} · {messageDate(m)}{m.minutes ? ` · ${m.minutes} min` : ""}</small>
        <h3>{m.title}</h3>
        <p className="km2-idea">{m.idea}</p>
        <blockquote>“{m.verse}” <cite>{m.ref} (KJV)</cite></blockquote>
        <h4>What the message is about</h4><p>{m.about}</p>
        <h4>What's going on in the passage</h4><p>{m.setting}</p>
        {"refNote" in m && m.refNote ? <p className="km2-note">{m.refNote}</p> : null}{"titleNote" in m && m.titleNote ? <p className="km2-note">{m.titleNote}</p> : null}
        <a className="km2-listen" href={m.link} target="_blank" rel="noreferrer"><Headphones aria-hidden /> Listen to the message</a>
      </>}
      {page === 1 && <><small className="km2-by">Point {point + 1} of {m.points.length}</small><h3>{m.points[point].title}</h3><p className="km2-big">{m.points[point].text}</p><p className="km2-ref"><BookOpen aria-hidden /> {m.points[point].ref}</p></>}
      {page === 2 && <><h3>Words worth knowing</h3><dl>{m.words.map((x) => <div key={x.word}><dt>{x.word}</dt><dd>{x.meaning}</dd></div>)}</dl><h4>Easy to mix up</h4><p className="km2-mix">{m.mixup}</p></>}
      {page === 3 && q && <><small className="km2-by">Question {ask + 1} of {m.check.length}</small><h3>{q.ask}</h3><div className="kh-opts">{options.map((o) => <button key={o.label} disabled={!!picked} className={picked && o.ok ? "best" : ""} aria-pressed={picked === o.label} onClick={() => { setPicked(o.label); if (o.ok) setRight((n) => n + 1); onEmote(o.ok ? "cheer" : "think"); }}>{o.label}</button>)}</div>{hit && <p className={hit.ok ? "kh-result good" : "kh-result"} role="status">{hit.ok ? "Yes. " : "Not quite. "}{q.why}</p>}</>}
      {page === 4 && <>
        <h3>{ended ? "Now go and live it" : "Choose one thing to do this week"}</h3>
        <div className="km2-live" role="radiogroup" aria-label="One thing to do this week">{m.live.map((x, i) => <button key={x} role="radio" aria-checked={live === i} onClick={() => { setLive(i); saveStudy(m.id, { live: i }, localStorage); }}><i>{live === i && <Check aria-hidden />}</i>{x}</button>)}</div>
        <h4>Talk about it</h4><ul>{m.talk.map((x) => <li key={x}>{x}</li>)}</ul>
        <h4>Pray</h4><p className="km2-pray">{m.prayer}</p>
        <p className="km2-note">{NOTE}</p>
      </>}
    </div>
    <div className="km2-nav">
      {page > 0 && <button onClick={() => { if (page === 1 && point > 0) setPoint(point - 1); else setPage(page - 1); }}>Back</button>}
      {page === 0 && <button className="is-main" onClick={() => { setPoint(0); setPage(1); }}>Break it down</button>}
      {page === 1 && <button className="is-main" onClick={() => (point + 1 < m.points.length ? setPoint(point + 1) : setPage(2))}>{point + 1 < m.points.length ? "Next point" : "Next"}</button>}
      {page === 2 && <button className="is-main" onClick={() => { setAsk(0); setPicked(null); setRight(0); setPage(3); }}>Check yourself</button>}
      {page === 3 && <button className="is-main" disabled={!picked} onClick={() => { setPicked(null); if (ask + 1 < m.check.length) setAsk(ask + 1); else setPage(4); }}>{ask + 1 < m.check.length ? "Next question" : "Live it"}</button>}
      {page === 4 && !ended && <button className="is-main" disabled={live === null} onClick={finish}>I'll do it</button>}
      {page === 4 && ended && <button className="is-main" onClick={game ?? onBack}>{game ? "Play the message game" : "More messages"}</button>}
    </div>
  </div>;
}
