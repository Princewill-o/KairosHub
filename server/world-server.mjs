#!/usr/bin/env node
/**
 * The same live server, self-hosted: PORT=8787 node server/world-server.mjs
 * World rooms: ws(s)://host/?map=city&server=lse-1   Parties: ws(s)://host/
 */
import { createLive } from './live.mjs';
const PORT = Number(process.env.PORT || 8787);
createLive().server.listen(PORT, () => console.log(`Kairos live server on :${PORT}`));
