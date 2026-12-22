/** What you are seen doing: a move, something in your hand, and for how long. Other players online see it too. */
export interface Doing { anim: string; prop?: string | null; until: number; from: number; bites?: boolean }
type G = { __kairosEmote?: Doing };
export function perform(anim: string, { prop = null, secs = 3 }: { prop?: string | null; secs?: number } = {}) {
  const at = performance.now(); (globalThis as G).__kairosEmote = { anim, prop, from: at, until: at + secs * 1000, bites: /eat|drink/.test(anim) };
  try { window.dispatchEvent(new CustomEvent("kairos-do", { detail: { a: anim, prop, secs: Math.min(12, secs) } })); } catch { /* tests */ }
}
export const doing = (): Doing | null => { const d = (globalThis as G).__kairosEmote; return d && d.until > performance.now() ? d : null; };
export const stopDoing = (anim?: string) => { const d = (globalThis as G).__kairosEmote; if (d && (!anim || d.anim === anim)) d.until = 0; };
const FOODS = ["burger", "sandwich", "apple", "loaf", "bowl", "pizza"];
export const someFood = (n = Math.random()) => FOODS[Math.floor(n * FOODS.length) % FOODS.length];
/** What buying or choosing something looks like. */
export const DOES: Record<string, [anim: string, prop: string | null, secs: number]> = {
  drink: ["drink", "can", 3.6], meal: ["eat", "sandwich", 5], coffee: ["drink", "cup", 4], medicine: ["drink", "bottle", 2.6], sleep: ["yawn", null, 3], hike: ["leap", null, 3],
  "plant-veg": ["plant", "trowel", 5], "grow-flowers": ["plant", "trowel", 5], graft: ["plant", "trowel", 5], "cook-breakfast": ["stir", "pan", 5], "cook-dinner": ["stir", "pan", 6], bake: ["stir", "mixing", 6], "secret-recipe": ["stir", "pan", 6],
  guitar: ["strum", "guitar", 7], violin: ["strum", "guitar", 7], "worship-team": ["strum", "guitar", 8], "write-song": ["strum", "guitar", 7], paint: ["paint", "brush", 6], pottery: ["stir", "mixing", 6], candles: ["stir", "mixing", 5],
  journal: ["read", "book", 5], article: ["type", null, 6], book: ["type", null, 7], "fish-river": ["fish", "rod", 8], "fish-lake": ["fish", "rod", 8], "fish-sea": ["fish", "rod", 8], jog: ["jog", null, 6], weights: ["lift", "dumbbell", 6], yoga: ["pray", null, 6], swim: ["swim", null, 6],
  "fix-plumbing": ["fix", "spanner", 5], upgrade: ["fix", "spanner", 5], "craft-furniture": ["fix", "hammer", 6], code: ["type", null, 6], "build-app": ["type", null, 7], "photo-walk": ["photo", "camera", 5], "photo-event": ["photo", "camera", 5],
};
export const act = (id: string) => { const d = DOES[id]; if (d) perform(d[0], { prop: d[1], secs: d[2] }); return !!d; };
