/** The party's own music and noises, made on the spot from notes. Original tunes; nothing is downloaded. */
import { soundOn } from "../sound";
let ctx: AudioContext | null = null, bus: GainNode | null = null, timer: ReturnType<typeof setInterval> | null = null, noise: AudioBuffer | null = null;
const ready = () => { if (typeof window === "undefined" || !soundOn()) return null; try { ctx ??= new AudioContext(); if (ctx.state === "suspended") void ctx.resume(); if (!bus) { bus = ctx.createGain(); const c = ctx.createDynamicsCompressor(); bus.connect(c).connect(ctx.destination); } if (!noise) { noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return ctx; } catch { return null; } };
function note(f: number, at: number, len: number, type: OscillatorType, vol: number, slide = 0) { if (!ctx || !bus) return; const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), at + len); g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(vol, at + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, at + len); o.connect(g).connect(bus); o.start(at); o.stop(at + len + 0.02); }
function hiss(at: number, len: number, vol: number, freq: number, type: BiquadFilterType = "highpass", to = 0) { if (!ctx || !bus || !noise) return; const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; f.type = type; f.frequency.setValueAtTime(freq, at); if (to) f.frequency.exponentialRampToValueAtTime(to, at + len); g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.0001, at + len); s.connect(f).connect(g).connect(bus); s.start(at, Math.random() * 0.4); s.stop(at + len + 0.02); }
const hz = (n: number) => 440 * 2 ** ((n - 69) / 12), MINOR = [0, 2, 3, 5, 7, 8, 10], MAJOR = [0, 2, 4, 5, 7, 9, 11];
/** root, scale, beats a minute, chord walk (scale steps), tune (scale steps, null rests) */
interface Tune { root: number; scale: number[]; bpm: number; walk: number[]; tune: (number | null)[] }
const TUNES: Record<string, Tune> = {
  bright: { root: 60, scale: MAJOR, bpm: 124, walk: [0, 4, 5, 3], tune: [0, null, 2, 4, null, 4, 2, null, 5, null, 4, 2, null, 1, 2, null] },
  tense: { root: 57, scale: MINOR, bpm: 138, walk: [0, 5, 3, 4], tune: [0, 0, null, 2, null, 3, 2, null, 4, null, 3, 2, 0, null, 6, null] },
  epic: { root: 50, scale: MINOR, bpm: 112, walk: [0, 0, 5, 6], tune: [7, null, null, 6, null, 4, null, null, 5, null, 4, null, 2, null, 4, null] },
  race: { root: 62, scale: MAJOR, bpm: 150, walk: [0, 3, 5, 4], tune: [4, null, 4, 5, 4, null, 2, 0, null, 2, 4, null, 5, 4, 2, null] },
  calm: { root: 65, scale: MAJOR, bpm: 96, walk: [0, 5, 3, 4], tune: [4, null, null, 2, null, null, 0, null, 2, null, 4, null, null, null, null, null] },
};
const FOR: Record<string, string> = { build: "calm", flood: "tense", jericho: "tense", sheep: "bright", armour: "epic", redsea: "tense", manna: "bright", narrow: "bright", furnace: "tense", giant: "epic", race: "race" };
let playing = "", step = 0, next = 0, hurry = false;
export function playTune(mode: string | null) {
  stopTune(); if (!mode || !ready()) return; playing = FOR[mode] ?? "bright"; step = 0; next = ctx!.currentTime + 0.08; hurry = false;
  timer = setInterval(() => { if (!ctx || !bus) return; if (!soundOn()) { stopTune(); return; } if (document.hidden) { next = ctx.currentTime + 0.1; return; } const T = TUNES[playing], len = 60 / (T.bpm * (hurry ? 1.18 : 1)) / 4; if (next < ctx.currentTime - 0.3) next = ctx.currentTime + 0.05; const deg = (d: number, o = 0) => hz(T.root + 12 * (o + Math.floor(d / 7)) + T.scale[((d % 7) + 7) % 7]);
    while (next < ctx.currentTime + 0.22) { const s = step % 16, bar = Math.floor(step / 16), ch = T.walk[bar % 4], calm = playing === "calm", full = bar % 8 > 1;
      if (!calm) { if (s % 8 === 0 || (s === 10 && full)) note(120, next, 0.16, "sine", 0.16, 42); if (s % 8 === 4) hiss(next, 0.11, 0.05, 1800, "bandpass"); if (s % 2 === 0) hiss(next, 0.035, s % 4 ? 0.022 : 0.012, 7000); }
      if (s % 4 === 0 || (s % 4 === 3 && full && !calm)) note(deg(ch, -2), next, len * 2.4, "triangle", 0.085); if (s % 2 === 1 || calm) note(deg(ch + [0, 2, 4, 2][(s >> 1) % 4], 0), next, len * (calm ? 3.5 : 1.3), "triangle", 0.02);
      const t = T.tune[(s + (bar % 2 ? 4 : 0)) % 16]; if (t !== null && (calm || full)) note(deg(t + (bar % 4 === 3 ? ch % 3 : 0), 1), next, len * 1.9, playing === "epic" ? "sawtooth" : "square", playing === "epic" ? 0.013 : 0.014); step++; next += len; } }, 60);
}
export const hurryUp = () => { hurry = true; };
export function stopTune() { if (timer) clearInterval(timer); timer = null; playing = ""; }
export type Noise = "count" | "go" | "dash" | "hit" | "ow" | "splash" | "boom" | "sling" | "clang" | "zip" | "slide" | "win" | "lose" | "pop" | "star";
export function noiseOf(n: Noise) {
  if (!ready() || !ctx) return; const t = ctx.currentTime + 0.005;
  if (n === "count") note(520, t, 0.16, "square", 0.05); else if (n === "go") { note(1040, t, 0.4, "square", 0.05); note(780, t, 0.4, "square", 0.04); }
  else if (n === "dash") hiss(t, 0.2, 0.11, 700, "bandpass", 2600); else if (n === "hit") { note(190, t, 0.12, "square", 0.07, 80); hiss(t, 0.07, 0.1, 1200); } else if (n === "ow") { note(330, t, 0.3, "sawtooth", 0.06, 110); hiss(t, 0.1, 0.09, 900); }
  else if (n === "splash") hiss(t, 0.5, 0.16, 1600, "lowpass", 300); else if (n === "boom") { note(95, t, 0.5, "sine", 0.3, 28); hiss(t, 0.35, 0.16, 500, "lowpass", 90); } else if (n === "sling") hiss(t, 0.16, 0.1, 2400, "bandpass", 700);
  else if (n === "clang") { note(1250, t, 0.3, "triangle", 0.06); note(1890, t, 0.22, "triangle", 0.04); } else if (n === "zip") { note(300, t, 0.35, "sawtooth", 0.04, 1300); hiss(t, 0.4, 0.09, 900, "bandpass", 3800); } else if (n === "slide") hiss(t, 0.12, 0.03, 1500, "bandpass");
  else if (n === "win") [0, 4, 7, 12, 7, 12, 16].forEach((d, i) => note(hz(60 + d), t + i * 0.11, 0.32, "square", 0.05)); else if (n === "lose") [7, 5, 3, 0].forEach((d, i) => note(hz(57 + d), t + i * 0.17, 0.34, "triangle", 0.07)); else if (n === "pop") note(620, t, 0.09, "sine", 0.08, 1100); else [0, 7, 12].forEach((d, i) => note(hz(76 + d), t + i * 0.05, 0.16, "sine", 0.05));
}
