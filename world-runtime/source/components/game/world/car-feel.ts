/** Makes cars feel driven: wheels that turn and steer, a body that leans, dips and settles, exhaust, and brake lights. */
import * as THREE from "three";
interface Split { body: THREE.BufferGeometry; wheels: { geo: THREE.BufferGeometry; at: THREE.Vector3 }[] }
const seen = new Map<THREE.BufferGeometry, Split | null>();
/** The car pack is one mesh each. The four wheels are the round, separate parts near the corners. */
export function splitWheels(geo: THREE.BufferGeometry): Split | null {
  if (seen.has(geo)) return seen.get(geo)!; const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, n = p.count, ids = new Map<string, number>(), id = new Int32Array(n); let next = 0;
  const box = new THREE.Box3().setFromBufferAttribute(p as THREE.BufferAttribute), size = box.getSize(new THREE.Vector3()), q = 1e4 / Math.max(size.x, size.y, size.z);
  for (let i = 0; i < n; i++) { const k = `${Math.round(p.getX(i) * q)},${Math.round(p.getY(i) * q)},${Math.round(p.getZ(i) * q)}`; let v = ids.get(k); if (v === undefined) ids.set(k, (v = next++)); id[i] = v; }
  const up = Int32Array.from({ length: next }, (_, i) => i), find = (x: number) => { while (up[x] !== x) x = up[x] = up[up[x]]; return x; }; for (let i = 0; i < n; i += 3) { const a = find(id[i]); up[find(id[i + 1])] = a; up[find(id[i + 2])] = a; }
  const parts = new Map<number, THREE.Box3>(), v = new THREE.Vector3(); for (let i = 0; i < n; i++) { const r = find(id[i]); if (!parts.has(r)) parts.set(r, new THREE.Box3()); parts.get(r)!.expandByPoint(v.fromBufferAttribute(p as THREE.BufferAttribute, i)); }
  // Mesh space here is x along the car, y across it, z down. Hubs and tyres share a middle, so they travel together.
  const round = [...parts.entries()].filter(([, b]) => { const s = b.getSize(new THREE.Vector3()); return s.x > size.x * 0.1 && s.x < size.x * 0.26 && Math.abs(s.x - s.z) < s.x * 0.12 && s.y < s.x * 0.75; }), hubs: { at: THREE.Vector3; r: number }[] = [];
  for (const [, b] of round) { const c = b.getCenter(new THREE.Vector3()), r = b.getSize(new THREE.Vector3()).x / 2; if (!hubs.some((h) => h.at.distanceTo(c) < r)) hubs.push({ at: c, r }); } if (hubs.length !== 4) { seen.set(geo, null); return null; }
  const owner = new Map<number, number>(); for (const [r, b] of parts) { const c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()), i = hubs.findIndex((h) => Math.abs(c.x - h.at.x) < h.r * 0.5 && Math.abs(c.z - h.at.z) < h.r * 0.5 && Math.abs(c.y - h.at.y) < h.r * 0.9 && s.x < h.r * 2.1 && s.z < h.r * 2.1); if (i >= 0) owner.set(r, i); }
  const take = (w: number) => { const out = new THREE.BufferGeometry(); for (const [name, a] of Object.entries(g.attributes) as [string, THREE.BufferAttribute][]) { const arr: number[] = []; for (let i = 0; i < n; i += 3) if ((owner.get(find(id[i])) ?? -1) === w) for (let k = 0; k < 3; k++) for (let j = 0; j < a.itemSize; j++) arr.push(a.getComponent(i + k, j)); out.setAttribute(name, new THREE.Float32BufferAttribute(arr, a.itemSize)); } return out; };
  const res = { body: take(-1), wheels: hubs.map((h, i) => ({ geo: take(i).translate(-h.at.x, -h.at.y, -h.at.z), at: h.at })) }; seen.set(geo, res); return res;
}
interface Wheel { steer: THREE.Object3D; spin: THREE.Object3D; axis: "x" | "y"; turn: "y" | "z"; front: boolean; r: number; sign: number }
interface Feel { root: THREE.Object3D; body: THREE.Object3D; wheels: Wheel[]; was: THREE.Vector3; heading: number; speed: number; roll: number; pitch: number; steer: number; t: number; y: number; brakes: THREE.Mesh | null; base: THREE.Euler; dip: number }
const cars = new Set<Feel>(), here = new THREE.Vector3(), dir = new THREE.Vector3(), RED = new THREE.MeshBasicMaterial({ color: "#ff3a2a", toneMapped: false });
/** Called once a car has been placed inside `root` (which points along +x). */
export function feelCar(root: THREE.Object3D, fitted: THREE.Object3D) {
  root.updateWorldMatrix(true, true); const wheels: Wheel[] = [], inv = root.matrixWorld.clone().invert();
  fitted.traverse((o) => { const w = o.userData.wheel as { axis: "x" | "y"; r: number } | undefined, named = /^wheel-/.test(o.name); if (!w && !named) return; const c = o.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv); if (w) wheels.push({ steer: o, spin: o.children[0], axis: "y", turn: "z", front: c.x > 0, r: 0.24, sign: 1 }); else { o.rotation.order = "YXZ"; wheels.push({ steer: o, spin: o, axis: "x", turn: "y", front: c.x > 0, r: 0.24, sign: 1 }); } });
  const box = new THREE.Box3().setFromObject(fitted), size = box.getSize(new THREE.Vector3()); let brakes: THREE.Mesh | null = null; { const g = new THREE.BufferGeometry(), a = new THREE.BoxGeometry(0.05, 0.09, 0.2).toNonIndexed(), p: number[] = []; for (const s of [-1, 1]) for (let i = 0; i < a.attributes.position.count; i++) p.push(a.attributes.position.getX(i), a.attributes.position.getY(i), a.attributes.position.getZ(i) + s * 0.34); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); brakes = new THREE.Mesh(g, RED); brakes.position.set(-Math.max(size.x, size.z) / 2 + 0.03, 0.5, 0); brakes.visible = false; brakes.name = "brakes"; root.add(brakes); }
  const f: Feel = { root, body: fitted, wheels, was: root.getWorldPosition(new THREE.Vector3()), heading: NaN, speed: 0, roll: 0, pitch: 0, steer: 0, t: Math.random() * 9, y: fitted.position.y, brakes, base: fitted.rotation.clone(), dip: 0 }; cars.add(f); return f;
}
/** A knock on the springs: somebody getting in or out, or a kerb. */
export const dipCar = (root: THREE.Object3D) => { for (const f of cars) { let o: THREE.Object3D | null = f.root; while (o) { if (o === root) { f.dip = 1; break; } o = o.parent; } } };
export function driveCars(dt: number, still: boolean) {
  if (dt <= 0) return;
  for (const f of cars) {
    let top: THREE.Object3D = f.root, shown = true; while (top.parent) { shown &&= top.visible; top = top.parent; } if (!(top as THREE.Scene).isScene) { cars.delete(f); continue; } if (!shown) { f.heading = NaN; continue; }
    f.root.getWorldPosition(here); f.root.getWorldDirection(dir); const heading = Math.atan2(dir.x, dir.z), nose = { x: Math.sin(heading + Math.PI / 2), z: Math.cos(heading + Math.PI / 2) }; if (Number.isNaN(f.heading)) { f.heading = heading; f.was.copy(here); continue; }
    const go = (here.x - f.was.x) * nose.x + (here.z - f.was.z) * nose.z, v = Math.abs(go) > 3 ? f.speed : go / dt; let turn = heading - f.heading; turn = Math.atan2(Math.sin(turn), Math.cos(turn)) / dt; f.was.copy(here); f.heading = heading; const old = f.speed; f.speed += (v - f.speed) * Math.min(1, dt * 7); const pull = (f.speed - old) / dt; f.t += dt;
    const k = Math.min(1, dt * 6), quick = Math.abs(f.speed); f.steer += (Math.max(-0.55, Math.min(0.55, quick > 0.2 ? (turn / Math.max(1.5, quick)) * 1.6 : 0)) - f.steer) * k; f.dip = Math.max(0, f.dip - dt * 1.4);
    for (const w of f.wheels) { const s = (f.speed / w.r) * dt; if (w.steer === w.spin) { w.spin.rotation.x += s; if (w.front) w.steer.rotation.y = f.steer; } else { w.spin.rotation.y += s; if (w.front) w.steer.rotation.z = -f.steer; } }
    if (f.brakes) f.brakes.visible = pull < -2.4 || (quick < 0.05 && f.dip > 0); if (still) continue;
    f.roll += (Math.max(-0.075, Math.min(0.075, turn * quick * 0.006)) - f.roll) * k; f.pitch += (Math.max(-0.05, Math.min(0.05, pull * 0.0065)) - f.pitch) * k;
    const bounce = f.dip > 0 ? -Math.sin(f.dip * 13) * f.dip * 0.05 : 0; f.body.rotation.set(f.base.x + f.roll, f.base.y, f.base.z + f.pitch); f.body.position.y = f.y + bounce + Math.min(1, quick / 5) * (Math.sin(f.t * 17) * 0.006 + Math.sin(f.t * 7.3) * 0.006) + (quick < 0.1 ? Math.sin(f.t * 38) * 0.0012 : 0);
  }
}
export const carSpeed = (root: THREE.Object3D) => { for (const f of cars) { let o: THREE.Object3D | null = f.root; while (o) { if (o === root) return f.speed; o = o.parent; } } return 0; };
/** Exhaust behind the car you drive, and dust when it brakes hard. */
export function exhaust(scene: THREE.Object3D) {
  const mat = new THREE.MeshBasicMaterial({ color: "#e9e4ee", transparent: true, opacity: 0.42, depthWrite: false }), geo = new THREE.IcosahedronGeometry(0.11, 0), puffs = Array.from({ length: 12 }, () => { const m = new THREE.Mesh(geo, mat); m.visible = false; m.userData.flat = true; scene.add(m); return { m, age: 1, v: new THREE.Vector3() }; }); let due = 0, n = 0;
  return { update(dt: number, car: THREE.Object3D | null, still: boolean) { for (const p of puffs) if (p.m.visible) { p.age += dt * 1.5; p.m.position.addScaledVector(p.v, dt); p.m.scale.setScalar(0.5 + Math.sin(p.age * Math.PI) * 0.7); if (p.age >= 1) p.m.visible = false; } if (!car || still || (due -= dt) > 0) return; const v = Math.abs(carSpeed(car)); due = v > 0.3 ? 0.11 : 0.4; const p = puffs[n++ % puffs.length], h = car.rotation.y; p.age = 0; p.m.visible = true; p.m.scale.setScalar(0.5); p.m.position.set(car.position.x - Math.cos(h) * 1.25 + Math.sin(h) * 0.3, car.position.y + 0.2, car.position.z + Math.sin(h) * 1.25 + Math.cos(h) * 0.3); p.v.set(-Math.cos(h) * 0.5, 0.5, Math.sin(h) * 0.5); }, dispose() { puffs.forEach((p) => p.m.removeFromParent()); geo.dispose(); mat.dispose(); } };
}
