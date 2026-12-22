/**
 * Towns, drawn with the same low-poly builders as the countries. Four street plans, a house
 * style and a landmark for each town, so no two arrive looking the same. Also the holy
 * corners: chapels, prayer gardens and scripture stones tucked into maps that already exist.
 */
import { footprint, landTiles, type Feature, type FeatureKind, type HouseStyle, type Land, type Palette } from "./lands";
import { SOLID, type Portal, type WorldMap } from "./world";
const TILE = 32, COLS = 46, ROWS = 38;
const f = (k: FeatureKind, x: number, y: number, o: Partial<Feature> = {}): Feature => ({ k, x, y, ...o });
const many = (k: FeatureKind, spots: [number, number][], o: Partial<Feature> = {}) => spots.map(([x, y]) => f(k, x, y, o));
const px = (x: number, y: number, w = 1, h = 1) => ({ x: x * TILE, y: y * TILE, w: w * TILE, h: h * TILE });
type Slot = [x: number, y: number];
interface Plan { church: Slot; station: Slot; shops: Slot[]; homes: Slot[]; mark: Slot; garden: Slot; paths: [number, number, number, number][]; water?: [number, number, number, number][]; trees: Slot[]; stones: Slot[]; coach: Slot }
const PLANS: Record<"square" | "river" | "coast" | "green", Plan> = {
  square: { church: [18, 3], station: [3, 14], shops: [[33, 6], [39, 6], [33, 14]], homes: [[3, 4], [10, 4], [3, 25], [10, 25], [32, 25], [39, 25]], mark: [19, 16], garden: [18, 28], paths: [[2, 21, 42, 3], [22, 10, 3, 26], [31, 11, 13, 2], [14, 13, 18, 11], [2, 30, 14, 2], [31, 30, 13, 2]], trees: [[16, 5], [30, 5], [15, 11], [31, 20], [2, 34], [8, 34], [14, 34], [31, 34], [38, 34], [43, 34], [40, 15], [42, 17]], stones: [[16, 14], [29, 14]], coach: [14, 20] },
  river: { church: [28, 3], station: [4, 4], shops: [[17, 4], [18, 26], [24, 26]], homes: [[3, 24], [10, 24], [32, 25], [39, 25], [3, 31], [39, 31]], mark: [18, 10], garden: [31, 12], paths: [[2, 11, 42, 2], [2, 22, 42, 2], [13, 11, 3, 25], [29, 11, 3, 25], [2, 29, 42, 2]], water: [[1, 17, 44, 4]], trees: [[2, 14], [7, 14], [18, 14], [25, 14], [40, 14], [43, 14], [18, 34], [24, 34], [34, 34], [10, 34]], stones: [[8, 13], [26, 24]], coach: [10, 10] },
  coast: { church: [4, 3], station: [33, 4], shops: [[5, 18], [12, 18], [19, 18]], homes: [[18, 4], [24, 4], [33, 12], [39, 12], [18, 11], [25, 11]], mark: [30, 18], garden: [5, 12], paths: [[2, 16, 42, 2], [2, 23, 42, 4], [16, 9, 2, 16], [31, 9, 2, 16], [20, 26, 6, 11]], water: [[1, 28, 44, 9]], trees: [[2, 11], [14, 11], [2, 20], [27, 20], [42, 20], [10, 27], [15, 27], [30, 27], [36, 27], [42, 27]], stones: [[17, 27], [28, 27]], coach: [40, 10] },
  green: { church: [18, 12], station: [4, 28], shops: [[3, 5], [9, 5], [15, 4]], homes: [[25, 4], [32, 5], [38, 8], [38, 15], [3, 13], [36, 27]], mark: [21, 28], garden: [27, 20], paths: [[2, 10, 42, 2], [10, 10, 3, 24], [34, 10, 3, 16], [10, 24, 27, 2], [22, 19, 3, 17], [2, 34, 42, 2]], trees: [[14, 13], [15, 17], [14, 21], [31, 13], [32, 17], [30, 26], [2, 20], [6, 22], [42, 22], [42, 33], [17, 30], [31, 31]], stones: [[17, 22], [26, 22]], coach: [14, 32] },
};
interface Look { plan: keyof typeof PLANS; style: HouseStyle; wall: string[]; roof: string[]; tree: FeatureKind; mark: (x: number, y: number) => Feature[] }
const wheel = (x: number, y: number) => [f("wheel", x + 1, y + 1, { w: 6, h: 2 })], fountain = (x: number, y: number) => [f("well", x + 3, y + 2, { c: "fountain" })], towers = (n: number) => (x: number, y: number) => [f("tower", x, y, { w: 4, h: 4, n }), f("tower", x + 5, y, { w: 3, h: 3, n: n * 0.7 })];
const LOOKS: Record<string, Look> = {
  birmingham: { plan: "river", style: "brick", wall: ["#c96a4f", "#a8553f", "#d98f66"], roof: ["#5a4a5f"], tree: "round", mark: towers(8) },
  brighton: { plan: "coast", style: "terracotta", wall: ["#fff1d6", "#f7c9b8", "#bfe3e6"], roof: ["#5f7f9c", "#c4683f"], tree: "palm", mark: wheel },
  bristol: { plan: "river", style: "beach", wall: ["#f2674a", "#3fa8c9", "#f7c948", "#7fc96b", "#d96aa0"], roof: ["#5a4a5f", "#8a4b2f"], tree: "round", mark: (x, y) => [f("bell", x + 2, y)] },
  chatham: { plan: "coast", style: "brick", wall: ["#b8705a", "#9c5f4f"], roof: ["#4a5570"], tree: "pine", mark: (x, y) => [f("bell", x + 1, y), f("flag", x + 6, y + 1)] },
  chelmsford: { plan: "green", style: "terracotta", wall: ["#fbeed0", "#e6d3a6"], roof: ["#a8553f"], tree: "round", mark: fountain },
  coventry: { plan: "square", style: "terracotta", wall: ["#d98f66", "#e6b48a"], roof: ["#7a4a3a"], tree: "round", mark: (x, y) => [f("bell", x + 1, y), f("bell", x + 5, y)] },
  croydon: { plan: "square", style: "brick", wall: ["#8fa6c2", "#b8a9d0", "#d9b48f"], roof: ["#3a3548"], tree: "round", mark: towers(11) },
  luton: { plan: "green", style: "brick", wall: ["#d98060", "#c9674a"], roof: ["#5a4a5f"], tree: "round", mark: (x, y) => [f("arch", x, y, { w: 6, h: 3 })] },
  manchester: { plan: "square", style: "brick", wall: ["#b04f3f", "#93403a", "#c96a4f"], roof: ["#2f3548"], tree: "round", mark: towers(10) },
  northampton: { plan: "green", style: "cabin", wall: ["#a8683f", "#8f5636"], roof: ["#5a3f3a"], tree: "pine", mark: fountain },
  nottingham: { plan: "green", style: "terracotta", wall: ["#d9a56a", "#c98a55"], roof: ["#4f6f5a"], tree: "round", mark: (x, y) => [f("arch", x, y, { w: 6, h: 3 }), f("flag", x + 7, y + 1)] },
  orpington: { plan: "square", style: "cabin", wall: ["#e6d3a6", "#d9bf8a"], roof: ["#a8553f"], tree: "blossom", mark: fountain },
  reading: { plan: "river", style: "terracotta", wall: ["#e6a88a", "#f2d0a6"], roof: ["#5a5f7a"], tree: "blossom", mark: fountain },
  accra: { plan: "coast", style: "tin", wall: ["#f7d77a", "#e98a4a", "#6fb58a", "#f4e3c0"], roof: ["#8a4b2f", "#5a7f8c", "#b8452f"], tree: "palm", mark: (x, y) => [f("arch", x, y, { w: 6, h: 3 })] },
  freetown: { plan: "river", style: "tin", wall: ["#6fc48a", "#f2b04a", "#4fa8b5"], roof: ["#b8452f", "#3f7f8c"], tree: "palm", mark: (x, y) => [f("round", x + 3, y + 1, { n: 2 }), f("bench", x + 1, y + 2)] },
};
const VERSES: [string, string][] = [["PSA 122", "Let us go to God's house"], ["MAT 5", "The light of the world"], ["ROM 10", "How shall they hear?"], ["ISA 40", "Comfort ye my people"], ["PHP 4", "Rejoice always"], ["JHN 3", "For God so loved"], ["PRO 3", "Trust in the Lord"], ["GAL 6", "Do not be weary"], ["PSA 121", "My help comes from the Lord"], ["COL 3", "Set your mind above"], ["HEB 13", "The same for ever"], ["1CO 13", "Love never fails"], ["LUK 15", "The lost son comes home"], ["ACT 2", "Pentecost"], ["REV 21", "All things new"]];
const garden = (x: number, y: number): Feature[] => [f("crosses", x + 1, y, { w: 7, h: 4 }), ...many("bench", [[x, y + 3], [x + 8, y + 3]]), ...many("blossom", [[x, y + 1], [x + 9, y + 1]])];

export function townMap(c: { id: string; name: string; region: string; colour: string; intl?: boolean; shops: string[] }): WorldMap {
  const look = LOOKS[c.id] ?? LOOKS.reading, P = PLANS[look.plan], seed = Object.keys(LOOKS).indexOf(c.id), warm = !!c.intl, ground: Palette["ground"] = warm ? ["#e0b274", "#d6a566", "#ebc088"] : seed % 3 === 1 ? ["#8cc866", "#7fbb5a", "#98d273"] : ["#94cc5c", "#86c052", "#a2d76b"];
  const [ch, st, mk] = [P.church, P.station, P.mark], v = (i: number) => VERSES[(seed * 2 + i) % VERSES.length];
  const features: Feature[] = [
    f("church", ch[0], ch[1], { w: 11, h: 7, label: `Kharis ${c.name}` }), f("station", st[0], st[1], { w: 10, h: 5, label: c.intl ? `${c.name} Airport` : `${c.name} Station` }),
    ...c.shops.map((label, i) => f("house", P.shops[i][0], P.shops[i][1], { w: 5, h: 4, n: i, label, c: "shop" })), ...P.homes.map(([x, y], i) => f("house", x, y, { w: 5, h: 4, n: i + seed })),
    ...look.mark(mk[0], mk[1]), ...garden(P.garden[0], P.garden[1]), ...P.trees.map(([x, y], i) => f(i % 4 === 3 ? "round" : look.tree, x, y)),
    ...P.stones.map(([x, y], i) => f("stone", x, y, { ref: v(i)[0], label: v(i)[1] })), ...(P.water ? many("boat", look.plan === "coast" ? [[6, 31], [34, 32]] : [[5, 17], [21, 17], [36, 17]]) : []),
    f("lamp", ch[0] - 1, ch[1] + 7), f("lamp", ch[0] + 11, ch[1] + 7), f("bench", st[0] + 1, st[1] + 5), f("lamp", st[0] + 9, st[1] + 5),
  ];
  const land: Land = { id: `uk-${c.id}`, name: c.name, kind: "town", region: c.region, line: "", colour: c.colour, style: look.style, pal: { ground, path: warm ? "#f0d2a0" : "#d6cfc4", edge: warm ? "#b9793f" : "#a49c94", sky: "#a5dcf5", far: warm ? "#a8a058" : "#7fb069", wall: look.wall, roof: look.roof, water: "#3f9fc9" }, animals: warm ? ["goat", "hen", "dog"] : ["pigeon", "pigeon", "pigeon", "dog", "cat", "squirrel"], features, water: P.water, paths: [...P.paths, [ch[0] + 4, ch[1] + 7, 3, 4], [st[0] + 3, st[1] + 5, 4, 3]], people: [] };
  const tiles: string[][] = landTiles(land, COLS, ROWS, false), door = ch[0] + 4, to = (mode: "train" | "flight" | "coach") => ({ kind: "uk" as const, from: c.id, mode });
  const portals: Portal[] = [
    { id: `branch-door-${c.id}`, rect: px(door, ch[1] + 7, 3, 1), label: `Kharis ${c.name} · go inside`, to: { kind: "map", mapId: `branch-${c.id}`, label: `Kharis ${c.name}` } },
    { id: `travel-${c.id}`, rect: px(st[0] + 3, st[1] + 5, 4, 1), label: c.intl ? "Kairos Air · fly to the UK" : `${c.name} Station · trains across the UK`, to: to(c.intl ? "flight" : "train") },
    ...features.flatMap((q, i): Portal[] => (q.k === "stone" ? [{ id: `walk-${i}`, rect: px(q.x - 1, q.y, 3, 2), label: `${q.label} · walk through the chapter`, to: { kind: "walk", ref: q.ref! } }] : [])),
    { id: "pray-garden", rect: px(P.garden[0] + 2, P.garden[1] + 4, 5, 1), label: "Prayer garden · stop and pray", to: { kind: "pray" } },
  ];
  if (!c.intl) { const [x, y] = P.coach; for (let j = y; j < y + 2; j++) for (let i = x; i < x + 3; i++) tiles[j][i] = "_"; portals.push({ id: `coach-${c.id}`, rect: px(x, y, 3, 1), label: "Coach stop · coaches across the UK", to: to("coach") }); }
  return { id: `uk-${c.id}`, land, kind: "campus", name: c.intl ? `${c.name}, ${c.region}` : `${c.name} · ${c.region}`, accent: c.colour, cols: COLS, rows: ROWS, width: COLS * TILE, height: ROWS * TILE, tiles: tiles.map((r) => r.join("")), structures: [], portals, rooms: [], look: look.plan === "coast" ? Math.PI : look.plan === "green" ? -Math.PI / 5 : 0.25, spawn: { x: (st[0] + 5) * TILE, y: (st[1] + 7) * TILE } };
}

/** Adds chapels, prayer gardens and scripture stones to open grass on an existing map, never on a path, a door or a building. */
export function withHolyCorners(map: WorldMap, plan: { chapels: number; gardens: number; stones: number; ok?: string }): WorldMap {
  if (map.corners) return map; const t = map.tiles.map((r) => [...r]), ok = plan.ok ?? "g", corners: Feature[] = [], portals: Portal[] = [], taken = (x: number, y: number, w: number, h: number) => map.portals.some((p) => p.rect.x < (x + w + 1) * TILE && p.rect.x + p.rect.w > (x - 1) * TILE && p.rect.y < (y + h + 1) * TILE && p.rect.y + p.rect.h > (y - 1) * TILE) || map.structures.some((q) => q.x < x + w && q.x + q.w > x && q.y < y + h && q.y + q.h > y);
  // Only where somebody walking from the arrival point can get to.
  const near = new Set<string>(), queue: [number, number][] = [[Math.floor(map.spawn.x / TILE), Math.floor(map.spawn.y / TILE)]]; while (queue.length) { const [x, y] = queue.pop()!, k = `${x},${y}`; if (near.has(k) || !t[y]?.[x] || SOLID.has(t[y][x])) continue; near.add(k); queue.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]); }
  const free = (x: number, y: number, w: number, h: number) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (!t[j]?.[i] || !ok.includes(t[j][i]) || !near.has(`${i},${j}`)) return false; return !taken(x, y, w, h) && Math.hypot(x + w / 2 - map.spawn.x / TILE, y + h / 2 - map.spawn.y / TILE) > 6 && corners.every((c) => Math.hypot(c.x - x, c.y - y) > 12); };
  /** The best spot is open, and beside somewhere people can walk. */
  const find = (w: number, h: number, k: number) => { const all: [number, number][] = []; for (let y = 2; y < map.rows - h - 2; y++) for (let x = 2; x < map.cols - w - 2; x++) if (free(x, y, w, h)) all.push([x, y]); return all.length ? all[Math.floor((((k * 0.618) % 1) + 0) * all.length)] : null; };
  const put = (q: Feature) => { corners.push(q); const b = footprint(q); for (let j = b.y; j < b.y + b.h; j++) for (let i = b.x; i < b.x + b.w; i++) t[j][i] = "X"; };
  for (let i = 0; i < plan.chapels; i++) { const at = find(6, 7, i + 1); if (!at) break; put(f("chapel", at[0], at[1], { w: 6, h: 6, label: ["Chapel of Hope", "Lighthouse Chapel", "Open Door Chapel"][i % 3] })); portals.push({ id: `pray-chapel-${i}`, rect: px(at[0] + 1, at[1] + 6, 4, 1), label: "Chapel · stop and pray", to: { kind: "pray" } }); }
  for (let i = 0; i < plan.gardens; i++) { const at = find(8, 6, i + 1.4); if (!at) break; put(f("crosses", at[0] + 1, at[1], { w: 6, h: 4 })); corners.push(f("bench", at[0] + 1, at[1] + 4), f("bench", at[0] + 6, at[1] + 4)); portals.push({ id: `pray-garden-${i}`, rect: px(at[0] + 2, at[1] + 4, 4, 2), label: "Prayer garden · stop and pray", to: { kind: "pray" } }); }
  for (let i = 0; i < plan.stones; i++) { const at = find(3, 3, i + 1.8); if (!at) break; const [ref, label] = VERSES[(i + map.cols) % VERSES.length]; put(f("stone", at[0] + 1, at[1] + 1, { ref, label })); portals.push({ id: `walk-stone-${i}`, rect: px(at[0], at[1] + 1, 3, 2), label: `${label} · walk through the chapter`, to: { kind: "walk", ref } }); }
  return { ...map, corners, tiles: t.map((r) => r.join("")), portals: [...map.portals, ...portals] };
}
