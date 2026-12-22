import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

/**
 * The Kairos prop set. Modelled in Blockbench (assets-src/blockbench, built by
 * scripts/build-props.mjs): colours live on the vertices, so every prop shares
 * two materials and repeats are drawn as one batch.
 */
export type PropId = "lion" | "sheep" | "blessing-box" | "street-lamp" | "bench" | "postbox" | "bin" | "planter" | "signpost" | "torch" | "round-tree" | "house-plant" | "market-stall" | "cafe-table" | "sofa" | "bookshelf";

const loader = new GLTFLoader();
const cache = new Map<PropId, Promise<THREE.Group>>();
/** Solid parts, and parts that give off their own light (lamps, flames). */
export const PROP_SOLID = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.82, metalness: 0, name: "prop" });
export const PROP_GLOW = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, name: "prop-glow" });

function load(id: PropId) {
  let p = cache.get(id);
  if (!p) {
    p = loader.loadAsync(`/world3d/props/${id}.glb`).then(({ scene }) => {
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        const glow = m.name === "glow";
        m.material = glow ? PROP_GLOW : PROP_SOLID;
        if (!m.geometry.attributes.normal) m.geometry.computeVertexNormals();
        m.castShadow = !glow; m.receiveShadow = !glow; m.userData.prop = true;
      });
      return scene;
    });
    // A failed download can be tried again next time the prop is needed.
    p.catch(() => cache.delete(id));
    cache.set(id, p);
  }
  return p;
}

const waiting = new Set<Promise<unknown>>();
/** Resolves once every prop asked for so far has arrived, or given up. */
export const propsReady = async () => { while (waiting.size) await Promise.allSettled([...waiting]); };

export interface PropOptions { y?: number; turn?: number; scale?: number | [number, number, number]; tint?: string; ready?: (group: THREE.Group) => void }
/** Stands a prop at x, z. Returns its group straight away; the model fills it when it arrives. */
export function prop(parent: THREE.Object3D, id: PropId, x: number, z: number, o: PropOptions = {}) {
  const g = new THREE.Group();
  g.position.set(x, o.y ?? 0, z); g.rotation.y = o.turn ?? 0;
  if (Array.isArray(o.scale)) g.scale.set(...o.scale); else g.scale.setScalar(o.scale ?? 1);
  parent.add(g);
  const job = load(id).then((source) => {
    const copy = source.clone(true);
    if (o.tint) copy.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh && m.name === "tier") m.material = new THREE.MeshStandardMaterial({ color: o.tint, flatShading: true, roughness: 0.55, metalness: 0.1 }); });
    g.add(copy); g.updateMatrixWorld(true); o.ready?.(g);
  }).catch(() => { /* The world still works without a decoration. */ });
  waiting.add(job); void job.finally(() => waiting.delete(job));
  return g;
}
