/** Animals that live in the open world: dogs, cats, pigeons, squirrels and ducks, wandering on free ground near you. */
import * as THREE from "three";
import { blocked, TILE, type WorldMap } from "@/game/core/world";
import { animal, type Animal, type AnimalKind } from "../animals3d";

const rnd = (i: number) => { const x = Math.sin(i * 91.7 + 3.1) * 43758.5453; return x - Math.floor(x); };
/** Free tiles with free neighbours, close enough to walk between. Pure, so it can be tested. */
export function openTiles(map: Pick<WorldMap, "cols" | "rows" | "portals">, free: (x: number, y: number) => boolean, near: { x: number; y: number }, reach = 24) {
  const out: [number, number][] = []; for (let y = Math.max(1, near.y - reach); y < Math.min(map.rows - 1, near.y + reach); y++) for (let x = Math.max(1, near.x - reach); x < Math.min(map.cols - 1, near.x + reach); x++) { let ok = true; for (let dy = -1; ok && dy <= 1; dy++) for (let dx = -1; ok && dx <= 1; dx++) ok = free(x + dx, y + dy); if (ok && !map.portals.some((p) => Math.hypot(p.x - x, p.y - y) < 3)) out.push([x, y]); } return out;
}
const SET: Record<"few" | "many", AnimalKind[]> = { few: ["dog", "pigeon", "pigeon", "cat", "squirrel"], many: ["dog", "cat", "pigeon", "pigeon", "pigeon", "pigeon", "squirrel", "puppy", "duck", "squirrel", "cat", "dog"] };
export function addWildlife(world: THREE.Object3D, map: WorldMap, o: { bend: (m: THREE.Material) => void; from: { x: number; y: number }; light: boolean }) {
  const tiles = openTiles(map, (x, y) => !blocked(map, (x + 0.5) * TILE, (y + 0.5) * TILE), o.from); if (tiles.length < 12) return { update() {}, dispose() {} };
  const pets = (o.light ? SET.few : SET.many).map((kind, i) => { const a: Animal = animal(kind), [x, z] = tiles[Math.floor(rnd(i + map.id.length) * tiles.length)]; a.object.scale.setScalar(kind === "squirrel" || kind === "pigeon" ? 1.05 : 0.86); a.object.position.set(x + 0.5, 0, z + 0.5); a.object.traverse((m) => { const mesh = m as THREE.Mesh; if (mesh.isMesh) { o.bend(mesh.material as THREE.Material); mesh.castShadow = !o.light; } }); world.add(a.object); return { a, kind, to: null as [number, number] | null, wait: 1 + rnd(i * 3) * 6, seed: i }; });
  let last = 0; return {
    update(t: number, me: { x: number; z: number }, still: boolean) {
      const dt = Math.min(0.1, t - last); last = t; for (const p of pets) {
        const at = p.a.object.position, near = Math.hypot(at.x - me.x, at.z - me.z), bird = p.kind === "pigeon"; p.a.object.visible = near < 34; if (!p.a.object.visible) continue; p.wait -= dt;
        // Birds and squirrels scatter when you come close; dogs come over to say hello.
        if (!still && !p.to && (p.wait < 0 || (near < 1.8 && (bird || p.kind === "squirrel")))) { const close = tiles.filter(([x, z]) => { const d = Math.hypot(x + 0.5 - at.x, z + 0.5 - at.z); return d > 1.2 && d < 6 && ((!bird && p.kind !== "squirrel") || near > 2.4 || Math.hypot(x - me.x, z - me.z) > 3); }); if (close.length) { p.to = close[Math.floor(Math.random() * close.length)]; p.a.play(near < 2.4 ? (bird ? "fly" : "run") : "walk"); } p.wait = 2 + Math.random() * 7; }
        if (p.to) { const dx = p.to[0] + 0.5 - at.x, dz = p.to[1] + 0.5 - at.z, d = Math.hypot(dx, dz), go = (near < 3 && bird ? 4 : p.kind === "dog" ? 1.5 : 0.9) * dt; if (d <= go) { p.to = null; at.y = 0; p.a.play(bird || p.kind === "duck" ? "eat" : Math.random() < 0.4 ? "sit" : "idle"); } else { at.x += (dx / d) * go; at.z += (dz / d) * go; if (bird) at.y = Math.min(1.4, d * 0.5) * (near < 5 ? 1 : 0); const turn = Math.atan2(dx, dz) - p.a.object.rotation.y; p.a.object.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 8); } }
        p.a.update(still ? 1 : t);
      }
    },
    dispose() { pets.forEach((p) => p.a.dispose()); },
  };
}
