"use client";
/** Speaks a film line: the recorded voice when there is one, the device's own voice when there isn't. */
import { lineKey, VOICES } from "@/game/core/film";
import { assetUrl } from "../../../../../scripts/asset-url.mjs";

const KEY = "kairos-film-voice";
export const voiceOn = () => { try { return localStorage.getItem(KEY) !== "off"; } catch { return true; } };
export const setVoiceOn = (on: boolean) => { try { localStorage.setItem(KEY, on ? "on" : "off"); } catch { /* Lasts for this visit only. */ } };
let index: Promise<Record<string, number>> | null = null;
const lines = () => (index ??= fetch(assetUrl("voice/index.json")).then((r) => (r.ok ? r.json() : {})).catch(() => { index = null; return {}; }));
export const warmVoices = (list: { voice: string; text: string }[]) => void lines().then((ix) => list.slice(0, 3).forEach((l) => { const k = lineKey(l.voice, l.text); if (ix[k]) void fetch(assetUrl(`voice/${k}.mp3`)).catch(() => {}); }));

interface NativeVoice { speak: (o: { text: string; lang: string; rate: number; pitch: number; volume: number }) => Promise<void>; stop: () => Promise<void> }
const nativeVoice = (): NativeVoice | null => { try { const c = (window.top ?? window) as unknown as { Capacitor?: { isNativePlatform?: () => boolean; Plugins?: { TextToSpeech?: NativeVoice } } }; return c.Capacitor?.isNativePlatform?.() ? c.Capacitor.Plugins?.TextToSpeech ?? null : null; } catch { return null; } };
export interface Spoken { /** Resolves when the line is over; false if nothing could be heard. */ done: Promise<boolean>; stop: () => void; pause: (on: boolean) => void }
export function speakLine(voice: string, text: string): Spoken {
  let stop = () => {}, pause: (on: boolean) => void = () => {}, over = false;
  const done = (async () => {
    const ix = await lines(), k = lineKey(voice, text); if (over) return true;
    if (ix[k]) { const heard = await new Promise<boolean>((ok) => { const a = new Audio(assetUrl(`voice/${k}.mp3`)); a.volume = 0.95; const end = (v: boolean) => ok(v); a.onended = () => end(true); a.onerror = () => end(false); stop = () => { a.pause(); a.src = ""; end(true); }; pause = (on) => { if (on) a.pause(); else void a.play().catch(() => {}); }; a.play().catch(() => end(false)); }); return heard; }
    // The Android app's web view has no voice of its own, so it asks the phone for one.
    const tts = nativeVoice(); if (tts) { const p = VOICES[voice] ?? VOICES.narrator; let cut = false; stop = () => { cut = true; void tts.stop().catch(() => {}); }; pause = (on) => { if (on) stop(); }; try { await tts.speak({ text, lang: "en-GB", rate: p.speed, pitch: Math.max(0.6, Math.min(1.6, p.pitch ?? 1)), volume: 1 }); return true; } catch { return cut; } }
    const synth = globalThis.speechSynthesis; if (!synth || !globalThis.SpeechSynthesisUtterance) return false;
    return new Promise<boolean>((ok) => { const u = new SpeechSynthesisUtterance(text), p = VOICES[voice] ?? VOICES.narrator; u.lang = "en-GB"; u.rate = p.speed; u.pitch = Math.max(0.4, Math.min(1.7, p.pitch ?? 1)); const pick = synth.getVoices().filter((v) => /^en/i.test(v.lang)); u.voice = pick.find((v) => /GB/i.test(v.lang)) ?? pick[0] ?? null; if (!pick.length) { ok(false); return; } u.onend = () => ok(true); u.onerror = () => ok(false); stop = () => { synth.cancel(); ok(true); }; pause = (on) => (on ? synth.pause() : synth.resume()); synth.cancel(); synth.speak(u); });
  })();
  return { done, stop: () => { over = true; stop(); }, pause: (on) => pause(on) };
}
