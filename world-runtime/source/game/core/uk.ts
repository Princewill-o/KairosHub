/**
 * The UK map: every Kharis branch city as a place you can visit, joined by trains,
 * coaches and Kairos Air. London is the existing city; KP2 London is Kharis Forest
 * (Spurgeon's College); every other branch gets its own town with a high street,
 * a station, a coach stop and its Kharis branch church you can walk into.
 */
import { BRANCHES } from "../../../../public/kharis-data.mjs";
import { townMap } from "./towns";
import { churchMap, type Portal, type Structure, type WorldMap } from "./world";

const TILE = 32;
export type TravelMode = "train" | "coach" | "flight";
export type UkCity = { id: string; name: string; x: number; y: number; airport?: boolean; intl?: boolean; region: string; colour: string; shops: string[] };

// x, y on a 300 × 480 map of Great Britain (longitude/latitude projected), plus the
// two international branches drawn in an inset.
export const UK_CITIES: UkCity[] = [
  { id: "london", name: "London", x: 220, y: 397, airport: true, region: "Greater London", colour: "#bba8df", shops: [] },
  { id: "kp2", name: "KP2 London", x: 212, y: 404, region: "South London", colour: "#83ad72", shops: [] },
  { id: "birmingham", name: "Birmingham", x: 154, y: 343, airport: true, region: "West Midlands", colour: "#c98a5a", shops: ["Bullring Market", "Balti House", "Canal Café"] },
  { id: "brighton", name: "Brighton", x: 220, y: 436, region: "East Sussex", colour: "#7cc3d6", shops: ["Pier Arcade", "Fish & Chips", "Lanes Books"] },
  { id: "bristol", name: "Bristol", x: 128, y: 400, airport: true, region: "South West", colour: "#d1795a", shops: ["Harbourside Deli", "Clifton Café", "Record Shop"] },
  { id: "chatham", name: "Chatham", x: 246, y: 405, region: "Kent", colour: "#8fa6c2", shops: ["Dockyard Café", "High Street Bakery", "Pharmacy"] },
  { id: "chelmsford", name: "Chelmsford", x: 244, y: 384, region: "Essex", colour: "#a6c27a", shops: ["Market Hall", "Coffee House", "Barber"] },
  { id: "coventry", name: "Coventry", x: 168, y: 347, region: "West Midlands", colour: "#b98fc9", shops: ["Cathedral Café", "Motor Museum Shop", "Bakery"] },
  { id: "croydon", name: "Croydon", x: 221, y: 411, region: "South London", colour: "#e0a34a", shops: ["Boxpark", "Caribbean Kitchen", "Phone Repairs"] },
  { id: "luton", name: "Luton", x: 208, y: 376, airport: true, region: "Bedfordshire", colour: "#d65f5f", shops: ["Hat Shop", "Mall Food Court", "Grocer"] },
  { id: "manchester", name: "Manchester", x: 141, y: 288, airport: true, region: "North West", colour: "#e05a5a", shops: ["Northern Quarter Café", "Curry Mile", "Vinyl Store"] },
  { id: "northampton", name: "Northampton", x: 190, y: 356, region: "Northamptonshire", colour: "#7a9bd6", shops: ["Shoe Maker", "Market Square Café", "Library"] },
  { id: "nottingham", name: "Nottingham", x: 182, y: 317, region: "East Midlands", colour: "#6fb08a", shops: ["Lace Market Café", "Castle Gifts", "Bookshop"] },
  { id: "orpington", name: "Orpington", x: 231, y: 412, region: "South East London", colour: "#c2b06f", shops: ["Walnuts Café", "Newsagent", "Florist"] },
  { id: "reading", name: "Reading", x: 189, y: 400, region: "Berkshire", colour: "#5f9fb8", shops: ["Oracle Café", "Riverside Deli", "Music Shop"] },
  { id: "accra", name: "Accra", x: 200, y: 512, airport: true, intl: true, region: "Ghana", colour: "#e8b23a", shops: ["Makola Market", "Jollof Kitchen", "Kente Weavers"] },
  { id: "freetown", name: "Freetown", x: 120, y: 512, airport: true, intl: true, region: "Sierra Leone", colour: "#3aa86b", shops: ["Big Market", "Cotton Tree Café", "Fabric Stall"] },
];
// Keep the city list in step with the Kharis branches.
if (UK_CITIES.length !== BRANCHES.length) console.warn("UK map and Kharis branches differ");

export const cityById = (id: string) => UK_CITIES.find((c) => c.id === id) ?? null;
/** The world map for a city. */
export const mapForCity = (id: string) => (id === "london" ? "city" : id === "kp2" ? "woodland" : `uk-${id}`);
/** Which city a map belongs to (for "you are here"). */
export function cityForMap(mapId: string): string {
  if (mapId.startsWith("uk-")) return mapId.slice(3);
  if (mapId.startsWith("branch-")) return mapId.slice(7);
  if (mapId === "woodland" || mapId === "church") return "kp2";
  return "london";
}
/** Rough real-world miles between two pins (the map is ~2.9 miles per unit). */
export function distanceMiles(a: UkCity, b: UkCity) {
  if (a.intl || b.intl) return a.id === b.id ? 0 : a.intl && b.intl ? 300 : 3200;
  return Math.max(4, Math.round(Math.hypot(a.x - b.x, a.y - b.y) * 2.9));
}
/** Which ways you can go, with fare (Grace / £) and journey time in minutes. */
export function travelOptions(from: string, to: string) {
  const a = cityById(from), b = cityById(to);
  if (!a || !b || a.id === b.id) return [];
  const miles = distanceMiles(a, b);
  const out: { mode: TravelMode; label: string; fare: number; minutes: number }[] = [];
  if (!a.intl && !b.intl) {
    out.push({ mode: "train", label: "Train", fare: Math.round(8 + miles * 0.22), minutes: Math.round(15 + miles * 0.75) });
    out.push({ mode: "coach", label: "Coach", fare: Math.round(4 + miles * 0.08), minutes: Math.round(20 + miles * 1.5) });
  }
  if ((a.airport || a.intl) && (b.airport || b.intl) && (a.intl || b.intl || miles > 90))
    out.push({ mode: "flight", label: "Kairos Air", fare: Math.round(a.intl || b.intl ? 420 : 60 + miles * 0.2), minutes: Math.round(a.intl || b.intl ? 390 : 55) });
  return out;
}

const blank = (cols: number, rows: number, ch: string) => Array.from({ length: rows }, () => Array.from({ length: cols }, () => ch));
const rect = (x: number, y: number, w = 1, h = 1) => ({ x: x * TILE, y: y * TILE, w: w * TILE, h: h * TILE });
const seeded = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0) / 4294967296); };

/** A branch town: high street, station, coach stop, park, homes and the Kharis branch church. */
export function ukCityMap(id: string): WorldMap | null {
  const c = cityById(id.replace(/^uk-/, ""));
  if (!c || c.id === "london" || c.id === "kp2") return null;
  return townMap(c);
}

/** Inside a branch church: the same sanctuary, with its own name and a way back out. */
export function branchChurchMap(id: string): WorldMap | null {
  const c = cityById(id.replace(/^branch-/, ""));
  if (!c || c.id === "london" || c.id === "kp2") return null;
  const m = churchMap();
  return { ...m, id: `branch-${c.id}`, name: `Kharis ${c.name}`, portals: [{ id: "branch-exit", rect: rect(12, 21, 2, 1), label: `Back out to ${c.name}`, to: { kind: "map", mapId: `uk-${c.id}`, label: c.name } }] };
}
/** Any church sanctuary map (main church, life branch, or a UK branch). */
export const isChurchMap = (id: string) => id === "church" || id === "branch" || id.startsWith("branch-");
