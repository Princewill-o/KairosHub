"use client";
import { prop } from "./world/props3d";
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
    ...(c.build === "giant" ? { build: "giant" as const } : {}), prop: c.prop, glasses: false, scarf: false, backpack: false, accent: undefined, under: undefined, shorts: false,
  };
}
export async function buildFigure(c: Costume, height = 1.15, style: "avatar" | "felt" = "avatar"): Promise<Character3D> {
  const avatar = { ...look({}), graceAppearance: normalizeAvatar({ skin: c.skin, hair: c.hair ?? "curly", hairColor: c.hairColor ?? "#241a18", outfit: "tunic", build: c.build ?? "standard" }) } as Avatar;
  return buildCharacter(avatar, height, null, style, costumeSpec(c));
}

/** Animals for the story scenes: sheep in the pasture, lions in the den. */
export function buildAnimal(kind: "sheep" | "lamb" | "lion"): { object: THREE.Group; update: (t: number) => void; dispose: () => void } {
  const g = new THREE.Group(), phase = Math.random() * 6; let head: THREE.Object3D | undefined, tail: THREE.Object3D | undefined;
  prop(g, kind === "lion" ? "lion" : "sheep", 0, 0, { scale: kind === "lion" ? 0.72 : kind === "lamb" ? 0.62 : 0.88, ready: (a) => { head = a.getObjectByName("head"); tail = a.getObjectByName("tail"); } });
  return {
    object: g,
    update(t) {
      const graze = kind !== "lion" && Math.sin(t * 0.8 + phase) > 0.6; g.scale.y = 1 + Math.sin(t * 1.7 + phase) * 0.015;
      if (head) { head.rotation.y = Math.sin(t * 0.4 + phase) * 0.35; head.rotation.x += ((graze ? 0.5 : Math.sin(t * 1.3 + phase) * 0.04) - head.rotation.x) * 0.06; }
      if (tail) tail.rotation.y = Math.sin(t * 1.8 + phase) * 0.4;
    },
    dispose() { g.removeFromParent(); },
  };
}
