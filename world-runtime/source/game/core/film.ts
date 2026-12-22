/**
 * Films: short acted scenes. A film is a set, a cast and a list of steps. Each step can
 * carry one spoken line, a camera move and things for people to do, and it lasts as long
 * as its line takes to say. Pure data and helpers here: the player is film-player.tsx,
 * and scripts/build-voices.mjs records every line.
 */
export type V2 = [number, number];
export type V3 = [number, number, number];
/** "you", "npc:<seed>", "animal:<kind>", or a character id from story-cast. */
export interface Role { id: string; who: string; at: V2; face?: V2 | string; pose?: string; h?: number; y?: number; prop?: string; name?: string; voice?: string; /** Family: shares your skin tone. */ kin?: boolean }
/** Rows of people drawn as one: armies, congregations, streets full of people. */
export interface Rank { id: string; who: string[]; n: number; area: [number, number, number, number]; face: V2; pose?: string; rows?: boolean; h?: number }
export interface Act { who: string; play?: string; to?: V2; run?: boolean; then?: string; face?: V2 | string; wait?: number; y?: number; prop?: string | null }
export type Fx = { kind: "stone"; from: V3; to: V3; wait?: number } | { kind: "dust"; at: V3; wait?: number; n?: number } | { kind: "flash" | "shake"; wait?: number } | { kind: "hearts" | "sparks" | "rain" | "light"; at: V3; wait?: number };
export interface Step { say?: [string, string]; cam: [V3, V3]; /** A close shot from in front of whoever stands at the aim point: side, distance, height. */ front?: [number, number, number]; to?: [V3, V3]; acts?: Act[]; fx?: Fx[]; hold?: number; recall?: boolean; /** Shown above the words in place of the film name. */ label?: string }
export type Place = "home" | "bedroom" | "school" | "hospital" | "office" | "park" | "alley" | "cafe" | "church" | "nursery" | "street" | "shop" | "playground" | "hall" | "land" | "walk";
export interface Film { id: string; title: string; ref?: string; place: Place; /** A Bible Walk setting, when place is "walk". */ scene?: string; land?: "hills" | "harvest" | "palace" | "babylon" | "den" | "wilds"; props?: [string, number, number, number?][]; mood?: "day" | "night" | "warm" | "cold" | "gold"; cast: Role[]; ranks?: Rank[]; steps: Step[]; message?: string }

/** Who sounds like what. Voices are from the Kokoro model; `pitch` lightens or deepens them. */
export const VOICES: Record<string, { v: string; speed: number; pitch?: number }> = {
  narrator: { v: "bm_george", speed: 0.98 }, mum: { v: "bf_emma", speed: 1 }, dad: { v: "bm_daniel", speed: 1 }, gran: { v: "bf_alice", speed: 0.9, pitch: 0.93 }, grandad: { v: "bm_lewis", speed: 0.88, pitch: 0.93 },
  boy: { v: "bm_fable", speed: 1.02, pitch: 1.24 }, girl: { v: "bf_lily", speed: 1.02, pitch: 1.13 }, lad: { v: "am_puck", speed: 1.06 }, lass: { v: "bf_isabella", speed: 1.04 }, man: { v: "bm_lewis", speed: 1 }, woman: { v: "bf_alice", speed: 1 },
  pastor: { v: "am_michael", speed: 0.96 }, boss: { v: "am_eric", speed: 1.02 }, shady: { v: "am_echo", speed: 0.97, pitch: 0.95 }, host: { v: "af_heart", speed: 1.04 },
  goliath: { v: "am_onyx", speed: 0.9, pitch: 0.8 }, david: { v: "am_puck", speed: 1, pitch: 1.05 }, king: { v: "bm_george", speed: 0.9, pitch: 0.92 }, soldier: { v: "am_fenrir", speed: 1 }, captain: { v: "am_adam", speed: 0.98 }, elderman: { v: "bm_daniel", speed: 0.86, pitch: 0.92 },
  ruth: { v: "bf_isabella", speed: 0.96 }, naomi: { v: "bf_alice", speed: 0.88, pitch: 0.95 }, esther: { v: "bf_emma", speed: 0.94 }, daniel: { v: "bm_fable", speed: 0.94 }, villain: { v: "am_echo", speed: 0.92, pitch: 0.9 }, angelv: { v: "af_heart", speed: 0.9 },
};
/** A stable name for a recorded line. Two 32-bit hashes, so clashes are out of the question for a few thousand lines. */
export function lineKey(voice: string, text: string) {
  const s = `${voice}|${text}`; let a = 0x811c9dc5, b = 0x9e3779b1;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193) >>> 0; b = Math.imul(b + c, 0x85ebca6b) >>> 0; b = (b ^ (b >>> 13)) >>> 0; }
  return a.toString(36).padStart(7, "0") + b.toString(36).padStart(7, "0");
}
/** How long a line takes to read, in seconds, when there is no recording. */
export const readTime = (text: string) => Math.min(14, 1.3 + text.split(/\s+/).length * 0.36);
/** Which voice speaks a line in this film. */
export function voiceOf(film: Pick<Film, "cast">, who: string) { if (who === "narrator") return "narrator"; const r = film.cast.find((c) => c.id === who); return r?.voice && VOICES[r.voice] ? r.voice : VOICES[who] ? who : "man"; }
export const filmLines = (film: Film) => film.steps.filter((s) => s.say).map((s) => ({ voice: voiceOf(film, s.say![0]), text: s.say![1] }));
