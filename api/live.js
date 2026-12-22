// Live play on Vercel: one function instance holds many players' connections.
import { createLive } from '../server/live.mjs';
export default createLive().server;
