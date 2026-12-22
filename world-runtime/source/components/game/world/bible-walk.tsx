"use client";
/** The Bible Walk panel: every book, every chapter, one acted scene after another, with the chapter itself to read. */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BookOpen, Check, ChevronLeft, Play, X } from "lucide-react";
import type { Avatar } from "@/game/core/cosmetics";
import type { Film } from "@/game/core/film";
import { markWalked, nextChapter, readWalk, walked, walkFilm, WALK_KEY, type WalkData, type WalkProgress } from "@/game/core/bible-walk";
import { did } from "@/game/core/missions";
import { bookList } from "../../../../../public/scripture-local.mjs";
import { FilmPlayer } from "./film-player";
import { CrashGuard } from "./crash-guard";

interface Book { id: string; name: string; chapters: number }
const TOTAL = 1189, OLD = 39;
const texts = new Map<string, Promise<string[][]>>();
const text = (id: string) => { if (!texts.has(id)) { const p = fetch(`/scripture/kjv/${id}.json`).then((r) => { if (!r.ok) throw Error("missing"); return r.json() as Promise<string[][]>; }); p.catch(() => texts.delete(id)); texts.set(id, p); } return texts.get(id)!; };
const read = () => { try { return readWalk(localStorage.getItem(WALK_KEY)); } catch { return readWalk(null); } };
const parse = (ref: string | null | undefined) => { const m = /^([1-3]?[A-Z]{2,3}) (\d+)/.exec(ref ?? ""); return m ? { book: m[1], chapter: Number(m[2]) } : null; };

export function BibleWalkPanel({ start, avatar, onClose, onWalked }: { start?: string | null; avatar: Avatar; onClose: () => void; onWalked: (first: boolean, ref: string) => void }) {
  const [books, setBooks] = useState<Book[]>([]), [data, setData] = useState<WalkData | null>(null), [bad, setBad] = useState(false), [prog, setProg] = useState<WalkProgress>(read), asked = useMemo(() => parse(start), [start]);
  const [book, setBook] = useState<string | null>(asked?.book ?? null), [at, setAt] = useState<{ book: string; chapter: number } | null>(asked), [film, setFilm] = useState<Film | null>(null), [page, setPage] = useState<string[] | null>(null), box = useRef<HTMLElement>(null);
  const load = useCallback(() => { setBad(false); void Promise.all([bookList() as Promise<Book[]>, fetch("/bible-walk.json").then((r) => { if (!r.ok) throw Error("missing"); return r.json(); })]).then(([b, d]) => { setBooks(b); setData(d as WalkData); }).catch(() => setBad(true)); }, []);
  useEffect(load, [load]);
  const b = books.find((x) => x.id === book), row = at && data?.[at.book]?.[at.chapter - 1], name = (at && books.find((x) => x.id === at.book)?.name) ?? "", done = walked(prog);
  const play = useCallback(async (to: { book: string; chapter: number }) => { const bk = books.find((x) => x.id === to.book), r = data?.[to.book]?.[to.chapter - 1]; if (!bk || !r) return; setAt(to); setBook(to.book); setPage(null); try { setFilm(walkFilm(bk, to.chapter, r, (await text(to.book))[to.chapter - 1])); } catch { setBad(true); } }, [books, data]);
  const over = () => { setFilm(null); if (!at) return; const now = read(), first = !now.seen[at.book]?.includes(at.chapter), next = markWalked(now, at.book, at.chapter); setProg(next); try { localStorage.setItem(WALK_KEY, JSON.stringify(next)); } catch { /* This visit still counts it. */ } onWalked(first, `${name} ${at.chapter}`); };
  const open = async () => { if (!at) return; try { setPage((await text(at.book))[at.chapter - 1]); did("read", `${name} ${at.chapter}`); } catch { setBad(true); } };
  useEffect(() => { if (film) return; const k = (e: KeyboardEvent) => { if (e.key !== "Escape") return; e.preventDefault(); e.stopPropagation(); if (page) setPage(null); else onClose(); }; addEventListener("keydown", k, true); return () => removeEventListener("keydown", k, true); }, [film, page, onClose]);
  useEffect(() => { if (!film) box.current?.querySelector<HTMLElement>(".bw-focus, .ms-body button")?.focus({ preventScroll: true }); }, [film, at, page, data]);
  if (film) return <CrashGuard name="walk" quiet onReset={over}><FilmPlayer key={film.id} film={film} avatar={avatar} onDone={over} /></CrashGuard>;
  const go = prog.last ? nextChapter(books.length ? books : [{ id: "GEN", chapters: 50 }], prog.last.book, prog.last.chapter) ?? { book: "GEN", chapter: 1 } : { book: "GEN", chapter: 1 }, after = at && books.length ? nextChapter(books, at.book, at.chapter) : null, seen = !!at && !!prog.seen[at.book]?.includes(at.chapter);
  const back = () => { if (page) setPage(null); else if (at) setAt(null); else setBook(null); };
  const shelf = (list: Book[]) => <ul className="bw-books">{list.map((x) => { const n = prog.seen[x.id]?.length ?? 0; return <li key={x.id}><button type="button" className={n >= x.chapters ? "is-done" : ""} onClick={() => { setBook(x.id); setAt(null); }}><b>{x.name}</b><small>{n} of {x.chapters}</small><i aria-hidden><u style={{ transform: `scaleX(${n / x.chapters})` }} /></i></button></li>; })}</ul>;
  return <div className="ms-shade" onClick={onClose}><section ref={box} className="ms bw" role="dialog" aria-modal="true" aria-label="Bible Walk" onClick={(e) => e.stopPropagation()}>
    <header>{book || page ? <button type="button" className="ms-round" aria-label="Back" onClick={back}><ChevronLeft aria-hidden /></button> : null}<h2>{at && name ? `${name} ${at.chapter}` : b ? b.name : "Bible Walk"}</h2><span>{done.toLocaleString("en-GB")} of {TOTAL.toLocaleString("en-GB")} chapters</span><button type="button" className="ms-round" aria-label="Close" onClick={onClose}><X aria-hidden /></button></header>
    <div className="ms-body" data-scroll>
      {bad ? <p className="bw-note" role="alert">That didn&apos;t load. <button type="button" className="ms-quiet" onClick={load}>Try again</button></p> : !data ? <p className="bw-note" role="status">Opening the Bible…</p>
        : page && at ? <article className="bw-page">{page.map((v, i) => <p key={i} className={row?.[1].includes(i + 1) ? "is-key" : ""}><sup>{i + 1}</sup>{v}</p>)}<small>King James Version</small></article>
        : at && row ? <div className="bw-one"><p className="ms-call">{row[0]}</p><p className="ms-from">Key verses {row[1].join(", ")}{seen ? " · walked" : ""}</p><div className="ms-keys"><button type="button" className={`ms-go${seen ? "" : " bw-focus"}`} onClick={() => void play(at)}><Play aria-hidden /> {seen ? "Watch again" : "Walk this chapter"}</button><button type="button" className="ms-quiet" onClick={() => void open()}><BookOpen aria-hidden /> Read the whole chapter</button>{after && <button type="button" className={seen ? "ms-go bw-focus" : "ms-quiet"} onClick={() => void play(after)}>Next: {books.find((x) => x.id === after.book)?.name} {after.chapter}</button>}</div></div>
        : b ? <ol className="bw-chapters">{data[b.id].map((r, i) => <li key={i}><button type="button" className={prog.seen[b.id]?.includes(i + 1) ? "is-done" : ""} onClick={() => setAt({ book: b.id, chapter: i + 1 })}><b>{i + 1}</b><span>{r[0]}</span>{prog.seen[b.id]?.includes(i + 1) && <Check aria-label="Walked" />}</button></li>)}</ol>
        : <><button type="button" className="ms-go bw-start bw-focus" onClick={() => void play(go)}><Play aria-hidden /> {prog.last ? `Carry on: ${books.find((x) => x.id === go.book)?.name} ${go.chapter}` : "Start at Genesis 1"}</button><h3>Old Testament</h3>{shelf(books.slice(0, OLD))}<h3>New Testament</h3>{shelf(books.slice(OLD))}</>}
    </div></section></div>;
}
