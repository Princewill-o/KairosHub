/** Draws portraits and the character studio's picture buttons from the real 3D people. Bundled by capture-people.mjs. */
import * as THREE from "three";
import { buildCharacter } from "../world-runtime/source/components/game/kairos-human3d";
import { look } from "../world-runtime/source/game/core/cosmetics";
import { PACK } from "../world-runtime/source/components/game/person-spec";
import { avatarDefaults, avatarOptions, normalizeAvatar } from "../public/avatar.mjs";
const make = (size: number) => { const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(size * 2, size * 2, false); r.outputColorSpace = THREE.SRGBColorSpace; return r; };
async function shot(r: THREE.WebGLRenderer, size: number, avatar: object, spec: object | undefined, view: [number, number, number, number]) {
  const c = await buildCharacter({ ...look({}), ...avatar } as never, 1.8, null, "avatar", spec as never), scene = new THREE.Scene(); scene.add(new THREE.HemisphereLight("#fff6ea", "#b6a5c4", 2.2)); const s = new THREE.DirectionalLight("#ffeccf", 2.3); s.position.set(-1.6, 3, 3); scene.add(s);
  c.object.rotation.y = view[3]; scene.add(c.object); c.play("tpose"); for (let i = 0; i < 6; i++) c.update(0.03, true);
  const cam = new THREE.PerspectiveCamera(20, 1, 0.1, 40); cam.position.set(0, view[0] + 0.12, view[1]); cam.lookAt(0, view[2], 0); r.render(scene, cam);
  const cv = document.createElement("canvas"); cv.width = cv.height = size; const g = cv.getContext("2d")!; g.imageSmoothingQuality = "high"; g.drawImage(r.domElement, 0, 0, size, size); c.dispose(); return cv.toDataURL("image/webp", 0.86);
}
const HEAD: [number, number, number, number] = [1.36, 3.3, 1.36, 0.35], BODY: [number, number, number, number] = [0.72, 3.7, 0.7, 0.3], LEGS: [number, number, number, number] = [0.36, 2.6, 0.3, 0.4], ALL: [number, number, number, number] = [1, 6, 0.98, 0.3];
const VIEW: Record<string, typeof HEAD> = { hair: HEAD, face: [1.32, 2.7, 1.3, 0.2], eyes: [1.32, 2, 1.3, 0], head: [1.34, 3.1, 1.32, 0.15], hat: [1.42, 3.6, 1.42, 0.35], outfit: BODY, trousers: LEGS, build: ALL, frame: ALL };
Object.assign(window, {
  async studio(size: number) { const r = make(size), out: Record<string, string> = {}, base = { ...avatarDefaults, scarf: false, skin: "#a6734d", hair: "crop", head: "square" } as Record<string, unknown>;
    for (const key of Object.keys(VIEW)) for (const o of (avatarOptions as Record<string, { value: string }[]>)[key]) { const a = normalizeAvatar({ ...base, ...(key === "outfit" && ["dress", "skirt", "abaya"].includes(o.value) ? { frame: "fem" } : {}), ...(key === "hair" && ["bob", "puffs", "long", "bun", "ponytail", "braids"].includes(o.value) ? { frame: "fem" } : {}), ...(key === "trousers" ? { outfit: "tshirt" } : {}), [key]: o.value }); out[`${key}-${o.value}`] = await shot(r, size, { graceAppearance: a }, undefined, VIEW[key]); }
    for (const k of ["glasses", "scarf", "backpack"]) out[k] = await shot(r, size, { graceAppearance: normalizeAvatar({ ...base, [k]: true }) }, undefined, k === "backpack" ? [0.9, 4.2, 0.86, 2.6] : k === "scarf" ? [1, 3.4, 0.96, 0.2] : HEAD); return out; },
  async portraits(size: number, only: string[]) { const r = make(size), out: Record<string, string> = {}; for (const id of Object.keys(PACK)) if (!only.length || only.includes(id)) out[id] = await shot(r, size, { graceAppearance: normalizeAvatar({}), skinUrl: `/skins/${id}.png` }, { eyes: "round", beard: "none", glasses: false, backpack: false, scarf: false, ...PACK[id] }, [1.32, 5.2, 1.26, 0.26]); return out; },
  ready: true,
});
