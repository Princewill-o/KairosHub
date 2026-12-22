// Live play on Vercel. One function instance holds many players' connections; the runtime cache,
// shared by every instance in the region, is how a game moves from one instance to another.
import { getCache } from '@vercel/functions';
import { createLive } from '../server/live.mjs';
const shared = () => { try { const c = getCache({ namespace: 'kairos-live' }); return { get: (k) => c.get(k), set: (k, v) => c.set(k, v, { ttl: 180 }), delete: (k) => c.delete(k) }; } catch { return null; } };
export default createLive({ store: process.env.VERCEL ? shared() : null }).server;
