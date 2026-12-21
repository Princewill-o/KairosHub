/**
 * Head-and-shoulders portraits of the real 3D person, for the HUD and menus.
 * One small shared renderer takes each picture once, then the picture is kept.
 */
import * as THREE from "three";
import type { Avatar } from "@/game/core/cosmetics";
import { buildCharacter } from "./kairos-human3d";

const SIZE = 192, KEEP = 90;
const pictures = new Map<string, Promise<HTMLCanvasElement>>();
let studio: { renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera } | null = null;
let closing: ReturnType<typeof setTimeout> | null = null;
let queue: Promise<unknown> = Promise.resolve();

function open() {
  if (closing) { clearTimeout(closing); closing = null; }
  if (studio) return studio;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setSize(SIZE, SIZE, false); renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(); scene.add(new THREE.HemisphereLight("#fff4e4", "#a99bb4", 2));
  const sun = new THREE.DirectionalLight("#ffe6c2", 2.5); sun.position.set(1.6, 2.6, 3); scene.add(sun);
  const camera = new THREE.PerspectiveCamera(22, 1, 0.05, 10);
  return (studio = { renderer, scene, camera });
}
/** Browsers allow few live 3D contexts: give ours back once nobody needs a picture. */
function closeSoon() {
  if (closing) clearTimeout(closing);
  closing = setTimeout(() => { studio?.renderer.dispose(); studio?.renderer.forceContextLoss(); studio = null; closing = null; }, 4000);
}
async function take(avatar: Avatar) {
  const person = await buildCharacter(avatar, 1.8), { renderer, scene, camera } = open();
  try {
    person.object.rotation.y = 0.32; scene.add(person.object); person.update(0.03, true); person.object.updateMatrixWorld(true);
    const head = person.object.getObjectByName("head")!, at = head.getWorldPosition(new THREE.Vector3()), k = head.getWorldScale(new THREE.Vector3()).y;
    camera.position.set(0, at.y + 0.1 * k, 1.75 * k); camera.lookAt(0, at.y + 0.055 * k, 0); renderer.render(scene, camera);
    const c = document.createElement("canvas"); c.width = c.height = SIZE; c.getContext("2d")!.drawImage(renderer.domElement, 0, 0); return c;
  } finally { person.dispose(); closeSoon(); }
}
export function portrait(avatar: Avatar): Promise<HTMLCanvasElement> {
  const key = JSON.stringify(avatar ?? {});
  let made = pictures.get(key);
  if (!made) {
    made = queue.then(() => take(avatar)); queue = made.catch(() => {});
    made.catch(() => pictures.delete(key));
    pictures.set(key, made);
    if (pictures.size > KEEP) pictures.delete(pictures.keys().next().value!);
  }
  return made;
}
