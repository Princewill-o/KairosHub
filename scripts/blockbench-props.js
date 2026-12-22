/**
 * Kairos prop set, modelled with Blockbench's own API (Mesh, Texture, Group).
 * Runs inside Blockbench: see scripts/build-props.mjs. 16 units = 1 tile. Front is +Z (south).
 * Every design here is original. Rules (docs/design/art-bible.md): chamfered edges, tapered
 * silhouettes, no bare cubes, one shared palette, detail only where a player looks.
 */
window.KAIROS_PALETTE = {
  iron: '#2f4a4a', ironHi: '#48696a', brass: '#e0a63c', glow: '#ffe7a3', wood: '#b9793f', woodHi: '#d69a57', woodLo: '#7d4c2b', red: '#d8433b',
  redLo: '#a52f31', cream: '#fff2d9', stone: '#c9c2b4', stoneLo: '#9a9388', leaf: '#5fae5a', leafHi: '#8ccc63', leafLo: '#3b8553', mane: '#a4551f',
  maneHi: '#c9702a', fur: '#eab14f', furLo: '#cf9238', nose: '#4b2a22', white: '#ffffff', ink: '#2a1d3d', pink: '#f287a5', violet: '#7a4fc4',
  blue: '#3f8fdc', blueLo: '#2c68ad', terracotta: '#cf6f45', terraLo: '#a5502f', cloth: '#6b4aa8', clothHi: '#8d6bcb', flame: '#ff9a2e', tier: '#f2c230',
};
window.kairosProp = function (id) {
  const names = Object.keys(KAIROS_PALETTE), COLS = 8, ROWS = 4;
  newProject(Formats.free); Project.name = id; Project.texture_width = COLS * 4; Project.texture_height = ROWS * 4;
  const c = document.createElement('canvas'); c.width = COLS * 4; c.height = ROWS * 4; const x2 = c.getContext('2d');
  names.forEach((n, i) => { x2.fillStyle = KAIROS_PALETTE[n]; x2.fillRect((i % COLS) * 4, Math.floor(i / COLS) * 4, 4, 4); });
  const tex = new Texture({ name: 'kairos-palette' }).fromDataURL(c.toDataURL()).add(false);
  let group = null;
  const G = (name, fn, origin = [0, 0, 0]) => { group = new Group({ name, origin }).init(); fn(); group = null; };
  const mesh = (name, col, verts, faces, o = {}) => {
    const i = names.indexOf(col); if (i < 0) throw Error('colour ' + col);
    const uv = [(i % COLS) * 4 + 2, Math.floor(i / COLS) * 4 + 2], m = new Mesh({ name, vertices: {}, origin: o.at ?? [0, 0, 0], rotation: o.rot ?? [0, 0, 0] });
    const keys = m.addVertices(...verts);
    m.addFaces(...faces.map((f) => { const k = f.map((n) => keys[n]); return new MeshFace(m, { vertices: k, uv: Object.fromEntries(k.map((q) => [q, uv])), texture: tex.uuid }); }));
    if (group) m.addTo(group); m.init(); return m;
  };
  /** Skin a stack of rings (each the same number of points), capped with a fan at both ends. */
  const loft = (name, col, rings, o) => {
    const n = rings[0].length, v = rings.flat(), f = [], mid = (r) => [0, 1, 2].map((a) => r.reduce((s, p) => s + p[a], 0) / n);
    for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < n; i++) { const a = r * n + i, b = r * n + (i + 1) % n; f.push([a, a + n, b + n, b]); }
    const lo = v.push(mid(rings[0])) - 1, hi = v.push(mid(rings.at(-1))) - 1, t = (rings.length - 1) * n;
    for (let i = 0; i < n; i++) { f.push([lo, i, (i + 1) % n]); f.push([hi, t + (i + 1) % n, t + i]); }
    // Faces must look outwards: a closed shape with negative volume is inside out, so turn it.
    const vol = f.reduce((s, q) => { for (let i = 1; i < q.length - 1; i++) { const [A, B, C] = [v[q[0]], v[q[i]], v[q[i + 1]]]; s += A[0] * (B[1] * C[2] - B[2] * C[1]) - A[1] * (B[0] * C[2] - B[2] * C[0]) + A[2] * (B[0] * C[1] - B[1] * C[0]); } return s; }, 0);
    return mesh(name, col, v, vol < 0 ? f.map((q) => [...q].reverse()) : f, o);
  };
  const ring = (n, y, rx, rz = rx, cx = 0, cz = 0, turn = 0) => Array.from({ length: n }, (_, i) => { const a = turn - i / n * Math.PI * 2; return [cx + Math.cos(a) * rx, y, cz + Math.sin(a) * rz]; });
  /** Turned on a lathe: [radius, height] pairs from the bottom up. */
  const turned = (name, col, n, prof, o = {}) => loft(name, col, prof.map(([r, y]) => ring(n, y, r * (o.sx ?? 1), r * (o.sz ?? 1), o.x ?? 0, o.z ?? 0, o.turn ?? Math.PI / n)), o);
  /** A box with its edges cut off, optionally narrower at the top. Never a bare cube. */
  const slab = (name, col, [x0, y0, z0], [x1, y1, z1], b = 0.5, o = {}) => {
    const t = o.taper ?? 0, loop = (y, ins, tp) => { const X0 = x0 + ins + tp, X1 = x1 - ins - tp, Z0 = z0 + ins + tp, Z1 = z1 - ins - tp, k = Math.min(b, (X1 - X0) / 3, (Z1 - Z0) / 3); return [[X1, y, Z1 - k], [X1, y, Z0 + k], [X1 - k, y, Z0], [X0 + k, y, Z0], [X0, y, Z0 + k], [X0, y, Z1 - k], [X0 + k, y, Z1], [X1 - k, y, Z1]]; };
    const e = Math.min(b, (y1 - y0) / 3); return loft(name, col, [loop(y0, e, 0), loop(y0 + e, 0, 0), loop(y1 - e, 0, t), loop(y1, e, t)], o);
  };
  /** A faceted boulder/leaf mass: a rough sphere, the same every build. */
  const blob = (name, col, [x, y, z], [rx, ry, rz], seed = 1, rough = 0.1, n = 7) => {
    let s = seed * 9301; const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280 - 0.5) * 2 * rough;
    return loft(name, col, [-0.92, -0.45, 0.15, 0.68, 0.96].map((h, r) => ring(n, 0, 1, 1, 0, 0, r % 2 ? Math.PI / n : 0).map(([a, , b]) => { const w = Math.sqrt(1 - h * h) * (1 + rnd()); return [x + a * w * rx, y + (h + rnd() * 0.5) * ry, z + b * w * rz]; })));
  };
  const mirror = (fn) => { fn(1, 'L'); fn(-1, 'R'); };
  const flower = (n, col, x, y, z, r = 1.5) => { turned(n + ' stem', 'leafLo', 4, [[0.3, y - 5], [0.25, y]], { x, z }); turned(n, col, 6, [[0.4, y - 0.7], [r, y], [r * 0.55, y + 0.7]], { x, z }); turned(n + ' heart', 'brass', 5, [[r * 0.45, y + 0.4], [r * 0.3, y + 1]], { x, z }); };

  const P = {
    lion() {
      G('body', () => {
        loft('body', 'fur', [[-9.5, 7.6, 2.6, 2.6], [-8, 8.2, 3.9, 3.9], [-3, 8.0, 3.7, 3.5], [3, 8.8, 4.2, 4.2], [6.2, 9.8, 3.5, 3.9]].map(([z, y, rx, ry]) => Array.from({ length: 8 }, (_, i) => { const a = i / 8 * Math.PI * 2 + Math.PI / 8; return [Math.cos(a) * rx, y + Math.sin(a) * ry, z]; })));
        mirror((s, t) => { for (const [n, z, top] of [['front leg', 4, 8], ['back leg', -6.4, 7.6]]) { turned(`${n} ${t}`, 'furLo', 6, [[1.25, 0.8], [1.15, 3.5], [1.9, top]], { x: s * 2.5, z }); slab(`${n} paw ${t}`, 'fur', [s * 2.5 - 1.6, 0, z - 1.4], [s * 2.5 + 1.6, 1.7, z + 2.3], 0.6); } });
      });
      G('tail', () => { loft('tail', 'furLo', [[0, 9, -9.2, 0.75], [0, 10.2, -11.5, 0.6], [0, 8.2, -13.6, 0.5], [0, 8.6, -15.4, 0.45]].map(([x, y, z, r]) => ring(5, 0, r).map(([a, , b]) => [x + a, y + b, z]))); blob('tuft', 'mane', [0, 9, -16.2], [1.3, 1.3, 1.6], 4, 0.12, 6); }, [0, 9, -9]);
      G('head', () => {
        // The mane is a sunburst: long and short points turn about.
        const pts = 14, m = (z, r, k) => Array.from({ length: pts }, (_, i) => { const a = i / pts * Math.PI * 2 + Math.PI / 2, q = r * (i % 2 ? k : 1); return [Math.cos(a) * q, 13.4 + Math.sin(a) * q * 1.05, z]; });
        loft('mane back', 'mane', [m(4.6, 4.8, 0.86), m(6.4, 7.6, 0.8), m(8.2, 6.4, 0.86)]); loft('mane front', 'maneHi', [m(8.0, 5.8, 0.82), m(9.6, 5.2, 0.86), m(10.2, 4, 0.95)]);
        const hd = (z, rx, ry, y) => Array.from({ length: 8 }, (_, i) => { const a = i / 8 * Math.PI * 2 + Math.PI / 8; return [Math.cos(a) * rx, y + Math.sin(a) * ry, z]; });
        loft('face', 'fur', [hd(9.6, 4.1, 4, 13.4), hd(12, 3.9, 3.7, 13.4), hd(13.2, 2.9, 2.7, 13.4)]); loft('muzzle', 'cream', [hd(12.4, 2.5, 1.7, 11.9), hd(14.6, 2.2, 1.5, 11.8), hd(15.1, 1.5, 1, 11.8)]);
        slab('nose', 'nose', [-1.1, 12.5, 14.2], [1.1, 13.6, 15.5], 0.4); slab('mouth', 'nose', [-0.9, 11, 14.9], [0.9, 11.3, 15.2], 0.1);
        mirror((s, t) => { turned(`ear ${t}`, 'furLo', 6, [[1.5, 0], [1.35, 1], [0.5, 1.7]], { at: [s * 3.9, 17, 9], rot: [10, 0, -s * 32] }); slab(`eye ${t}`, 'ink', [s * 1.75 - 0.5, 13.9, 12.9], [s * 1.75 + 0.5, 15.2, 13.7], 0.25); slab(`brow ${t}`, 'maneHi', [s * 1.8 - 0.9, 15.5, 12.7], [s * 1.8 + 0.9, 16.1, 13.5], 0.2); });
      }, [0, 12, 6]);
    },
    sheep() {
      G('body', () => { blob('fleece', 'cream', [0, 7.2, 0], [4, 3.6, 5.4], 4, 0.13, 8); blob('fleece back', 'white', [0, 8.2, -3.4], [3.1, 2.8, 2.9], 9, 0.13); blob('fleece front', 'white', [0, 8.6, 2.8], [3, 2.8, 2.8], 12, 0.13); blob('tail', 'cream', [0, 7.4, -6], [1.1, 1.2, 1.2], 6, 0.1, 6); mirror((s, t) => { for (const z of [-3, 3]) turned(`leg ${t}`, 'ink', 6, [[0.75, 0], [0.6, 1.2], [0.75, 5]], { x: s * 2, z }); }); });
      G('head', () => { const hd = (z, rx, ry, y) => Array.from({ length: 7 }, (_, i) => { const a = i / 7 * Math.PI * 2 + Math.PI / 2; return [Math.cos(a) * rx, y + Math.sin(a) * ry, z]; }); loft('face', 'ink', [hd(4.6, 1.7, 1.9, 10), hd(6.6, 1.7, 1.8, 9.8), hd(8.6, 1.1, 1.1, 9.2)]); blob('curl', 'white', [0, 11.9, 5.4], [1.9, 1.3, 1.7], 3, 0.12, 6); mirror((s, t) => { turned(`ear ${t}`, 'ink', 5, [[0.3, 0], [0.75, 1.1], [0.15, 2.5]], { at: [s * 1.5, 10.8, 5.4], rot: [0, 0, -s * 108] }); slab(`eye ${t}`, 'white', [s * 1.25 - 0.4, 10, 6.5], [s * 1.25 + 0.4, 10.9, 7.3], 0.2); slab(`pupil ${t}`, 'nose', [s * 1.3 - 0.2, 10.1, 7.1], [s * 1.3 + 0.2, 10.6, 7.45], 0.1); }); }, [0, 9.5, 4.4]);
    },
    'blessing-box'() {
      slab('box', 'tier', [-6.2, 0, -6.2], [6.2, 9, 6.2], 1.4, { taper: -0.5 }); slab('lid', 'tier', [-7.4, 9, -7.4], [7.4, 12.4, 7.4], 1.3);
      slab('ribbon base', 'cream', [-1.5, 0.3, -6.75], [1.5, 9.1, 6.75], 0.3); slab('ribbon base across', 'cream', [-6.75, 0.3, -1.5], [6.75, 9.1, 1.5], 0.3);
      slab('ribbon', 'cream', [-1.7, 8.8, -7.7], [1.7, 12.8, 7.7], 0.3); slab('ribbon across', 'cream', [-7.7, 8.8, -1.7], [7.7, 12.8, 1.7], 0.3);
      mirror((s, t) => { loft(`bow ${t}`, 'cream', [[0.5, 0.9, 0.9], [2.6, 1.9, 1.5], [5, 2.5, 1.7], [5.9, 1.4, 1.2]].map(([d, h, w]) => ring(6, 0, 1).map(([a, , b]) => [s * d, 14.2 + d * 0.16 + a * h, b * w * s]))); });
      turned('knot', 'brass', 6, [[1.1, 12.5], [1.8, 13.6], [1.5, 15], [0.6, 15.7]]);
      for (let i = 0; i < 4; i++) { const a = i * 90, star = (r, z) => Array.from({ length: 8 }, (_, k) => { const q = k / 8 * Math.PI * 2 + Math.PI / 2, w = k % 2 ? r * 0.38 : r; return [Math.cos(q) * w, Math.sin(q) * w, z]; }); loft('star ' + (i + 1), 'white', [star(2.7, 6.5), star(2.5, 7.4)], { at: [0, 4.9, 0], rot: [0, a, 0] }); }
    },
    'street-lamp'() {
      turned('foot', 'iron', 8, [[3.4, 0], [3.4, 1.4], [2.2, 2.6], [1.9, 5], [1.3, 6]]); turned('post', 'iron', 8, [[1, 5.5], [0.75, 38]]); turned('collar', 'brass', 8, [[1.1, 21], [1.5, 21.8], [1.1, 22.6]]); turned('collar top', 'ironHi', 8, [[0.9, 36], [2.2, 38.4], [3.1, 39.4], [2.9, 40]]);
      mirror((s, t) => loft(`arm ${t}`, 'ironHi', [[0, 33.4, 0.5], [3, 33.9, 0.45], [4.4, 34.9, 0.35], [4.6, 36, 0.3]].map(([d, y, r]) => ring(5, 0, r).map(([a, , b]) => [s * d, y + a, b * s]))));
      turned('light', 'glow', 6, [[2.1, 40], [3.1, 46.5], [2.9, 47]]); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + Math.PI / 6; loft('rib ' + (i + 1), 'iron', [[2.25, 40], [3.25, 46.8]].map(([r, y]) => ring(4, y, 0.32, 0.32, Math.cos(a) * r, Math.sin(a) * r))); }
      turned('roof', 'iron', 6, [[4, 46.8], [3.8, 47.6], [1.5, 50.2], [0.9, 51]]); turned('finial', 'brass', 6, [[0.4, 51], [0.9, 52], [0.2, 53.8]]);
    },
    bench() {
      for (let i = 0; i < 3; i++) slab('seat slat ' + (i + 1), i % 2 ? 'woodHi' : 'wood', [-11, 6.4, -2.6 + i * 2.7], [11, 7.5, -0.2 + i * 2.7], 0.35);
      for (let i = 0; i < 2; i++) slab('back slat ' + (i + 1), i ? 'woodHi' : 'wood', [-11, 9.2 + i * 3.2, -4.3 - i * 0.7], [11, 11.8 + i * 3.2, -3.2 - i * 0.7], 0.35);
      mirror((s, t) => { const x = s * 8.6; loft(`leg back ${t}`, 'iron', [[-3.8, 0, 0.8], [-2.8, 6, 0.75], [-4.6, 15.4, 0.55]].map(([z, y, r]) => ring(6, y, r, r, x, z))); loft(`leg front ${t}`, 'iron', [[5.6, 0, 0.8], [4.4, 6.2, 0.7]].map(([z, y, r]) => ring(6, y, r, r, x, z))); slab(`rail ${t}`, 'iron', [x - 0.6, 5.5, -3.2], [x + 0.6, 6.5, 5.3], 0.25); slab(`arm ${t}`, 'woodLo', [s * 9.9 - 0.9, 10.2, -3.6], [s * 9.9 + 0.9, 11.2, 5.4], 0.35); turned(`arm post ${t}`, 'iron', 6, [[0.55, 6.4], [0.45, 10.3]], { x: s * 9.9, z: 4.4 }); });
    },
    postbox() {
      turned('plinth', 'ink', 10, [[4.6, 0], [4.6, 2], [4.2, 2.6]]); turned('body', 'red', 10, [[4, 2.4], [4, 17.4]]); turned('band', 'redLo', 10, [[4.3, 16.8], [4.6, 17.6], [4.3, 18.4]]); turned('cap', 'red', 10, [[4.9, 18.2], [5, 19.2], [3.6, 21], [1.2, 21.9]]);
      slab('slot', 'ink', [-2.3, 14.2, 3.4], [2.3, 15.2, 4.3], 0.2); slab('hood', 'redLo', [-2.7, 15.2, 3.3], [2.7, 16, 4.9], 0.3); slab('notice', 'cream', [-1.7, 9.4, 3.5], [1.7, 12.8, 4.3], 0.25); slab('door line', 'redLo', [-2.6, 4, 3.4], [2.6, 8.6, 4.05], 0.3); turned('lock', 'brass', 6, [[0.5, 0], [0.4, 0.6]], { at: [1.7, 6.3, 3.9], rot: [90, 0, 0] });
    },
    bin() { turned('bin', 'leafLo', 8, [[3, 0], [3.5, 1], [4, 10.6]]); turned('rim', 'iron', 8, [[4.4, 10.4], [4.6, 11.2], [4.3, 12]]); turned('hood', 'iron', 8, [[4.2, 14.6], [3.8, 15.6], [1.2, 16.8]]); turned('mouth', 'ink', 8, [[3.4, 11.8], [3.4, 14.8]]); slab('label', 'cream', [-1.8, 5, 3], [1.8, 8, 4.1], 0.3); },
    planter() {
      slab('trough', 'terracotta', [-7, 0, -4], [7, 6.4, 4], 0.9, { taper: -0.9 }); slab('lip', 'terraLo', [-8.4, 5.8, -5.4], [8.4, 7.4, 5.4], 0.6); slab('soil', 'woodLo', [-7, 6.6, -4], [7, 7.7, 4], 0.3);
      blob('leaves 1', 'leaf', [-4, 9, 0], [3.8, 3, 3.6], 2, 0.14); blob('leaves 2', 'leafLo', [3.8, 8.8, -0.6], [4, 2.8, 3.4], 5, 0.14); blob('leaves 3', 'leafHi', [0, 10, 0.6], [3.2, 2.7, 3], 8, 0.14);
      flower('bloom 1', 'pink', -4.6, 12.4, 1.4); flower('bloom 2', 'white', 0.2, 13.6, 1.2); flower('bloom 3', 'violet', 4.4, 12.1, 0.6); flower('bloom 4', 'pink', 2.4, 11.4, 3, 1.3); flower('bloom 5', 'violet', -2, 11.2, 3, 1.3);
    },
    signpost() {
      turned('post', 'woodLo', 6, [[1.3, 0], [1, 28]]); turned('knob', 'brass', 6, [[0.7, 28], [1.4, 29.2], [0.4, 30.8]]); blob('stone 1', 'stone', [2, 0.8, 1.2], [1.9, 1.5, 1.6], 3); blob('stone 2', 'stoneLo', [-1.8, 0.6, 1.4], [1.5, 1.2, 1.5], 6);
      const arrow = (n, col, y, s, turn) => { const pts = [[1, -1.9], [10, -1.9], [12.6, 0], [10, 1.9], [1, 1.9], [-2.6, 1.9], [-1.5, 0], [-2.6, -1.9]].map(([a, b]) => [a * s, b]), o = s > 0 ? pts : [...pts].reverse(); loft(n, col, [o.map(([a, b]) => [a, b, -0.6]), o.map(([a, b]) => [a, b, 0.6])], { at: [0, y, 1], rot: [0, turn, 0] }); };
      arrow('board 1', 'woodHi', 23.4, 1, 14); arrow('board 2', 'wood', 18.2, -1, -10);
    },
    torch() { turned('stand', 'woodLo', 6, [[1.6, 0], [0.9, 1.6], [0.8, 17]]); turned('bowl', 'iron', 7, [[0.9, 16.4], [2.7, 18.4], [3.1, 20]]); turned('band', 'brass', 7, [[3.2, 19.6], [3.4, 20.2], [3.1, 20.8]]); G('flame', () => { turned('flame outer', 'flame', 6, [[1.9, 20], [2.5, 22.4], [1.4, 25.6], [0.15, 29]]); turned('flame inner', 'glow', 5, [[1, 20.6], [1.4, 23], [0.1, 26.6]], { z: 1.4 }); }, [0, 20, 0]); },
    'round-tree'() {
      loft('trunk', 'woodLo', [[0, 0, 0, 2.6], [0.2, 2, 0, 1.7], [-0.3, 11, 0.2, 1.3], [0.4, 19, 0, 1]].map(([x, y, z, r]) => ring(6, y, r, r, x, z))); loft('branch', 'woodLo', [[0, 12, 0, 0.8], [4.6, 18, 1, 0.5]].map(([x, y, z, r]) => ring(5, y, r, r, x, z)));
      blob('crown low', 'leafLo', [0, 20, 0], [10, 6.4, 9.6], 3, 0.12, 8); blob('crown', 'leaf', [-1.2, 26, 0.4], [8.6, 6.6, 8.4], 7, 0.12, 8); blob('crown top', 'leafHi', [1.4, 31.6, -0.4], [5.6, 4.8, 5.6], 11, 0.12, 7); blob('side leaves', 'leaf', [6.8, 21, 2.4], [4.4, 3.8, 4.4], 13, 0.12);
    },
    'house-plant'() { turned('pot', 'terracotta', 8, [[2.6, 0], [3.6, 5.4]]); turned('pot rim', 'terraLo', 8, [[4, 5], [4.1, 6.4], [3.5, 6.6]]); for (let i = 0; i < 9; i++) { const a = i * 137.5, len = 7 + (i % 3) * 2.2, lean = 18 + (i % 4) * 11; loft('leaf ' + (i + 1), ['leaf', 'leafHi', 'leafLo'][i % 3], [[0.35, 0, 0], [1.7, len * 0.45, 0.3], [1.3, len * 0.78, 0.9], [0.12, len, 1.6]].map(([w, y, z]) => [[w, y, z], [0, y, z - 0.5], [-w, y, z], [0, y, z + 0.35]]), { at: [0, 6, 0], rot: [lean, a, 0] }); } },
    'market-stall'() {
      slab('counter', 'woodHi', [-15, 10.6, -4], [15, 12.4, 7], 0.5); slab('front', 'wood', [-14, 0, 4.6], [14, 10.8, 6], 0.4); for (let i = 0; i < 5; i++) slab('plank ' + (i + 1), 'woodLo', [-11.6 + i * 5.6, 0.6, 5.7], [-10.9 + i * 5.6, 10.2, 6.3], 0.15);
      mirror((s, t) => { turned(`pole front ${t}`, 'woodLo', 6, [[0.8, 0], [0.7, 27]], { x: s * 14, z: 6 }); turned(`pole back ${t}`, 'woodLo', 6, [[0.8, 0], [0.7, 32]], { x: s * 14, z: -6 }); });
      for (let i = 0; i < 6; i++) { const x0 = -16.5 + i * 5.5, x1 = x0 + 5.5, m = (x0 + x1) / 2, col = i % 2 ? 'cream' : 'cloth'; mesh('awning ' + (i + 1), col, [[x0, 32.6, -8], [x1, 32.6, -8], [x1, 27, 10], [x0, 27, 10], [x0, 31.8, -8], [x1, 31.8, -8], [x1, 26.2, 10], [x0, 26.2, 10], [m, 23.4, 10.3], [x0, 25.6, 10.3], [x1, 25.6, 10.3]], [[0, 3, 2, 1], [4, 5, 6, 7], [3, 9, 10, 2], [9, 8, 10], [10, 8, 9], [2, 10, 9, 3], [0, 4, 7, 3], [1, 2, 6, 5], [0, 1, 5, 4]]); }
      const crate = (x, col, seed) => { slab('crate', 'wood', [x - 3.8, 12.3, -1], [x + 3.8, 14.4, 5], 0.35); for (let i = 0; i < 6; i++) blob('fruit', col, [x - 2.2 + (i % 3) * 2.2, 14.9 + (i % 2) * 0.3, 0.8 + Math.floor(i / 3) * 2.5], [1.35, 1.3, 1.35], seed + i, 0.05, 6); }; crate(-9.6, 'red', 1); crate(0, 'brass', 9); crate(9.6, 'leafHi', 17);
    },
    'cafe-table'() {
      turned('foot', 'iron', 8, [[4, 0], [3.6, 0.8], [0.8, 1.6]]); turned('stem', 'iron', 6, [[0.7, 1.2], [0.6, 41]]); turned('top', 'cream', 10, [[7, 10.6], [7.4, 11.2], [7, 12]]);
      for (let i = 0; i < 8; i++) { const a = (k) => (k / 8) * Math.PI * 2, r = 14, e = (k) => [Math.cos(a(k)) * r, 33, Math.sin(a(k)) * r], d = (k) => [Math.cos(a(k)) * r * 1.01, 30.8, Math.sin(a(k)) * r * 1.01]; mesh('canopy ' + (i + 1), i % 2 ? 'cream' : 'red', [[0, 40.5, 0], e(i), e(i + 1), d(i), d(i + 1), [0, 39.6, 0]], [[0, 2, 1], [1, 2, 4, 3], [3, 4, 2, 1], [5, 1, 2]]); } turned('finial', 'brass', 6, [[0.8, 40.2], [1, 41.4], [0.2, 43]]);
      mirror((s, t) => { const x = s * 12; turned(`stool ${t}`, 'wood', 8, [[3.2, 6.6], [3.4, 7.2], [3.1, 7.9]], { x }); for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; loft(`stool leg ${t}${i}`, 'iron', [[3, 0, 0.45], [1.8, 6.8, 0.45]].map(([r, y, w]) => ring(5, y, w, w, x + Math.cos(a) * r, Math.sin(a) * r))); } turned(`cup ${t}`, 'blue', 7, [[0.8, 12], [1.1, 13.7]], { x: s * 3.6, z: 1 }); });
    },
    sofa() {
      slab('base', 'cloth', [-15, 2, -6], [15, 7, 6.6], 1); mirror((s, t) => { slab(`cushion ${t}`, 'clothHi', [Math.min(s * 0.3, s * 12), 6.6, -3.4], [Math.max(s * 0.3, s * 12), 10, 7.2], 1.2); slab(`back ${t}`, 'clothHi', [Math.min(s * 0.3, s * 12), 9, -5.6], [Math.max(s * 0.3, s * 12), 17.4, -2.2], 1.3, { rot: [-7, 0, 0], at: [0, 0, 0] }); slab(`arm ${t}`, 'cloth', [Math.min(s * 11.8, s * 16.4), 2, -6.4], [Math.max(s * 11.8, s * 16.4), 12.6, 7.4], 1.6); for (const z of [-4.6, 5.4]) turned(`foot ${t}`, 'woodLo', 6, [[0.7, 0], [1.1, 2.4]], { x: s * 13.6, z }); });
      slab('back frame', 'cloth', [-14.4, 6, -8], [14.4, 18, -5], 1.3); slab('pillow', 'brass', [-3, -3, -1.1], [3, 3, 1.1], 1, { at: [-8, 13, 0], rot: [-16, 12, 18] }); slab('pillow 2', 'cream', [-2.8, -2.8, -1], [2.8, 2.8, 1], 1, { at: [8.6, 12.8, 0], rot: [-16, -10, -14] });
    },
    bookshelf() {
      slab('back', 'woodLo', [-11, 0, -4], [11, 32, -3], 0.3); mirror((s, t) => slab(`side ${t}`, 'wood', [Math.min(s * 10.6, s * 12), 0, -4], [Math.max(s * 10.6, s * 12), 33, 4], 0.4)); for (const y of [1, 11, 21, 31.6]) slab('shelf ' + y, 'woodHi', [-11.4, y, -4], [11.4, y + 1.3, 4.2], 0.35);
      const cols = ['red', 'blue', 'leaf', 'brass', 'violet', 'cream', 'terracotta', 'blueLo', 'pink']; let k = 0; for (const y of [2.3, 12.3, 22.3]) { let x = -10; while (x < (y === 12.3 ? 3 : 8.5)) { const w = 1.3 + (k * 7 % 5) * 0.22, h = 5.6 + (k * 5 % 6) * 0.45; slab('book', cols[k % cols.length], [x, y, -2.4], [x + w, y + h, 2.6], 0.2); x += w + 0.12; k++; } }
      turned('globe foot', 'woodLo', 6, [[1.6, 12.3], [0.5, 13.4]], { x: 7 }); blob('globe', 'blue', [7, 16, 0], [2.6, 2.6, 2.6], 2, 0.02, 8); blob('land', 'leafHi', [7.8, 16.8, 1.3], [1.4, 1.2, 1.4], 5, 0.12, 6);
    },
  };
  P[id](); Canvas.updateAll(); return { meshes: Mesh.all.length, tris: Mesh.all.reduce((n, m) => n + Object.values(m.faces).reduce((a, f) => a + f.vertices.length - 2, 0), 0) };
};
window.KAIROS_PROPS = ['lion', 'sheep', 'blessing-box', 'street-lamp', 'bench', 'postbox', 'bin', 'planter', 'signpost', 'torch', 'round-tree', 'house-plant', 'market-stall', 'cafe-table', 'sofa', 'bookshelf'];
