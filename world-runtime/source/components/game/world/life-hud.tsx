"use client";
import { Slot } from "./hud-slots";

import { useEffect, useState } from "react";

import Link from "next/link";

import { Check, ChevronDown, ChevronUp, Cloud, CloudDrizzle, CloudRain, MapPin, Sun } from "lucide-react";

import { useNeeds } from "./use-needs";

import { SkinBust } from "../skin-bust";
import type { Avatar } from "@/game/core/cosmetics";
import { gameDateAt } from "@/game/core/game-clock";
import { ACTIVITIES, NEEDS, moodWord, nextHint, weatherAt, weatherForecast } from "@/game/core/needs";
import { levelProgress, levelTitle } from "@/game/core/progression";
import { cn } from "@/lib/utils";

export interface Quest {
  id: string;
  title: string;
  /** "Homework", "Job", "Daily". */
  tag: string;
  due?: string;
  href?: string;
  done?: boolean;
  localProgress?: { key: string; outcome?: string; followedUp?: boolean };
}

const card = "pointer-events-auto rounded-2xl border border-[#d4c7ad] bg-[#faf6ed]/[0.98] text-[#203b38] shadow-[0_8px_24px_rgba(12,30,28,0.16),inset_0_1px_0_rgba(255,255,255,0.9)]";

/** Which of today's tasks are finished, including the ones tracked only on this device. */
export function useQuestDone(quests: Quest[]) {
  const [localDone, setLocalDone] = useState<Record<string, boolean>>({});
  useEffect(() => {
    const refresh = () => {
      const next: Record<string, boolean> = {};
      for (const quest of quests) {
        if (!quest.localProgress) continue;
        try {
          const records = JSON.parse(localStorage.getItem(quest.localProgress.key) ?? "[]") as { outcome?: string; followedUp?: boolean }[];
          next[quest.id] = records.some((record) =>
            (quest.localProgress?.outcome === undefined || record.outcome === quest.localProgress.outcome) &&
            (quest.localProgress?.followedUp === undefined || record.followedUp === quest.localProgress.followedUp),
          );
        } catch { next[quest.id] = false; }
      }
      setLocalDone(next);
    };
    refresh();
    window.addEventListener("kairos-outreach-updated", refresh);
    return () => window.removeEventListener("kairos-outreach-updated", refresh);
  }, [quests]);
  return localDone;
}

/** The Sims-style overlay: today's tasks, the clock and weather, money, and your needs. */
export function LifeHud({ avatar, name, quests, onLocate }: { avatar: Avatar; name: string; quests: Quest[]; onLocate?: (q: Quest) => boolean }) {
  const { needs, last } = useNeeds();
  const [now, setNow] = useState<Date | null>(null);
  const [open, setOpen] = useState(false);
  const localDone = useQuestDone(quests);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  if (!now || !needs) return null;
  const w = weatherAt(now);
  const WIcon = w.kind === "Light rain" ? CloudRain : w.kind === "Drizzle" ? CloudDrizzle : w.kind === "Cloudy" ? Cloud : Sun;
  const hint = nextHint(needs);
  const todo = quests.filter((q) => !q.done && !localDone[q.id]).length;

  return (
    <Slot name="info">
      {/* Today's tasks */}
      <div data-hud="tasks" data-tone="paper" className={cn(card, "absolute top-[68px] left-3 z-[50] w-[min(200px,calc(100%-120px))] px-2.5 py-1 sm:w-[248px] xl:w-[264px]")}>
        <button type="button" onClick={() => setOpen((o) => !o)} className="flex min-h-11 w-full items-center gap-2 text-left text-xs font-black sm:text-sm" aria-expanded={open} aria-controls="city-quests">
          Today's tasks
          <span className="rounded-full bg-[#dde8fd] px-2 py-0.5 text-[10px] text-[#1f4fbf]">{todo} to do</span>
          <span className="ml-auto">{open ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}</span>
        </button>
        {open && (
          <ul id="city-quests" className="mt-1 max-h-[min(36dvh,260px)] space-y-2 overflow-y-auto overscroll-contain pb-2 [scrollbar-color:#b9b59e_transparent] [scrollbar-width:thin]">
            {quests.length === 0 && <li className="text-xs text-[#5a6272]">Nothing set. Join your class in Homework to see what your teacher sets.</li>}
            {quests.slice(0, 6).map((q) => {
              const done = Boolean(q.done || localDone[q.id]);
              const body = (
                <>
                  <span className={cn("mt-0.5 grid size-4 shrink-0 place-items-center rounded-[5px] border-2 border-[#6d45a2]", done && "bg-[#6d45a2] text-white")}>
                    {done && <Check className="size-3" strokeWidth={4} />}
                  </span>
                  <span className={cn("min-w-0 flex-1 leading-4", done && "text-[#5a6272] line-through")}>{q.title}</span>
                  <span className="shrink-0 rounded-full bg-[#f0e8f7] px-1.5 py-0.5 text-[9px] font-black text-[#6d45a2] uppercase">{q.due ?? q.tag}</span>
                </>
              );
              return (
                <li key={q.id} className="text-xs font-bold">
                  {q.href ? (
                    <Link href={q.href} className="flex min-h-11 items-center gap-2 hover:underline">
                      {body}
                    </Link>
                  ) : (
                    <span className="flex items-start gap-2">{body}</span>
                  )}
                  {onLocate && !done && (
                    <button type="button" onClick={() => onLocate(q)} className="ml-5 flex min-h-11 items-center gap-1 text-xs font-black text-[#2b5fd9]">
                      <MapPin className="size-3" aria-hidden /> Show me where
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Weather and local time */}
      <div data-hud="clock" className="pointer-events-none absolute top-[68px] right-[140px] z-[50] hidden gap-1.5 xl:flex [@media(max-height:719px)]:!hidden">
        <details data-tone="paper" className={cn(card, "relative px-2.5 py-1.5")}>
          <summary className="flex cursor-pointer list-none items-center gap-1.5" aria-label="Open game weather forecast">
          <WIcon className="size-5 text-[#e98a1f]" aria-hidden />
          <div>
            <p className="text-sm leading-4 font-black">{w.temp}°C</p>
            <p className="text-[10px] font-bold text-[#5a6272]">{w.kind}</p>
          </div></summary>
          <div className="absolute top-full right-0 mt-2 w-56 rounded-2xl border border-[#d4c7ad] bg-[#faf6ed] p-3 shadow-xl">
            <p className="mb-2 text-xs font-black">Game forecast</p>
            {weatherForecast(now).map(item => <p key={item.at} className="flex justify-between py-1 text-[11px]"><span>{item.label}</span><span>{item.kind} · {item.temp}°C</span></p>)}
            <p className="mt-2 text-[10px] text-[#5a6272]">Shared simulated weather · changes every 3 minutes</p>
          </div>
        </details>
        <div data-tone="paper" className={cn(card, "px-3 py-1.5")}>
          <p className="text-sm leading-4 font-black">{gameDateAt(now.getTime()).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" })}</p>
          <p className="text-[10px] font-bold text-[#5a6272]">{gameDateAt(now.getTime()).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" })}</p>
        </div>
      </div>

      {/* You and your needs */}
      <div data-hud="life" data-tone="paper" className={cn(card, "absolute bottom-16 left-3 z-[50] hidden max-w-[240px] items-center gap-2 py-1.5 pr-2.5 pl-1.5 lg:flex xl:max-w-[280px]")}>
        <div className="grid size-14 shrink-0 place-items-end overflow-hidden rounded-[10px] border-[3px] border-[#203b38] bg-[linear-gradient(#8fb4ff,#c9dcff)] shadow-[inset_0_-6px_0_rgba(0,0,0,0.12)]">
          <SkinBust avatar={avatar} size={52} />
        </div>
        <div>
          <p className="text-sm font-black">
            {name} <span className="text-xs font-bold text-[#5a6272]">· {moodWord(needs)}</span>
          </p>
          <div className="mt-1 grid grid-cols-[auto_76px] xl:grid-cols-[auto_92px] items-center gap-x-2 gap-y-1">
            {NEEDS.map((d) => (
              <div key={d.id} className="contents">
                <span className="text-[10px] font-black">{d.label}</span>
                <span className="flex h-2.5 gap-[2px]" role="meter" aria-label={d.label} aria-valuenow={Math.round(needs[d.id])} aria-valuemin={0} aria-valuemax={100}>
                  {Array.from({ length: 10 }, (_, i) => {
                    const fill = Math.max(0, Math.min(1, needs[d.id] / 10 - i));
                    return <span key={i} className="relative flex-1 border border-[#203b38]/70 bg-[#e6dccb]"><span className="absolute inset-y-0 left-0 shadow-[inset_0_-2px_0_rgba(0,0,0,0.25)]" style={{ width: `${fill * 100}%`, background: d.colour }} /></span>;
                  })}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {(last || hint) && (
        <p
          data-hud="tip" data-tone="ink"
          className="pointer-events-none absolute inset-x-0 top-[130px] z-[50] mx-auto hidden w-fit max-w-[32%] text-center rounded-full bg-[#13203a] px-4 py-1.5 text-xs font-bold text-white xl:block [@media(max-height:719px)]:!hidden"
          role="status"
        >
          {last ? ACTIVITIES[last].label : hint}
        </p>
      )}
    </Slot>
  );
}

/** Your level and XP, top centre, filling as you live your life in the world. */
export function LevelBadge({ xp }: { xp: number }) {
  const lp = levelProgress(xp);
  return (
    <Slot name="info"><div data-hud="xp" data-tone="paper" className="pointer-events-none absolute top-3 left-1/2 z-[60] hidden -translate-x-1/2 items-center gap-2 rounded-full border border-[#d4c7ad] bg-[#faf6ed]/[0.98] py-1.5 pr-3 pl-1.5 text-[#203b38] shadow-[0_8px_24px_rgba(12,30,28,0.16)] lg:flex">
      <span className="grid size-7 place-items-center rounded-full bg-[#254e46] text-sm font-black text-[#f7e3b6] ring-1 ring-[#c8b182]">{lp.level}</span>
      <span className="text-xs leading-tight font-black">
        {levelTitle(lp.level)}
        <span className="mt-0.5 block h-1.5 w-20 xl:w-28 overflow-hidden rounded-full bg-[#13203a]/10">
          <span className="block h-full bg-[#477a65] transition-[width] duration-700" style={{ width: `${Math.round(lp.fraction * 100)}%` }} />
        </span>
      </span>
      <span className="text-[10px] font-bold text-[#13203a]/60 tabular-nums">
        {lp.into}/{lp.needed} XP
      </span>
    </div></Slot>
  );
}
