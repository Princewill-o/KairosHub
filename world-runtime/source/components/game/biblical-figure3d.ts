"use client";
import * as THREE from "three";
import { look, type Avatar } from "@/game/core/cosmetics";
import { normalizeAvatar } from "../../../../public/avatar.mjs";
import { buildCharacter, type Character3D } from "./kairos-human3d";
import type { PersonSpec } from "./kairos-body";
import type { Costume } from "@/game/core/story-cast";

/**
 * Story characters for LTBS and the kids' Bible walk: the same Kairos people,
 * sculpted in modest, ankle-length period clothing. Robes, mantles, veils,
 * wraps, crowns, armour and hand props are part of the one skinned body, so
 * they move with every step.
 */
const flat = (color: string, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.82, metalness: 0, flatShading: true, ...extra });

export function costumeSpec(c: Costume): Partial<PersonSpec> {
  const woman = c.head === "veil" || c.head === "veil-crown";
  return {
    outfit: c.armour ? "armour" : "robe", top: c.robe, legs: c.robe, shoe: "#7a5232", sandals: true,
    beard: c.beard ?? "none", frame: woman || c.hair === "long" && !c.beard ? "fem" : "masc", sash: c.sash ?? "#7a4a2a", trim: c.trim, mantle: c.mantle,
    hat: c.head === "helmet" ? "roman" : c.head ?? "none", hatColor: c.veil ?? (c.head === "tall-hat" ? "#5a2d6b" : "#efe6d2"),
    prop: c.prop, glasses: false, scarf: false, backpack: false, accent: undefined, under: undefined, shorts: false,
  };
}
export async function buildFigure(c: Costume, height = 1.15, style: "avatar" | "felt" = "avatar"): Promise<Character3D> {
  const avatar = { ...look({}), graceAppearance: normalizeAvatar({ skin: c.skin, hair: c.hair ?? "curly", hairColor: c.hairColor ?? "#241a18", outfit: "tunic", build: c.build ?? "standard" }) } as Avatar;
  return buildCharacter(avatar, height, null, style, costumeSpec(c));
}

/** Animals for the story scenes: sheep in the pasture, lions in the den. */
export function buildAnimal(kind: "sheep" | "lamb" | "lion"): { object: THREE.Group; update: (t: number) => void; dispose: () => void } {
  const g = new THREE.Group();
  const owned: { dispose: () => void }[] = [];
  const part = (geo: THREE.BufferGeometry, color: string, x: number, y: number, z: number, parent: THREE.Object3D = g) => {
    const m = flat(color);
    owned.push(geo, m);
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  };
  let headPart: THREE.Object3D;
  let chest: THREE.Object3D;
  if (kind === "lion") {
    chest = part(new THREE.BoxGeometry(0.55, 0.42, 1.05), "#c8964f", 0, 0.35, 0);
    headPart = new THREE.Group();
    headPart.position.set(0, 0.55, 0.62);
    g.add(headPart);
    part(new THREE.CylinderGeometry(0.36, 0.4, 0.28, 7), "#8a4e22", 0, 0, -0.02, headPart).rotation.x = Math.PI / 2;
    part(new THREE.BoxGeometry(0.34, 0.32, 0.32), "#d8a55c", 0, 0, 0.12, headPart);
    part(new THREE.BoxGeometry(0.14, 0.1, 0.1), "#3b2a20", 0, -0.06, 0.3, headPart);
    for (const [x, z] of [[-0.2, 0.38], [0.2, 0.38], [-0.2, -0.38], [0.2, -0.38]]) part(new THREE.BoxGeometry(0.13, 0.3, 0.13), "#c08d48", x, 0.12, z);
    part(new THREE.BoxGeometry(0.05, 0.05, 0.6), "#c08d48", 0, 0.42, -0.8).rotation.x = -0.6;
  } else {
    const s = kind === "lamb" ? 0.7 : 1;
    chest = part(new THREE.DodecahedronGeometry(0.32 * s), "#f3efe6", 0, 0.38 * s, 0);
    chest.scale.set(1, 0.85, 1.35);
    headPart = part(new THREE.BoxGeometry(0.17 * s, 0.2 * s, 0.24 * s), "#2b2522", 0, 0.48 * s, 0.42 * s);
    for (const [x, z] of [[-0.13, 0.2], [0.13, 0.2], [-0.13, -0.2], [0.13, -0.2]]) part(new THREE.BoxGeometry(0.06 * s, 0.26 * s, 0.06 * s), "#2b2522", x * s, 0.13 * s, z * s);
  }
  const phase = Math.random() * 6;
  return {
    object: g,
    update(t) {
      if (kind === "lion") { chest.scale.y = 1 + Math.sin(t * 1.4 + phase) * 0.03; headPart.rotation.y = Math.sin(t * 0.3 + phase) * 0.25; }
      else headPart.position.y = (kind === "lamb" ? 0.34 : 0.48) + (Math.sin(t * 0.8 + phase) > 0.6 ? -0.18 : 0);
    },
    dispose() { owned.forEach((o) => o.dispose()); g.removeFromParent(); },
  };
}
