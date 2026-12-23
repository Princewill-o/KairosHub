/** The places the party modes happen in. The same seed gives the same arena on the server and on every screen. */
import { seeded } from './physics.mjs';
import { trackFor } from './track.mjs';
const maker = () => { const boxes = []; let id = 0; return { boxes, box: (x, y, z, w, h, d, c, k) => { const b = { id: id++, x, y, z, w, h, d, c, k }; boxes.push(b); return b; } }; };
/** Walls nobody can see, so an open field has an end instead of a drop. */
const fenced = (box, w, d) => { for (const [x, z, a, b] of [[-w / 2, 0, 1, d], [w / 2, 0, 1, d], [0, -d / 2, w, 1], [0, d / 2, w, 1]]) box(x, 0, z, a, 9, b, '#000000', 'edge').hide = true; };
const ring = (n, r, y = 0.1) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return { x: Math.cos(a) * r, y, z: Math.sin(a) * r, h: Math.atan2(-Math.cos(a), -Math.sin(a)) }; });
export const PLOT = 12, PLOT_GAP = 18, PLOT_TALL = 10;
export const plotAt = (i) => ({ x: ((i % 4) - 1.5) * PLOT_GAP, z: (Math.floor(i / 4) - 1) * PLOT_GAP });

export const ARENAS = {
  flood(seed) {
    const r = seeded(seed), { boxes, box } = maker(), paths = [[], []]; box(0, -4, 0, 30, 4, 30, '#7fbf5a', 'island'); let top = 0;
    const rise = Array.from({ length: 40 }, (_, i) => (i ? 0.95 + r() * 0.25 : 0.9)); // Both ways up climb at the same rate.
    for (const side of [0, 1]) { let a = side * Math.PI + r() * 0.3, y = 0; for (let i = 0; i < 40; i++) { a += 0.42 + r() * 0.08; y += rise[i]; const rad = 8.6 - Math.min(2.4, i * 0.062), w = 2.5 + r() * 0.8, b = box(Math.cos(a) * rad, y - 0.6, Math.sin(a) * rad, w, 0.6, w, ['#d9b98a', '#c9a574', '#a8c86a'][Math.floor(r() * 3)], 'ledge'); paths[side].push({ x: b.x, y, z: b.z }); } top = y; }
    const deck = top + 0.9; box(0, 0, 0, 7.4, deck - 0.6, 7.4, '#a89070', 'peak'); box(0, deck - 0.6, 0, 8.4, 0.6, 8.4, '#b57a45', 'deck'); for (const p of paths) { const l = p[p.length - 1], k = 3.2 / Math.max(Math.abs(l.x), Math.abs(l.z)); p.push({ x: l.x * k, y: deck, z: l.z * k }); }
    // Fountains of the deep throw you up a few ledges; blessings wait on others.
    const bless = []; for (const side of paths) { for (const i of [5, 13, 21, 29, 36]) bless.push({ x: side[i].x, y: side[i].y, z: side[i].z }); for (const i of [8, 17, 26]) { const l = side[i], a = Math.atan2(l.z, l.x) + 0.24, d = Math.hypot(l.x, l.z) + 2.1; box(Math.cos(a) * d, l.y - 0.4, Math.sin(a) * d, 1.7, 0.4, 1.7, '#5fc4e8', 'spring'); } }
    // Everyone starts beside a first ledge, looking at it.
    const spawns = Array.from({ length: 12 }, (_, i) => { const f = paths[i % 2][0], a = Math.atan2(f.z, f.x) - 0.42 - Math.floor(i / 2) * 0.13, d = 8.4 + (Math.floor(i / 2) % 3) * 1.5, x = Math.cos(a) * d, z = Math.sin(a) * d; return { x, y: 0.1, z, h: Math.atan2(f.x - x, f.z - z) }; });
    return { boxes, paths, deck, spawns, bless, sky: '#8fb5d9', half: 60 };
  },
  jericho(seed) {
    const r = seeded(seed), bless = [];
    const { boxes, box } = maker(), N = 13, S = 2; for (let l = 0; l < 3; l++) for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) box((i - 6) * S, l * 7, (j - 6) * S, S - 0.06, 0.5, S - 0.06, [['#d9a574', '#cf9966'], ['#e6b98a', '#dcae7d'], ['#f0d0a0', '#e6c492']][l][(i + j) % 2], 'tile');
    for (let l = 0; l < 3; l++) for (let i = 0; i < 5; i++) { const b = boxes[l * N * N + Math.floor(r() * N) * N + Math.floor(r() * N)]; bless.push({ x: b.x, y: b.y + b.h, z: b.z, on: b.id }); }
    return { boxes, bless, spawns: ring(12, 8, 14.6), sky: '#f2c99a', half: 40, N, S };
  },
  sheep(seed) {
    const r = seeded(seed), { boxes, box } = maker(); box(0, -1, 0, 48, 1, 32, '#86c052', 'field');
    for (const s of [-1, 1]) { const c = s < 0 ? '#4a78d9' : '#d9654a', x = s * 20; for (const z of [-5, 5]) box(x, 0, z, 6, 0.9, 0.4, c, 'fence'); box(x + s * 3, 0, 0, 0.4, 0.9, 10.4, c, 'fence'); }
    for (let i = 0; i < 9; i++) { const x = (r() - 0.5) * 26, z = (r() - 0.5) * 26; box(x, 0, z, 1.4 + r() * 1.6, 0.7 + r() * 1.1, 1.4 + r() * 1.6, '#a89f94', 'rock'); }
    const clear = (x, z) => !boxes.some((b) => b.k === 'rock' && Math.abs(x - b.x) < b.w / 2 + 0.8 && Math.abs(z - b.z) < b.d / 2 + 0.8), bless = (fenced(box, 48, 32), [[0, 0], [0, 12], [0, -12], [-8, 6], [8, -6], [-8, -7], [8, 7]]).filter(([x, z]) => clear(x, z)).map(([x, z]) => ({ x, y: 0, z }));
    return { boxes, bless, spawns: Array.from({ length: 12 }, (_, i) => ({ x: (i % 2 ? 1 : -1) * 14.5, y: 0.1, z: (Math.floor(i / 2) - 2.5) * 2.2, h: i % 2 ? -Math.PI / 2 : Math.PI / 2 })), sky: '#a5dcf5', half: 24, halfZ: 16, folds: [{ x: -20, z: 0 }, { x: 20, z: 0 }] };
  },
  armour(seed) {
    const r = seeded(seed), { boxes, box } = maker(), spots = []; box(0, -1, 0, 46, 1, 46, '#dcc08a', 'court');
    for (let i = 0; i < 4; i++) { const sx = i % 2 ? 1 : -1, sz = i < 2 ? 1 : -1, x = sx * 13, z = sz * 13; box(x, 0, z, 7, 1.3, 7, '#e2c896', 'tower'); box(x + sx * 1.4, 1.3, z, 4, 1.3, 7, '#d6b880', 'tower'); box(x + sx * 2.4, 2.6, z + sz * 1.6, 2, 1.3, 3.6, '#c9a56c', 'tower'); spots.push([x - sx * 2.3, 1.3, z], [x + sx * 0.6, 2.6, z - sz * 1.4], [x + sx * 2.4, 3.9, z + sz * 1.6]); }
    for (let i = 0; i < 10; i++) { const a = i * 0.63 + r() * 0.3, d = 6 + (i % 3) * 2.2; box(Math.cos(a) * d, 0, Math.sin(a) * d, 1.1, i % 2 ? 1.1 : 2.4, 1.1, '#f2e6cc', 'column'); }
    for (let i = 0; i < 12; i++) { const a = i * 0.52, d = 9 + (i % 4) * 3; const x = Math.cos(a) * d, z = Math.sin(a) * d; if (!boxes.some((b) => b.id && Math.abs(x - b.x) < b.w / 2 + 0.7 && Math.abs(z - b.z) < b.d / 2 + 0.7)) spots.push([x, 0, z]); }
    for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) box(sx * 8.4, 0, sz * 14.6, 1.6, 0.35, 1.6, '#5fc4e8', 'spring');
    fenced(box, 46, 46); const bless = [[0, 0], [19, 0], [-19, 0], [0, 19], [0, -19]].map(([x, z]) => ({ x, y: 0, z }));
    return { boxes, spots, bless, spawns: ring(12, 3.6), sky: '#ffd9a0', half: 23 };
  },
  redsea(seed) {
    const r = seeded(seed), { boxes, box } = maker(), checks = [], path = [], bless = [], jets = []; let z = 6; box(0, -1, 0, 12, 1, 14, '#e2c48f', 'sand'); checks.push(0); path.push({ x: 0, y: 0, z: 5 });
    for (let i = 0; i < 13; i++) { const kind = i % 6; z += 1.9 + r() * 0.7;
      if (kind === 0 || kind === 3) { const d = 9; box(0, -1, z + d / 2, 10, 1, d, i % 2 ? '#e2c48f' : '#d9b87e', 'sand'); checks.push(z + 1); const gap = r() < 0.5 ? -1 : 1; box(gap * 2.2, 0, z + d * 0.55, 5.6, 1.2, 1, '#a88f74', 'rock'); path.push({ x: -gap * 2.8, y: 0, z: z + 1 }, { x: -gap * 2.8, y: 0, z: z + d - 0.7 }); bless.push({ x: gap * 3, y: 0, z: z + 2 }); if (i) jets.push({ z: z + d * 0.28, side: gap, at: jets.length * 1.3 }); z += d; }
      // Too wide to jump: a spring of water throws you over.
      else if (kind === 5) { box(0, -1, z + 2, 7, 1, 4, '#d9b87e', 'sand'); checks.push(z + 0.8); box(0, 0, z + 3.3, 3.4, 0.3, 1.2, '#5fc4e8', 'spring'); path.push({ x: 0, y: 0, z: z + 0.8 }, { x: 0, y: 0.3, z: z + 3.3, up: true }); z += 7; }
      else if (kind === 1) { for (let j = 0; j < 4; j++) { const x = (j % 2 ? 1 : -1) * (0.8 + r()); box(x, -1, z + 1.2, 2.4, 1, 2.4, '#c9a574', 'stone'); path.push({ x, y: 0, z: z + 1.2 }); z += 4; } z -= 1.4; }
      else if (kind === 2) { const x = (r() - 0.5) * 5; box(x, -1, z + 5, 1.5, 1, 10, '#8f7a5f', 'beam'); path.push({ x, y: 0, z: z + 0.6 }, { x, y: 0, z: z + 9.4 }); z += 10; }
      else { for (let j = 0; j < 4; j++) { const h = 0.8 * (j < 2 ? j + 1 : 4 - j); box(0, -1, z + 1.5, 5, 1 + h, 3, '#d9a574', 'rise'); path.push({ x: 0, y: h, z: z + 1.5 }); z += 3; } } }
    z += 2; box(0, -1, z + 7, 14, 1, 14, '#7fbf5a', 'shore'); checks.push(z + 1); path.push({ x: 0, y: 0, z: z + 1 }, { x: 0, y: 0, z: z + 5 });
    return { boxes, checks, path, bless, jets, end: z + 1.5, spawns: Array.from({ length: 12 }, (_, i) => ({ x: ((i % 6) - 2.5) * 1.7, y: 0.1, z: -4 + Math.floor(i / 6) * 1.8, h: 0 })), sky: '#8fd6f5', half: 7, z0: -7, z1: z + 14 };
  },
  manna(seed) {
    const r = seeded(seed), { boxes, box } = maker(); box(0, -1, 0, 30, 1, 30, '#ecc987', 'desert'); for (let i = 0; i < 6; i++) { const a = i * 1.05 + r() * 0.4, d = 5 + r() * 6; box(Math.cos(a) * d, 0, Math.sin(a) * d, 2 + r(), 0.7 + r() * 0.6, 2 + r(), '#d2a066', 'rock'); }
    fenced(box, 30, 30); return { boxes, bless: [[11, 11], [-11, 11], [11, -11], [-11, -11]].map(([x, z]) => ({ x, y: 0, z })), spawns: ring(12, 3), sky: '#ffe6b8', half: 15 };
  },
  narrow() { const { boxes, box } = maker(); ['#d9483e', '#3f7fd9', '#e8b93e', '#4fa35a'].forEach((c, i) => box((i % 2 ? 1 : -1) * 5.2, -0.6, (i < 2 ? -1 : 1) * 5.2, 7, 0.6, 7, c, 'answer')); box(0, -0.6, 0, 3.4, 0.6, 3.4, '#f2e6cc', 'middle'); for (const [x, z, w, d] of [[0, -5.2, 3.4, 7], [0, 5.2, 3.4, 7], [-5.2, 0, 7, 3.4], [5.2, 0, 7, 3.4]]) box(x, -0.6, z, w, 0.6, d, '#f2e6cc', 'middle'); return { boxes, spawns: ring(12, 1.6), sky: '#c9b0f0', half: 30 }; },
  /** Stone rings over the coals. The outer ones drop away as the round goes on. */
  furnace() { const { boxes, box } = maker(), S = 1.8; for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) { const r = Math.hypot(i, j) * S; if (r > 10.6) continue; box(i * S, -0.6, j * S, S - 0.05, 0.6, S - 0.05, (i + j) % 2 ? '#8d8494' : '#7b7284', 'slab').ring = Math.max(1, Math.ceil((r - 1) / 2)); } const bless = [[5.4, 5.4], [-5.4, 5.4], [5.4, -5.4], [-5.4, -5.4]].map(([x, z]) => ({ x, y: 0, z, on: boxes.find((b) => b.x === x && b.z === z)?.id })); box(0, 0, 0, 2.2, 2.6, 2.2, '#000000', 'hub').hide = true; return { boxes, bless, spawns: ring(12, 6), sky: '#3a2030', half: 40 }; },
  giant() { const { boxes, box } = maker(); box(0, -1, 0, 31, 1, 31, '#b9c46a', 'valley'); box(0, 0, 0, 2.6, 5, 2.6, '#000000', 'giant').hide = true; for (const [x, z, w, d] of [[-15.2, 0, 0.7, 31], [15.2, 0, 0.7, 31], [0, -15.2, 31, 0.7], [0, 15.2, 31, 0.7]]) { box(x, 0, z, w, 0.34, d, '#a89a80', 'wall'); box(x, 0.3, z, w, 6, d, '#000000', 'edge').hide = true; } return { boxes, bless: [[13, 13], [-13, 13], [13, -13], [-13, -13]].map(([x, z]) => ({ x, y: 0, z })), spawns: ring(12, 12), sky: '#f6d7a0', half: 18 }; },
  race(seed) { const { boxes, box } = maker(), track = trackFor(seed); box(0, -1, 0, 170, 1, 150, '#dcb878', 'desert'); return { boxes, track, spawns: Array.from({ length: 12 }, (_, i) => { const p = track.pts[(track.N - 3 - Math.floor(i / 3) * 3) % track.N], o = ((i % 3) - 1) * 3.2; return { x: p.x + p.tz * o, y: 0, z: p.z - p.tx * o, h: p.h }; }), sky: '#8fd0f2', half: 80 }; },
  build() { const { boxes, box } = maker(); box(0, -1.2, 0, 90, 1, 70, '#86c052', 'field'); for (let i = 0; i < 12; i++) { const p = plotAt(i); box(p.x, -0.2, p.z, PLOT + 0.8, 0.2, PLOT + 0.8, '#e8d8b4', 'plot'); } return { boxes, spawns: Array.from({ length: 12 }, (_, i) => { const p = plotAt(i); return { x: p.x, y: 0.1, z: p.z + PLOT / 2 - 0.6, h: Math.PI }; }), sky: '#a5dcf5', half: 46 }; },
};
export const arenaFor = (mode, seed) => ARENAS[mode](seed);
