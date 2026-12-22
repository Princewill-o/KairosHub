/** Shapes with cut corners. Plain boxes read as blocks; a small chamfer makes the same prop look carved. */
import * as THREE from "three";

/** A box with every edge cut at an angle: 44 flat triangles. */
export function carved(w: number, h: number, d: number, cut = Math.min(w, h, d) * 0.22) {
  const c = Math.min(cut, 0.09, Math.min(w, h, d) * 0.45), x = w / 2, y = h / 2, z = d / 2, v: number[] = [], P = THREE.Vector3;
  const tri = (a: THREE.Vector3, b: THREE.Vector3, e: THREE.Vector3) => { const n = b.clone().sub(a).cross(e.clone().sub(a)), mid = a.clone().add(b).add(e); for (const q of n.dot(mid) >= 0 ? [a, b, e] : [a, e, b]) v.push(q.x, q.y, q.z); };
  const quad = (a: THREE.Vector3, b: THREE.Vector3, e: THREE.Vector3, f: THREE.Vector3) => { tri(a, b, e); tri(a, e, f); };
  // Each corner of the box becomes three points, one on each face that meets there.
  const at = (i: number, j: number, k: number, face: 0 | 1 | 2) => new P(i * (face === 0 ? x : x - c), j * (face === 1 ? y : y - c), k * (face === 2 ? z : z - c)), S = [-1, 1];
  for (const s of S) { quad(at(s, -1, -1, 0), at(s, 1, -1, 0), at(s, 1, 1, 0), at(s, -1, 1, 0)); quad(at(-1, s, -1, 1), at(1, s, -1, 1), at(1, s, 1, 1), at(-1, s, 1, 1)); quad(at(-1, -1, s, 2), at(1, -1, s, 2), at(1, 1, s, 2), at(-1, 1, s, 2)); }
  for (const a of S) for (const b of S) { quad(at(a, b, -1, 0), at(a, b, 1, 0), at(a, b, 1, 1), at(a, b, -1, 1)); quad(at(a, -1, b, 0), at(a, 1, b, 0), at(a, 1, b, 2), at(a, -1, b, 2)); quad(at(-1, a, b, 1), at(1, a, b, 1), at(1, a, b, 2), at(-1, a, b, 2)); }
  for (const a of S) for (const b of S) for (const e of S) tri(at(a, b, e, 0), at(a, b, e, 1), at(a, b, e, 2));
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((v.length / 3) * 2), 2)); g.computeVertexNormals(); return g;
}
/** A four-sided block that narrows towards the top, like mud brick and old stone. */
export function tapered(w: number, h: number, d: number, top = 0.9) {
  const g = carved(w, h, d, 0.07), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 - (1 - top) * (p.getY(i) / h + 0.5); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); return g;
}
