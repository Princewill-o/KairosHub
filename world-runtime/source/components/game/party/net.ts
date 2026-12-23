/** The line to a party: the live server, or the same rules running right here with computer players. */
import { RULES_VERSION } from "../../../../../server/party/content.mjs";
import { createHub, TICK } from "../../../../../server/party/hub.mjs";
export type Msg = { t: string; [k: string]: any };
export type Line = "opening" | "on" | "lost" | "here";
export interface Want { want: "create" | "join" | "quick"; mode?: string; code?: string; name: string; avatar: unknown }
export interface Link { send: (m: Msg) => void; close: () => void; ping: () => number }
/** The website uses its own server; the installed apps use the website's. */
export function liveAddress(): string { try { const o = (window as any).KAIROS_LIVE || localStorage.getItem("kairos-live-server"); if (o) return o; } catch { /* no storage */ } const l = location, app = l.hostname === "localhost" && (l.protocol === "https:" || l.protocol === "capacitor:"); return app || !l.host ? "wss://kairos-games.vercel.app/api/live" : `${l.protocol === "https:" ? "wss" : "ws"}://${l.host}/api/live`; }

/** One hub in the page, ticking only while a game is on. */
export function openHere(want: Want, on: (m: Msg) => void, status: (s: Line) => void): Link {
  const hub = createHub(), c = hub.connect((s: string) => { const m = JSON.parse(s); queueMicrotask(() => on(m)); }), timer = setInterval(() => hub.tick(), TICK); status("here"); c.message(JSON.stringify({ t: "hi", v: RULES_VERSION, ...want, want: "create" }));
  return { send: (m) => c.message(JSON.stringify(m)), close: () => { clearInterval(timer); c.close(); }, ping: () => 0 };
}
const SWAP = 200_000;
export function openLive(want: Want, on: (m: Msg) => void, status: (s: Line) => void, { Socket = WebSocket, address = liveAddress(), swap = SWAP } = {}): Link {
  let main: WebSocket | null = null, seat: { code: string; token: string } | null = null, done = false, tries = 0, lostAt = 0, ping = 0, quick = false; const waiting: Msg[] = []; const timers = new Set<any>(), later = (f: () => void, ms: number) => { const t = setTimeout(() => { timers.delete(t); f(); }, ms); timers.add(t); };
  const beat = setInterval(() => { if (main?.readyState === 1) main.send(JSON.stringify({ t: "ping", at: Math.round(performance.now()) })); }, 4000);
  const give = (m: Msg) => { if (!done) on(m); };
  /** Opens a new line. While an old one is still up, it keeps playing until the new one is ready, so nobody notices. */
  const dial = () => {
    if (done) return; let s: WebSocket; try { s = new Socket(address); } catch { give({ t: "no", why: "Live play isn't available here." }); return; }
    const slow = setTimeout(() => s.close(), 9000); let in_ = false;
    s.onopen = () => s.send(JSON.stringify(seat ? { t: "hi", v: RULES_VERSION, want: "resume", ...seat } : { t: "hi", v: RULES_VERSION, ...want }));
    s.onmessage = (e) => { let m: Msg; try { m = JSON.parse(String(e.data)); } catch { return; }
      if (m.t === "in") { clearTimeout(slow); in_ = true; tries = 0; lostAt = 0; seat = { code: m.code, token: m.token }; const old = main; main = s; if (old && old !== s) { old.onclose = null; old.onmessage = null; old.close(); } status("on"); waiting.splice(0).forEach((x) => s.send(JSON.stringify(x))); later(dial, swap * (0.85 + Math.random() * 0.3)); give(m); return; }
      // A big server can be several machines. A game made a moment ago may be on another one, so knock again.
      // Live play is several machines. If this one doesn't have the game, ask for the game to be brought over, and knock again.
      if (m.t === "no") { clearTimeout(slow); s.onclose = null; s.close(); if (m.code && want.want === "quick") { want = { ...want, want: "join", code: m.code }; quick = true; } // With a seat already held, keep knocking for as long as the seat is kept: the machine with the game may have died, and another needs a moment to pick it up.
        // The game is there but doesn't know this seat: sit down again as a new player.
        if (m.stranger && seat) { want = { ...want, want: "join", code: seat.code } as Want; seat = null; }
        const held = !!(seat || lostAt) && main?.readyState !== 1; if (held) lostAt ||= Date.now();
        if (m.retry && (held ? Date.now() - lostAt < 43_000 : tries < (m.there ? 40 : 5) || (quick && tries < 16))) { tries++;
          // Still playing on the old line, and the new one never lands beside the game: ask for the game to be let go.
          if (tries > 8 && main?.readyState === 1) main.send(JSON.stringify({ t: "letgo" })); if (quick && tries > 9 && !m.there) { quick = false; want = { ...want, want: "quick", last: true } as Want; }
          later(dial, Math.min(700, 120 + tries * 50) + Math.random() * 120); return; } if (main?.readyState === 1) { tries = 0; later(dial, 5000); return; } done = true; clearInterval(beat); on(m); return; }
      if (m.t === "move") { if (main === s) { s.onclose = null; main = null; s.close(); lostAt ||= Date.now(); tries = 0; dial(); } return; }
      if (m.t === "pong") { ping = Math.round(performance.now() - m.at); return; } if (main === s) give(m); };
    s.onclose = () => { clearTimeout(slow); if (done || (main !== s && main?.readyState === 1)) return; if (in_ || seat) { main = null; status("lost"); lostAt ||= Date.now(); if (Date.now() - lostAt > 43_000) { done = true; clearInterval(beat); on({ t: "no", why: "The connection was lost for too long." }); return; } later(dial, Math.min(4000, 400 * ++tries)); } else if (tries++ < 3) later(dial, 700 * tries); else { done = true; clearInterval(beat); on({ t: "no", why: "Can't reach the game server. Check your internet, or play here with computer players." }); } };
    s.onerror = () => s.close();
  };
  status("opening"); dial();
  return { send: (m) => { if (main?.readyState === 1) main.send(JSON.stringify(m)); else if (m.t !== "m" && waiting.length < 20) waiting.push(m); }, close: () => { done = true; clearInterval(beat); timers.forEach(clearTimeout); try { main?.send(JSON.stringify({ t: "bye" })); main?.close(); } catch { /* closed already */ } }, ping: () => ping };
}
