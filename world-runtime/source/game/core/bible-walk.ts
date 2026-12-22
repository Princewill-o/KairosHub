/**
 * The Bible Walk: a short acted scene for every one of the 1,189 chapters. The data
 * (public/bible-walk.json, built by scripts/build-walk.mjs) names a title, the key verses,
 * a setting and who leads. This file turns one row and the chapter's own words into a Film.
 * Verses are read by the narrator, word for word from the King James Version.
 */
import type { Act, Film, Rank, Role, Step, V3 } from "./film";
import type { Feature, FeatureKind, Land } from "./lands";
export type WalkRow = [title: string, verses: number[], scene: string, who: string];
export type WalkData = Record<string, WalkRow[]>;
export const WALK_KEY = "kairos-bible-walk-v1";
const f = (k: FeatureKind, x: number, y: number, o: Partial<Feature> = {}): Feature => ({ k, x, y, ...o });
const each = (k: FeatureKind, spots: [number, number][], o: Partial<Feature> = {}) => spots.map(([x, y]) => f(k, x, y, o));
const G: Land["pal"]["ground"] = ["#8fcf5f", "#82c354", "#9ad86c"], S: Land["pal"]["ground"] = ["#ecc987", "#e3bd78", "#f2d398"], T: Land["pal"]["ground"] = ["#e3d6bd", "#d8c9ac", "#ece1cb"], D: Land["pal"]["ground"] = ["#6a5a78", "#5f506c", "#766585"], W: Land["pal"]["ground"] = ["#c98f55", "#bd834b", "#d49b61"], C: Land["pal"]["ground"] = ["#fbf3e2", "#f3e6cc", "#fffaf0"], N: Land["pal"]["ground"] = ["#5f7f8a", "#56747f", "#698a95"];
interface Setting { g: Land["pal"]["ground"]; sky: string; far?: string; path?: string; edge?: string; mood?: Film["mood"]; f: Feature[]; water?: Land["water"]; paths?: boolean; people: string[]; n: number; pose?: string; beasts?: [string, number, number, string?][]; inside?: boolean; leadY?: number; style?: Land["style"]; snow?: boolean }
const VILLAGE = ["villager", "townswoman", "w:crowd-woman", "elder"], COURT = ["attendant", "noble", "official"], ARMY = ["soldier", "captain"], BAND = ["w:disciple", "w:crowd-woman", "villager"];
const homes = [f("house", 4, 1, { w: 5, h: 4, n: 0 }), f("house", 20, 0, { w: 5, h: 4, n: 1 }), f("house", 12, -2, { w: 5, h: 4, n: 2 })];
export const SETTINGS: Record<string, Setting> = {
  creation: { g: G, sky: "#8fdcf7", f: [...each("palm", [[6, 4], [23, 5]]), ...each("round", [[9, 2], [20, 2], [4, 9]]), f("round", 14, 1, { n: 2 })], water: [[21, 9, 8, 6]], people: [], n: 0, beasts: [["lion", 9, 8, "sit"], ["giraffe", 20.6, 6.4], ["sheep", 11.5, 6.6, "eat"], ["dove", 17, 8.4, "fly"], ["horse", 7, 11.4]] },
  garden: { g: G, sky: "#a5e6f5", f: [f("round", 14, 2, { n: 2 }), ...each("blossom", [[6, 4], [22, 5], [9, 1], [19, 1]]), ...each("vine", [[10, 6], [18, 7]])], water: [[2, 9, 6, 6]], people: [], n: 0, beasts: [["lamb", 18.6, 10.2, "eat"], ["lion", 11, 8, "sit"], ["dove", 13, 9, "fly"]] },
  ark: { g: G, sky: "#a9c3d9", mood: "cold", f: [f("ark", 5, -4, { w: 20, h: 9 }), ...each("pine", [[2, 6], [27, 6]])], people: VILLAGE, n: 6, beasts: [["giraffe", 9, 8.8], ["giraffe", 7.6, 9.6], ["lion", 20.6, 8.4], ["lion", 22, 9.4], ["sheep", 18.6, 7.8], ["camel", 11.4, 7.6], ["dove", 15, 7.5, "fly"]] },
  desert: { g: S, sky: "#ffdca6", far: "#d2a066", mood: "warm", f: [...each("rock", [[7, 5], [22, 4]], { n: 2 }), f("rock", 10, 3, { n: 1 }), f("palm", 24, 7), f("peak", 11, -7, { w: 9, h: 6, n: 1 })], people: ["w:slave", "villager", "townswoman"], n: 14, beasts: [["camel", 22, 9.6]] },
  tent: { g: S, sky: "#ffd9ae", far: "#cfa36c", mood: "warm", f: [...each("tent", [[7, 3], [19, 3], [13, 0], [3, 8], [24, 8]], { w: 3, h: 3 }), f("fire", 18, 9), f("olive", 26, 4)], people: VILLAGE, n: 8, beasts: [["goat", 9, 8.6, "eat"], ["camel", 23.4, 12]] },
  journey: { g: G, sky: "#a9def5", f: [...each("olive", [[6, 4], [23, 5], [9, 1]]), ...each("cypress", [[20, 2], [4, 9], [26, 10]]), f("rock", 20, 8), f("peak", 11, -8, { w: 9, h: 6, n: 1 })], paths: true, people: VILLAGE, n: 6, beasts: [["donkey", 17.6, 10.8, "walk"]] },
  mountain: { g: S, sky: "#ffc99a", far: "#b87c58", mood: "gold", f: [f("peak", 9, -7, { w: 12, h: 9 }), f("peak", 0, -4, { w: 8, h: 7 }), f("peak", 23, -4, { w: 8, h: 7 }), ...each("rock", [[9, 5], [21, 6]], { n: 2 })], people: ["villager", "townswoman", "w:slave"], n: 12 },
  river: { g: G, sky: "#9fe0f7", f: [...each("palm", [[5, 3], [25, 4], [9, 1]]), ...each("rock", [[11, 9], [20, 8]])], water: [[0, 4, 30, 4]], people: VILLAGE, n: 8, beasts: [["dove", 15, 7, "fly"]] },
  sea: { g: S, sky: "#8fd6f5", f: [f("boat", 6, 2), f("boat", 20, 1), ...each("rock", [[4, 8], [25, 8]], { n: 2 }), f("fire", 19, 10)], water: [[-4, -10, 40, 17]], people: BAND, n: 8 },
  ship: { g: N, sky: "#7f9cb8", mood: "cold", f: [f("deck", 9, 6, { w: 12, h: 8 })], water: [[-8, -14, 46, 44]], people: [], n: 0, leadY: 0.42 },
  storm: { g: N, sky: "#5f6d8f", far: "#4a5470", mood: "cold", f: [f("cloud", 6, 0, { n: 1 }), f("cloud", 21, 0, { n: 1 }), f("cloud", 13, -3, { n: 1 }), ...each("rock", [[7, 6], [22, 6]], { n: 2 })], people: VILLAGE, n: 6 },
  palace: { g: T, sky: "#c9a6d9", mood: "warm", inside: true, f: [f("backwall", 5, 1, { w: 20, h: 1, c: "#d9bfa0" }), f("throne", 14, 3), ...each("pillar", [[8, 4], [21, 4], [8, 9], [21, 9]])], people: COURT, n: 12 },
  temple: { g: T, sky: "#ffdfa6", mood: "gold", f: [f("temple", 8, -4, { w: 14, h: 8 }), f("altar", 11, 7), f("lampstand", 19, 7), ...each("pillar", [[5, 7], [24, 7]])], people: ["w:priest", "villager", "townswoman"], n: 12 },
  tabernacle: { g: S, sky: "#ffd9a6", mood: "gold", f: [f("tabernacle", 6, -5, { w: 18, h: 12 }), f("lampstand", 19, 7)], people: ["w:priest", "w:slave", "townswoman"], n: 10, beasts: [["lamb", 11.6, 9.6]] },
  battle: { g: G, sky: "#ffcf9f", mood: "gold", f: [...each("flag", [[8, 5], [21, 5]]), ...each("tent", [[4, 1], [23, 1]], { w: 3, h: 3 }), f("peak", 11, -8, { w: 9, h: 6, n: 1 })], people: ARMY, n: 26 },
  field: { g: ["#d9c04f", "#cdb447", "#e4cc5e"], sky: "#aee3f7", f: [...each("sheaf", [[7, 5], [11, 3], [19, 4], [23, 6], [5, 9], [25, 10]]), ...each("olive", [[3, 2], [26, 2]]), f("house", 13, -3, { w: 5, h: 4 })], people: ["farmhand", "reaper", "townswoman"], n: 8, beasts: [["sheep", 10.4, 9.6, "eat"], ["sheep", 19.6, 10.4, "eat"], ["lamb", 18.6, 9.2], ["ox", 23, 8.6]] },
  village: { g: G, sky: "#a9e0f7", f: [...homes, f("well", 19, 7), ...each("olive", [[3, 7], [26, 6]])], people: VILLAGE, n: 9, beasts: [["hen", 11, 9.4, "eat"], ["goat", 22.6, 10]] },
  city: { g: T, sky: "#bfe3f5", f: [f("arch", 12, 0, { w: 6, h: 3 }), f("house", 4, 1, { w: 5, h: 4, n: 0 }), f("house", 21, 1, { w: 5, h: 4, n: 1 }), f("stall", 6, 7), f("stall", 21, 7)], paths: true, people: [...VILLAGE, "official"], n: 16 },
  well: { g: S, sky: "#ffe0b0", mood: "warm", f: [f("well", 14, 6), ...each("palm", [[8, 4], [21, 4]]), f("house", 23, 0, { w: 5, h: 4 })], people: ["townswoman", "w:crowd-woman"], n: 5, beasts: [["camel", 20.6, 9.4], ["sheep", 10.4, 9], ["sheep", 9.4, 10.4, "eat"]] },
  hills: { g: G, sky: "#a9e0f7", f: [...each("olive", [[6, 4], [23, 4], [9, 1], [20, 0]]), ...each("rock", [[11, 6], [20, 7]]), f("peak", 11, -8, { w: 9, h: 6, n: 1 })], people: VILLAGE, n: 12, beasts: [["sheep", 8.6, 9, "eat"]] },
  night: { g: D, sky: "#232a55", far: "#38356b", mood: "night", f: [...each("olive", [[7, 4], [22, 4], [4, 8]]), f("fire", 18, 9), f("starfield", 15, 0)], people: [], n: 0, beasts: [["sheep", 10.6, 9.2, "sit"]] },
  cave: { g: D, sky: "#3a2f4a", far: "#4f4460", mood: "warm", inside: true, f: [f("cavern", 5, -1, { w: 20, h: 6 }), f("fire", 18, 8), ...each("rock", [[8, 7], [22, 8]], { n: 2 })], people: ARMY, n: 5 },
  prison: { g: D, sky: "#2f2842", mood: "cold", inside: true, f: [f("backwall", 6, 2, { w: 18, h: 1, c: "#7d7488" }), f("bars", 7, 4, { w: 16, h: 1 }), f("lampstand", 21, 8)], people: ["guard"], n: 2 },
  furnace: { g: T, sky: "#ff9a5a", mood: "warm", f: [f("furnace", 10, 1, { w: 10, h: 5 }), ...each("pillar", [[6, 5], [23, 5]])], people: ["guard", "official"], n: 10 },
  lions: { g: D, sky: "#3a2f4a", mood: "warm", inside: true, f: [f("cavern", 5, -1, { w: 20, h: 6 }), ...each("rock", [[8, 7], [22, 7]], { n: 2 })], people: [], n: 0, beasts: [["lion", 11.4, 8.6, "sit"], ["lion", 18.8, 8.4, "sit"], ["lion", 20, 11, "sit"], ["lion", 9.8, 11, "sit"]] },
  court: { g: T, sky: "#d9c9e8", mood: "warm", inside: true, f: [f("backwall", 5, 1, { w: 20, h: 1, c: "#c9b79c" }), f("throne", 14, 3), ...each("pillar", [[9, 4], [20, 4]])], people: ["official", "guard", "elder"], n: 14 },
  healing: { g: T, sky: "#b5e3f5", f: [...homes, f("bed", 17, 9), f("olive", 3, 8)], people: BAND, n: 16 },
  feast: { g: W, sky: "#7a4a3a", mood: "warm", inside: true, f: [f("backwall", 5, 2, { w: 20, h: 1, c: "#e2b98a" }), f("supper", 11, 7, { w: 8, h: 2 }), f("lampstand", 8, 5), f("lampstand", 21, 5)], people: ["w:disciple", "w:andrew", "w:crowd-woman"], n: 8 },
  birth: { g: G, sky: "#26305f", far: "#3a4a7a", mood: "night", f: [f("stable", 11, 2, { w: 8, h: 5 }), ...each("olive", [[5, 4], [24, 5]])], people: ["w:shepherd"], n: 3, beasts: [["donkey", 20.4, 7.4], ["ox", 9.6, 7.2], ["sheep", 19.4, 10.6, "sit"], ["lamb", 11, 10.4]] },
  cross: { g: D, sky: "#6b4a6b", far: "#4f3a5c", mood: "cold", f: [f("crosses", 11, -7, { w: 8, h: 5 }), ...each("rock", [[8, 5], [22, 5]], { n: 2 })], people: ["townswoman", "w:crowd-woman", "villager"], n: 8, pose: "sad" },
  tomb: { g: G, sky: "#ffd3a6", mood: "gold", f: [f("tomb", 10, 0, { w: 10, h: 6 }), ...each("blossom", [[6, 5], [23, 5]]), ...each("cypress", [[4, 3], [25, 2]])], people: [], n: 0, beasts: [["dove", 18, 9, "fly"]] },
  letter: { g: W, sky: "#5a4060", mood: "warm", inside: true, f: [f("backwall", 7, 3, { w: 16, h: 1, c: "#d9b48a" }), f("desk", 16, 8, { w: 3, h: 2 }), f("lampstand", 11, 6)], people: [], n: 0 },
  exile: { g: G, sky: "#c9b8e0", far: "#8a7fa8", mood: "cold", f: [...each("round", [[6, 3], [23, 3], [10, 1]]), f("arch", 13, -3, { w: 6, h: 3 })], water: [[0, 4, 30, 3]], people: ["w:slave", "townswoman", "elder"], n: 9, pose: "sad" },
  psalm: { g: G, sky: "#ffdca6", mood: "gold", f: [...each("olive", [[7, 4], [22, 5]]), ...each("blossom", [[10, 2], [20, 1]]), f("rock", 18, 9)], people: [], n: 0, beasts: [["sheep", 10.6, 9.4, "eat"], ["sheep", 20.4, 10.6, "sit"], ["lamb", 11.8, 11]] },
  vision: { g: C, sky: "#b9a6e8", far: "#d9c9f5", mood: "gold", f: [f("cloud", 7, 3), f("cloud", 21, 3), f("cloud", 14, -1), f("rainbow", 15, 0)], people: [], n: 0 },
  heaven: { g: C, sky: "#ffe6b0", far: "#fff3d6", mood: "gold", f: [f("cloud", 6, 4), f("cloud", 22, 4), f("rainbow", 15, 0), f("glory", 15, 2), ...each("pillar", [[8, 6], [21, 6]])], water: [[13, 3, 4, 4]], people: ["w:angel", "villager", "townswoman", "w:queen-sheba", "w:ninevite"], n: 26, pose: "worship" },
};
/** A setting drawn with the same builders as the lands. */
export function sceneLand(scene: string): Land { const q = SETTINGS[scene] ?? SETTINGS.hills; return { id: `scene-${scene}`, name: "", kind: "holy", region: "", line: "", colour: "#d9a441", style: q.style ?? "flat", pal: { ground: q.g, path: q.path ?? "#e2c490", edge: q.edge ?? "#b08f62", sky: q.sky, far: q.far ?? "#7fae6a", wall: ["#ecd9b0", "#e2c896", "#f2e4c4"], roof: ["#c9a566", "#b8683f", "#d0b27c"], water: "#3fa7cf" }, animals: [], features: q.f, water: q.water, people: [], inside: !!q.inside }; }
export function sceneTiles(scene: string): string[] { const q = SETTINGS[scene] ?? SETTINGS.hills; return Array.from({ length: 20 }, (_, y) => Array.from({ length: 30 }, (_, x) => ((q.water ?? []).some(([a, b, w, h]) => x >= a && x < a + w && y >= b && y < b + h) ? "w" : q.paths && Math.abs(x - 14.5) < 2 ? "_" : "g")).join("")); }

/** Lead names used in the data, and the costume each one wears. */
const LEADS: Record<string, string> = { elder: "elder", hebrew: "w:slave", isaac: "w:isaac-man", samuel: "w:samuel-old", eli: "w:eli", saul: "saul", david: "david-older", "joseph-nt": "w:joseph-nazareth", baptist: "w:john-baptist", wise: "w:magus", "mary-m": "w:mary-magdalene", beloved: "w:john-old", soldier: "soldier", esther: "esther", haman: "haman", mordecai: "mordecai", ruth: "ruth", naomi: "naomi", daniel: "daniel" };
export const leadOf = (who: string, scene = "", ref = "") => who === "david" && ref < "1SA 31" && /^1SA/.test(ref) ? "david" : who === "john" ? "w:john-disciple" : who === "joseph" && /palace|prison/.test(scene) ? "w:joseph-egypt" : LEADS[who] ?? `w:${who}`;
const BESIDE: Record<string, string[]> = { "w:jesus": ["w:peter", "w:john-disciple"], "w:moses": ["w:aaron", "w:joshua"], "w:paul": ["w:silas", "w:lydia"], "w:peter": ["w:john-disciple", "w:andrew"], "w:mary": ["w:joseph-nazareth"], "w:joseph-nazareth": ["w:mary"], "w:adam": ["w:eve"], "w:noah": ["w:noah-wife"], "w:abraham": ["w:sarah"], "w:sarah": ["w:abraham"], "w:cain": ["w:abel"], "w:magus": ["w:magus2", "w:mary"], ruth: ["naomi", "boaz"], naomi: ["ruth", "boaz"], esther: ["mordecai", "attendant"], "w:elijah": ["w:elisha"], "w:joshua": ["w:caleb"], david: ["w:jonathan"], "w:mary-magdalene": ["w:angel"], "w:nehemiah": ["w:builder-woman", "w:ezra"], "w:jacob": ["w:rachel"], daniel: ["official"] };
const ALONE = new Set(["night", "cave", "psalm", "vision", "prison", "letter", "lions"]);
const SOLO = new Set(["w:job"]);
/** What the words suggest people should be doing. */
const MOVES: [RegExp, string, string][] = [
  [/\b(pray|prayed|prayer|supplication|cried unto|besought|bowed|kneel)/i, "pray", "pray"], [/\b(praise|worship|sing|sang|glory|hallelujah|bless|magnify|exalt)/i, "worship", "worship"], [/\b(rejoic|joy|glad|shout|merry|laugh)/i, "cheer", "cheer"], [/\b(wept|weep|tears|mourn|sorrow|grief|lament|forsaken)/i, "sad", "sad"], [/\b(afraid|fear not|feared|tremble|terror|dread)/i, "dread", "dread"], [/\b(wrath|angry|anger|woe|smite|smote|sword|battle|fight|fought)/i, "angry", "cheer"], [/\b(eat|bread|drink|supper|feast)/i, "give", "idle"], [/\b(gave|give|offer|gift|brought)/i, "give", "idle"], [/\b(behold|look|see|saw|lift up)/i, "point", "idle"], [/\b(wise|wisdom|know|understand|remember|consider)/i, "think", "idle"], [/\b(said|say|saith|spake|speak|preach|teach|taught|call)/i, "preach", "idle"], [/\b(go|went|walk|follow|came|come|arise)/i, "walkin", "wave"],
];
export const movesFor = (text: string): [string, string] => { const m = MOVES.find(([r]) => r.test(text)); return m ? [m[1], m[2]] : ["talk", "idle"]; };
export const REFLECT = ["What does this chapter show you about God?", "Is there a promise here to hold on to today?", "Is there something here to do, or to stop doing?", "Who could you tell about this chapter?", "Which words stayed with you? Say them again slowly.", "Talk to God about what you just heard."];
const sum = (s: string) => [...s].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
/** Long verses are read up to a natural pause, so a scene stays short. The whole chapter is one tap away. */
export function trim(text: string, max = 210) { const t = text.replace(/\s+/g, " ").replace(/^[“"]/, "").trim(); if (t.length <= max) return t; const cut = t.slice(0, max), at = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("; "), cut.lastIndexOf(": "), cut.lastIndexOf("? ")); const e = at > 70 ? at + 1 : cut.lastIndexOf(", ") > 70 ? cut.lastIndexOf(", ") : cut.lastIndexOf(" "); return t.slice(0, e).replace(/[;:,]$/, "") + " …"; }

export function walkFilm(book: { id: string; name: string }, chapter: number, row: WalkRow, text: string[]): Film {
  const [title, verses, scene, who] = row, q = SETTINGS[scene] ?? SETTINGS.hills, ref = `${book.id} ${chapter}`, seed = sum(ref), lead = leadOf(who, scene, ref), y = q.leadY ?? 0, side = seed % 2 ? 1 : -1, lx = 15 - side * 0.5, lz = scene === "feast" ? 9.4 : 10.4;
  const pals = ALONE.has(scene) || SOLO.has(lead) ? [] : (BESIDE[lead] ?? (q.n ? [q.people[seed % q.people.length]] : [])).filter((p) => p !== lead).slice(0, 2);
  const cast: Role[] = [{ id: "lead", who: lead, at: scene === "letter" ? [15.2, 9.4] : [lx, lz], face: [lx, 18], pose: scene === "letter" ? "read" : "idle", y }, ...pals.map((p, i): Role => ({ id: `p${i}`, who: p, at: [lx + (i ? -1 : 1) * side * 1.6, lz + 0.3 + i * 0.25], face: "lead", pose: "idle", y }))];
  if (scene === "healing") cast.push({ id: "ill", who: "w:hurt-man", at: [lx + side * 1.5, lz + 1.2], face: "lead", pose: "sit" });
  if (scene === "ship") for (const [i, x] of [11.6, 18.6].entries()) cast.push({ id: `s${i}`, who: "w:sailor", at: [x, 9 + i], face: "lead", pose: "dread", y });
  (q.beasts ?? []).forEach(([k, x, z, pose], i) => { if (Math.hypot(x - lx, z - lz) > 1.7) cast.push({ id: `b${i}`, who: `animal:${k}`, at: [x, z], face: [15, 13], pose: pose ?? "idle", y: k === "dove" ? 2.6 : 0 }); });
  const ranks: Rank[] = []; if (q.n) { const army = scene === "battle", split = q.n > 9; const at = (id: string, n: number, area: Rank["area"]): Rank => ({ id, who: q.people.slice(0, 3), n, area, face: [15, 11], pose: q.pose ?? "idle", rows: army }); if (scene === "feast") ranks.push(at("crowd", 7, [11.6, 6.4, 18.4, 6.6])); else if (split) ranks.push(at("crowd", Math.ceil(q.n / 2), [6.4, 7, 11, 12.4]), at("crowd2", Math.floor(q.n / 2), [19, 7, 23.6, 12.4])); else ranks.push(at("crowd", q.n, seed % 2 ? [7, 7.4, 11.4, 11] : [18.6, 7.4, 23, 11])); }
  const close = Object.assign([[lx + side * 1.2, 1.3 + y, lz + 2.7], [lx, 0.9 + y, lz]] as [V3, V3]), front: Step["front"] = [side, 2.7, 0.98 + y];
  const cams: Step[] = [
    { cam: [[lx + side * 3.4, 1.9 + y, lz + 4.6], [lx, 0.95 + y, lz - 0.4]], to: [[lx + side * 1.6, 1.6 + y, lz + 4], [lx, 0.98 + y, lz - 0.4]] },
    { cam: close, front },
    { cam: [[lx - side * 5, 2.5 + y, lz + 5.4], [lx + side * 0.6, 0.9 + y, lz - 1]], to: [[lx - side * 2.6, 2.1 + y, lz + 5.6], [lx, 0.9 + y, lz - 1]] },
    { cam: [[lx + side * 0.6, 0.7 + y, lz + 4.2], [lx, 1.2 + y, lz - 1]], to: [[lx, 0.85 + y, lz + 3.4], [lx, 1.15 + y, lz - 1]] },
  ];
  const steps: Step[] = [{ say: ["narrator", `${book.name === "Psalms" ? "Psalm" : book.name} ${chapter}. ${title}${/[?.!]$/.test(title) ? "" : "."}`], cam: [[15 + side * 6, 5.4, 22], [15, 1.4, 7]], to: [[15 + side * 3, 3.2, 17.6], [15, 1.1, 8.4]], label: ref, hold: 3.6 }];
  verses.forEach((v, i) => {
    const words = trim(text[v - 1] ?? ""), [mine, theirs] = movesFor(words), acts: Act[] = [], start: [number, number] = [lx, lz + (i % 2 ? 0.5 : 0)]; const still = scene === "letter" || scene === "feast" || scene === "ship";
    if (still) acts.push({ who: "lead", play: scene === "letter" && i % 2 === 0 ? "read" : mine === "walkin" ? "talk" : mine }); else acts.push({ who: "lead", to: start, then: mine === "walkin" ? "wave" : mine, face: [lx, 18] });
    pals.forEach((_, k) => acts.push({ who: `p${k}`, play: mine === "preach" || mine === "talk" ? (k ? "think" : "idle") : theirs === "idle" ? "think" : theirs, face: "lead", wait: 0.4 + k * 0.3 })); if (scene === "healing" && /\b(heal|whole|arise|rise|clean|see|loosed|walk)/i.test(words)) acts.push({ who: "ill", play: "cheer", wait: 1.6 });
    if (theirs !== "idle" && scene !== "cross") ranks.forEach((r, k) => acts.push({ who: r.id, play: theirs, wait: 0.7 + k * 0.4 }));
    const fx: Step["fx"] = []; if (/\b(light|glory|shine|star|heaven)/i.test(words) && !cams[(i + seed) % cams.length].front) fx.push({ kind: "light", at: [lx, 0, lz] }); if (/\b(rain|storm|flood|tempest)/i.test(words) || ((scene === "storm" || scene === "ship") && i === 0)) fx.push({ kind: "rain", at: [15, 0, 11] }); if (/\b(earthquake|thunder|shook|fell down flat)/i.test(words)) fx.push({ kind: "shake", wait: 0.5 }); if (/\b(love|loved|loveth)/i.test(words)) fx.push({ kind: "hearts", at: [lx, 1.6 + y, lz], wait: 0.6 });
    steps.push({ ...cams[(i + seed) % cams.length], say: ["narrator", words], label: `${book.name} ${chapter}:${v}`, acts, fx });
  });
  if (ref === "GEN 1") { // Nobody is there until the verse that says so.
    const people = ["lead", ...pals.map((_, k) => `p${k}`)], first = verses.indexOf(27) + 1; cast.forEach((c) => { if (people.includes(c.id)) c.y = -9; });
    steps.forEach((x, i) => { if (i < first) { x.acts = []; x.front = undefined; x.cam = [[15 + side * (4 - i * 3), 3 + i, 18], [15, 1.6, 5]]; x.to = [[15 - side * 2, 2.4 + i * 0.5, 15.5], [15, 1.4, 5]]; } else if (i === first) x.acts = [...people.map((w) => ({ who: w, y: 0 })), ...(x.acts ?? [])]; });
  }
  steps.push({ say: ["narrator", REFLECT[seed % REFLECT.length]], cam: [[15 - side * 3, 2.6, 17], [15, 1.1, 9]], to: [[15 - side * 5.4, 5, 21], [15, 1.3, 8]], label: "Before you go on", hold: 4 });
  return { id: `walk-${book.id}-${chapter}`, title, ref: `${book.name} ${chapter}`, place: "walk", scene, mood: q.mood, cast, ranks, steps };
}

/** Books whose scenes have a recorded reader in the game files. The rest use the device's own voice. */
export const RECORDED = ["GEN", "JHN"];

// ── Progress ──
export interface WalkProgress { seen: Record<string, number[]>; last?: { book: string; chapter: number } }
export const readWalk = (raw: string | null): WalkProgress => { try { const p = JSON.parse(raw || "{}"); return { seen: p && typeof p.seen === "object" && p.seen ? p.seen : {}, last: p?.last }; } catch { return { seen: {} }; } };
export const markWalked = (p: WalkProgress, book: string, chapter: number): WalkProgress => ({ seen: { ...p.seen, [book]: [...new Set([...(p.seen[book] ?? []), chapter])].sort((a, b) => a - b) }, last: { book, chapter } });
export const walked = (p: WalkProgress) => Object.values(p.seen).reduce((n, l) => n + l.length, 0);
/** The chapter after this one, across the end of a book. Null after Revelation 22. */
export function nextChapter(books: { id: string; chapters: number }[], book: string, chapter: number) { const i = books.findIndex((b) => b.id === book); if (i < 0) return { book: books[0].id, chapter: 1 }; if (chapter < books[i].chapters) return { book, chapter: chapter + 1 }; return books[i + 1] ? { book: books[i + 1].id, chapter: 1 } : null; }
