/**
 * Motion graphics around a person: dust from running feet, a ring where they land, and
 * stars, hearts, notes and sparks that pop, drift and shrink away. A few reusable low-poly
 * pieces per person; nothing is created while the game runs.
 */
import * as THREE from "three";

type Shape = "star" | "heart" | "note" | "spark" | "zed" | "dot" | "puff" | "ring";
const flat = (pts: [number, number][], depth = 0.16) => { const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))); const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }); g.translate(0, 0, -depth / 2); return g; };
const heart = () => { const pts: [number, number][] = []; for (let i = 0; i < 18; i++) { const t = (i / 18) * Math.PI * 2; pts.push([(16 * Math.sin(t) ** 3) / 18, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 18]); } return flat(pts.reverse()); };
let shapes: Record<Shape, THREE.BufferGeometry> | null = null;
const geo = () => shapes ??= {
  star: flat(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.45 : 1; return [Math.cos(a) * r, Math.sin(a) * r]; })), heart: heart(),
  note: flat([[-0.85, -0.95], [-0.25, -1.05], [0.05, -0.75], [0.05, 0.55], [0.7, 0.25], [0.8, 0.65], [0.1, 1.1], [-0.18, 1.1], [-0.18, -0.4], [-0.6, -0.35], [-0.95, -0.6]]), zed: flat([[-0.7, 0.8], [-0.7, 0.45], [0.2, 0.45], [-0.75, -0.5], [-0.75, -0.8], [0.75, -0.8], [0.75, -0.45], [-0.15, -0.45], [0.75, 0.5], [0.75, 0.8]].reverse() as [number, number][]),
  spark: new THREE.OctahedronGeometry(0.62, 0).scale(0.55, 1.35, 0.55), dot: new THREE.IcosahedronGeometry(0.42, 0), puff: new THREE.IcosahedronGeometry(1, 0), ring: new THREE.TorusGeometry(1, 0.09, 4, 14).rotateX(Math.PI / 2),
};
const m = (c: string) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false, side: THREE.DoubleSide });
const INK = { gold: m("#ffd045"), pink: m("#ff6f91"), violet: m("#a884f0"), teal: m("#58d1c0"), cream: m("#fff6dc"), dust: m("#eadfc8"), sky: m("#7cc4f5") };
/** Shared, so the world can apply its curve to them once. */
export const FX_MATERIALS: THREE.Material[] = Object.values(INK);
const COLOUR: Record<Shape, THREE.Material[]> = { star: [INK.gold, INK.cream, INK.gold], heart: [INK.pink, INK.pink, INK.violet], note: [INK.violet, INK.teal, INK.pink, INK.gold], spark: [INK.gold, INK.cream], zed: [INK.sky, INK.violet], dot: [INK.cream], puff: [INK.dust, INK.cream], ring: [INK.cream] };

interface Bit { mesh: THREE.Mesh; at: THREE.Vector3; v: THREE.Vector3; age: number; life: number; size: number; shape: Shape; spin: number }
export function personFx(holder: THREE.Object3D, height: number, count: number) {
  const bits: Bit[] = Array.from({ length: count }, () => { const mesh = new THREE.Mesh(geo().puff, INK.dust); mesh.visible = false; mesh.name = "fx"; mesh.userData.fx = true; holder.add(mesh); return { mesh, at: new THREE.Vector3(), v: new THREE.Vector3(), age: 9, life: 0, size: 0, shape: "puff", spin: 0 }; });
  let next = 0, tick = 0; const here = new THREE.Vector3();
  const emit = (shape: Shape, x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, size: number) => {
    const b = bits[next++ % count]; holder.updateWorldMatrix(true, false); b.at.set(x * height, y * height, z * height).applyMatrix4(holder.matrixWorld); b.v.set(vx, vy, vz).multiplyScalar(height); b.age = 0; b.life = life; b.size = size * height; b.shape = shape; b.spin = (tick++ % 2 ? 1 : -1) * (1 + (tick % 3) * 0.5);
    b.mesh.geometry = geo()[shape]; const c = COLOUR[shape]; b.mesh.material = c[tick % c.length]; b.mesh.visible = true;
  };
  const r = (i: number) => { const s = Math.sin((tick + 1) * 91.7 + i * 47.3) * 43758.5; return (s - Math.floor(s)) * 2 - 1; };
  return {
    /** Something rising from around the head. */
    float(shape: Shape) { const side = tick % 2 ? 1 : -1; emit(shape, side * (0.26 + 0.12 * Math.abs(r(1))), 0.82 + 0.16 * r(2), 0.12 * r(3), side * 0.09, 0.3 + 0.08 * r(4), 0, shape === "zed" ? 1.9 : 1.35, shape === "dot" ? 0.05 : 0.062); },
    dust(foot: number, back = 0) { emit("puff", foot * 0.07, 0.025, -0.05, r(1) * 0.08, 0.13, back, 0.42, 0.055); },
    land() { emit("ring", 0, 0.012, 0, 0, 0, 0, 0.42, 0.34); for (let i = 0; i < Math.min(5, count - 1); i++) { const a = (i / 5) * Math.PI * 2; emit("puff", Math.cos(a) * 0.12, 0.03, Math.sin(a) * 0.12, Math.cos(a) * 0.36, 0.12, Math.sin(a) * 0.36, 0.45, 0.05); } },
    burst(shape: Shape, n = 6) { for (let i = 0; i < Math.min(n, count); i++) { const a = (i / n) * Math.PI * 2; emit(shape, Math.cos(a) * 0.12, 0.95, 0.06, Math.cos(a) * 0.55, 0.45 + Math.sin(a) * 0.3, 0.05, 0.8, 0.06); } },
    update(dt: number) {
      for (const b of bits) {
        if (!b.mesh.visible) continue; b.age += dt; const t = b.age / b.life; if (t >= 1) { b.mesh.visible = false; continue; }
        b.at.addScaledVector(b.v, dt); if (b.shape !== "ring") b.v.multiplyScalar(Math.max(0, 1 - dt * 2.2));
        // Pop in past full size, then shrink to nothing: no see-through fading needed.
        const s = b.shape === "ring" ? 0.25 + t * 0.9 : t < 0.18 ? (t / 0.18) * 1.18 : (1.18 - 0.18 * Math.min(1, (t - 0.18) / 0.1)) * (1 - ((t - 0.18) / 0.82) ** 2.4);
        holder.worldToLocal(here.copy(b.at)); b.mesh.position.copy(here); if (b.shape === "ring") b.mesh.scale.set(b.size * s, b.size * Math.max(0.02, 1 - t), b.size * s); else { b.mesh.scale.setScalar(Math.max(0.001, b.size * s)); b.mesh.rotation.set(0, b.shape === "puff" ? b.age * 3 : Math.sin(b.age * 3 * b.spin) * 0.55, Math.sin(b.age * 4 * b.spin) * 0.28); }
      }
    },
    clear() { for (const b of bits) b.mesh.visible = false; },
  };
}
