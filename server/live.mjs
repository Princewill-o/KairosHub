/** The live server: party games and the shared world on one address. Works on Vercel, and anywhere Node runs. */
import http from 'node:http';
import { WebSocketServer } from 'ws';
import { createHub, TICK } from './party/hub.mjs';
import { createRoom, roomKey, TICK_MS } from './world-protocol.mjs';
const OPEN_ORIGINS = [/^https:\/\/([a-z0-9-]+\.)*vercel\.app$/, /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/, /^(capacitor|ionic):\/\/localhost$/];
export function createLive({ store = null, ready = undefined, origins = (process.env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean) } = {}) {
  const rooms = new Map(), sockets = new Set(), born = Date.now(), name = Math.random().toString(36).slice(2, 8), hub = createHub({ store, name, ready }); let timer = null, beat = 0;
  const ok = (o) => !o || OPEN_ORIGINS.some((r) => r.test(o)) || origins.includes(o);
  // The clock only runs while somebody is connected, so an empty server costs nothing.
  const wake = () => { timer ??= setInterval(() => { hub.tick(); for (const [k, r] of rooms) { r.tick(); if (!r.size && ++r.empty > 50) rooms.delete(k); else if (r.size) r.empty = 0; } if (!(++beat % 200)) for (const ws of sockets) { if (ws.quiet) { ws.terminate(); continue; } ws.quiet = true; ws.ping(); } if (!sockets.size && !hub.size) { clearInterval(timer); timer = null; } }, Math.min(TICK, TICK_MS)); };
  const server = http.createServer((req, res) => { const world = [...rooms.values()].reduce((n, r) => n + r.size, 0), playing = [...hub.parties.values()].reduce((n, p) => n + p.live, 0); res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' }); res.end(JSON.stringify({ ok: true, server: name, shared: !!store, players: world + playing, up: Math.round((Date.now() - born) / 1000), world, parties: hub.size, playing })); });
  const wss = new WebSocketServer({ server, maxPayload: 64 * 1024, verifyClient: ({ origin }) => ok(origin) });
  wss.on('connection', (ws, req) => {
    sockets.add(ws); ws.on('pong', () => { ws.quiet = false; }); const send = (s) => { if (ws.readyState === ws.OPEN && ws.bufferedAmount < 1_000_000) ws.send(s); }, url = new URL(req.url, 'http://live'); let link;
    if (url.searchParams.has('map')) { const key = roomKey(url.href); let room = rooms.get(key); if (!room) { room = createRoom(); room.empty = 0; rooms.set(key, room); } const id = room.open(send, () => ws.close(1000, 'Idle')); if (!id) { ws.close(1013, 'Room full'); sockets.delete(ws); return; } link = { message: (d) => room.message(id, d), close: () => room.close(id) }; } else link = hub.connect(send, (why) => ws.close(1000, why));
    wake(); ws.on('message', (d) => { ws.quiet = false; try { void link.message(d.toString()); } catch (e) { console.error('live message', e); } }); const bye = () => { if (sockets.delete(ws)) link.close(); }; ws.on('close', bye); ws.on('error', bye);
  });
  return { server, hub, rooms, close: () => { clearInterval(timer); timer = null; for (const ws of sockets) ws.terminate(); wss.close(); server.close(); } };
}
