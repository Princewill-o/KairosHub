"use client";
/** Plays a film full screen: letterbox, captions, recorded voices, and the message it links to. */
import { useCallback, useEffect, useRef, useState } from "react";
import type { Avatar } from "@/game/core/cosmetics";
import { personOf } from "../../../../walk-cast";
import { filmLines, readTime, voiceOf, type Film } from "@/game/core/film";
import { messageById } from "../../../../../public/kharis-messages.mjs";
import { createStage, type Stage } from "./film-stage";
import { FILM } from "./story-state";
import { setVoiceOn, speakLine, voiceOn, warmVoices, type Spoken } from "./voice";

const nameOf = (film: Film, who: string) => { if (who === "narrator" || who === "verse") return ""; const r = film.cast.find((c) => c.id === who); return r?.name ?? personOf(r?.who ?? "")?.name ?? ""; };
export function FilmPlayer({ film, avatar, eyebrow, onDone }: { film: Film; avatar: Avatar; eyebrow?: string; onDone: () => void }) {
  const host = useRef<HTMLDivElement>(null), stage = useRef<Stage | null>(null), done = useRef(onDone), spoken = useRef<Spoken | null>(null), next = useRef<HTMLButtonElement>(null); done.current = onDone;
  const [ready, setReady] = useState(false), [i, setI] = useState(0), [sound, setSound] = useState(voiceOn), [paused, setPaused] = useState(false); const hold = useRef(false), hear = useRef(sound); hold.current = paused; hear.current = sound;
  const looks = useRef(avatar), end = useRef(false), finish = useCallback(() => { if (end.current) return; end.current = true; spoken.current?.stop(); done.current(); }, []);
  useEffect(() => {
    const el = host.current; if (!el) return; const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches; let raf = 0, last = performance.now(), s: Stage;
    try { s = createStage(film, looks.current, reduced); } catch { finish(); return; } // No 3D on this device: go straight to the decision.
    stage.current = s; FILM.playing = true; el.appendChild(s.canvas); const fit = () => { s.size(el.clientWidth, el.clientHeight); s.frame(0); }; fit(); const seen = new ResizeObserver(fit); seen.observe(el); warmVoices(filmLines(film)); let gone = false;
    const frozen = location.search.includes("filmfreeze"); void s.ready.catch(() => {}).then(() => { if (gone) return; last = performance.now(); setReady(true); if (frozen) { (globalThis as unknown as { __film?: unknown }).__film = { steps: film.steps.length, go: (n: number, sec = 5) => s.begin(n, sec, true), frame: (dt: number) => s.frame(dt), set: (n: number) => setI(n), film }; return; } const tick = (now: number) => { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (!hold.current) s.frame(dt); raf = requestAnimationFrame(tick); }; raf = requestAnimationFrame(tick); });
    return () => { gone = true; FILM.playing = false; cancelAnimationFrame(raf); seen.disconnect(); s.dispose(); stage.current = null; };
  }, [film, finish]); // The same person all the way through: a new look mid-scene must not start it again.
  const step = film.steps[Math.min(i, film.steps.length - 1)], go = useCallback(() => { spoken.current?.stop(); setPaused(false); setI((n) => { if (n + 1 >= film.steps.length) { queueMicrotask(finish); return n; } return n + 1; }); }, [film, finish]);
  // Each step lasts as long as its line takes to say, or to read when the sound is off.
  useEffect(() => {
    if (!ready || location.search.includes("filmfreeze")) return; let live = true, timer = 0; const say = step.say, est = say ? readTime(say[1]) : 0, least = (step.hold ?? (say ? 1.2 : 2.6)) * 1000, t0 = performance.now(); stage.current?.begin(i, Math.max(least / 1000, est), true);
    const after = (ms: number) => { timer = window.setTimeout(() => { if (!live) return; if (hold.current) after(300); else go(); }, ms); };
    if (say && sound) { const sp = speakLine(say[0] === "verse" ? "narrator" : voiceOf(film, say[0]), say[1]); spoken.current = sp; void sp.done.then((heard) => { if (!live) return; stage.current?.hush(); const been = performance.now() - t0; after(Math.max(heard && hear.current ? 450 : est * 1000 - been, least - been)); }); }
    else { if (say) after(Math.max(est * 1000, least)); else after(least); }
    return () => { live = false; clearTimeout(timer); spoken.current?.stop(); spoken.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, ready, film]);
  useEffect(() => { spoken.current?.pause(paused); }, [paused]);
  useEffect(() => { next.current?.focus({ preventScroll: true }); const key = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); finish(); } else if (e.key === "ArrowRight") { e.preventDefault(); go(); } }; addEventListener("keydown", key, true); return () => removeEventListener("keydown", key, true); }, [go, finish]);
  const who = step.say ? nameOf(film, step.say[0]) : "", m = step.recall && film.message ? messageById(film.message) : null;
  return (
    <div className={`kl-cut kf${ready ? " on" : ""}`} role="dialog" aria-modal="true" aria-label={`Scene: ${film.title}`}>
      <div ref={host} className="kl-cut-scene" aria-hidden onClick={go} />
      <div className="kl-bar kl-bar-top" aria-hidden />
      {!ready && <p className="kf-wait" role="status">Setting the scene…</p>}
      {m && <aside className="kf-message" aria-label="The message this links to"><p className="ks-eyebrow">{m.service === "kp2" ? "Kharis Phase Two" : "Kharis Church"} message</p><h3>{m.title}</h3><p className="kf-ref">{m.ref}</p><blockquote>{m.verse}</blockquote></aside>}
      <div className="kl-bar kl-bar-bottom"><div className="kf-line" aria-live="polite"><p className="ks-eyebrow">{who || step.label || eyebrow || film.ref || film.title}</p><p className={`kl-cut-caption${who ? " kf-says" : ""}`} key={i}>{ready ? step.say?.[1] ?? "" : film.title}</p></div>
        <div className="kf-keys"><button type="button" aria-pressed={sound} onClick={() => { const on = !sound; setSound(on); setVoiceOn(on); hear.current = on; if (!on) spoken.current?.stop(); }}>{sound ? "Voices on" : "Voices off"}</button><button type="button" onClick={() => setPaused((p) => !p)}>{paused ? "Play" : "Pause"}</button><button type="button" onClick={finish}>Skip</button><button type="button" ref={next} className="kf-next" onClick={go}>{i + 1 >= film.steps.length ? "Done" : "Next"}</button></div>
        <i className="kf-dots" aria-hidden>{film.steps.map((_, k) => <b key={k} className={k <= i ? "on" : ""} />)}</i></div>
    </div>
  );
}
