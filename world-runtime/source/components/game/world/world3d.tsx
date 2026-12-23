"use client";

import { stumble } from "./crash-guard";
import { useEffect, useRef, useState } from "react";


import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { type StoryWorldPhase } from "@/game/core/story-world";
import { BIBLE_STORIES } from "@/game/core/ltbs-stories";
import { CHARACTERS, HEROES, type Character } from "@/game/core/story-cast";
import { buildFigure } from "../biblical-figure3d";
import { sculptHand } from "../kairos-body";
import { INPUT } from "@/game/core/input-state";
import { Slot } from "./hud-slots";
import { buildStoryLand, isGreen, landFor } from "./story-land3d";
import { buildStoryScene, type StoryScene } from "./story-scene3d";
import { FILM, STORY_FOUND } from "./story-state";

import { finishArchitecture } from "./architecture-finish3d";
import { BUS_ROUTE_CODES, NPC_SPOTS, PLAYER, PLAYER_VEHICLE, TRAFFIC_BOXES, cityRoadPaint, citySignalPosts } from "./art";
import { cinematicRenderer } from "./cinematic-renderer";
import { kharisBillboards } from "./kharis-billboards";
import { buildDoor } from "./door3d";
import { dipCar, driveCars, exhaust, feelCar, splitWheels } from "./car-feel";
import { handProp, lookFor } from "./film-sets";
import { createCrowd } from "@/game/core/lobby-crowd";
import { LOBBY_LOOKS, lobbyPlan } from "@/game/core/lobby-people";
import { personaFor } from "@/game/core/ministry";
import { doing } from "@/game/core/doing";
import { doorOpenTarget, doorways, isStairway, stairLift, STREET_STAIRS, STATION_STAIRS } from "@/game/core/doors";
import { buildCarriage, type Carriage } from "./carriage3d";
import { CityBroadcast, useCityNews } from "./city-broadcast";
import { coachModel } from "./coach3d";
import { ukPhase } from "./fx";
import { applyGroundStyle } from "./ground-style3d";
import { londonEye } from "./london-eye3d";
import { addStreetscape } from "./streetscape3d";
export { NPC_SPOTS } from "./art";
import { type Character3D, buildCharacter, npcLook, officerLook } from "../char3d";
import { ARREST_SCENE } from "@/game/core/pursuit";
import { homeFurniture } from "./home-furniture";
import { PROP_GLOW, PROP_SOLID, prop, propsReady } from "./props3d";
import { carved, tapered } from "../soft-shapes";
import { backdropFor, dressWorld } from "./world-dress";
import { addWildlife } from "./wildlife3d";
import { buildGrandLobby, buildLand } from "./lands3d";
import { newestMessage } from "../../../../../public/kharis-messages.mjs";
import { FX_MATERIALS } from "../person-fx3d";
import { LIGHT, SUN_OFFSET, toonFragment, type Phase } from "@/game/core/world-light";
import { makeNameplate, updateNameplateSpeech } from "./nameplate";
import { PASSENGERS, RIDE, TRAIN_CALL } from "./train-state";
import { M25 } from "@/game/core/world";
import { MALL_SHOPS } from "@/game/core/lobbies";
import { AMBULANCE_ARRIVES, CRASH, DELIVERY_RUN, SCENE_READY, VEIL } from "./world-events";
import { riverGeometry, riverSurface } from "./water-style3d";

import type { WorldAffiliation } from "@/game/core/affiliation";
import { COACHES, COACH_LENGTH, COACH_WIDTH } from "@/game/core/coaches";
import { COMPANIES, type Company } from "@/game/core/companies";
import { look } from "@/game/core/cosmetics";
import type { Avatar } from "@/game/core/cosmetics";
import { frameBudget, graphicsBudget } from "@/game/core/frame-budget";
import { furnitureById, type HomeAction } from "@/game/core/homes";
import { PRISON_LOOK } from "@/game/core/law";
import { logoFor } from "@/game/core/logos";
import { buildLondon } from "@/game/core/london";
import { weatherAt } from "@/game/core/needs";
import { type Pursuit, prisonGuardPositions } from "@/game/core/pursuit";
import { prisonPhase } from "@/game/core/prison-routine";
import { isChurchMap } from "@/game/core/uk";
import { buildHighlands } from "@/game/core/regions";
import { commuterPhase, residentPaths, residentPose } from "@/game/core/residents";
import { trafficAdvance } from "@/game/core/traffic-flow";
import { crossingPedestrianPoses, signalAt, trafficMoveDistance, type TrafficVehicle } from "@/game/core/traffic-rules";
import { trainFrame } from "@/game/core/train";
import { BUS_LENGTH, BUS_WIDTH, CAR_LENGTH, CAR_WIDTH, ROAD_LANE_OFFSET } from "@/game/core/vehicles";
import { frameMapCamera, followPlayerCamera } from "@/game/core/view-framing";
import { curvedVertexShader, immersiveMotion, physicalSurface, visualProfile, type VisualQuality } from "@/game/core/visual-quality";
import { STATION_PLATFORM_Y } from "@/game/core/world";
import { CAMERA_LABEL, CAMERA_VIEW, SEAT, churchSeats, isOpenSeat, nextMode } from "@/game/core/camera-view";
import { AIRPORT, TILE, blocked, roadEnds, type Portal, type WorldMap } from "@/game/core/world";
import { CHURCH_SCREEN, wrapLines } from "@/game/core/church-service";
import { STORY_BIOMES } from "@/game/core/islands";
import { LIFE_WORLD, familySeed, flightAltitude } from "@/game/core/life-world";

/**
 * The live 3D world (three.js), viewed like Animal Crossing: a tilted camera that
 * follows you and a "rolling log" world that curves away towards the horizon.
 * Same layout and collisions as the 2D game (london.ts / regions.ts); 1 unit = 1 tile.
 * Models are Kenney CC0 kits (public/world3d); terraces, landmarks, buses and
 * mountains are built here from simple shapes.
 */

export interface Mover3D {
  chat?: { text: string; until: number } | null;
  badge?: string | null;
  username?: string;
  affiliation?: WorldAffiliation | null;
  id: string;
  x: number;
  y: number;
  walking: boolean;
  avatar: Avatar;
  car?: string | null;
  heading?: number;
}

// ── Rolling-log curvature: every material bends the world down away from the camera focus ──
const FOCUS = { value: new THREE.Vector3() };
/** Curvature (z, x): strong outdoors, off indoors. */
const BEND = { value: new THREE.Vector2(0.0055, 0.0012) };
/** The two tones and the rim every material is lit with; changes with the time of day. */
const TOON = { shade: { value: new THREE.Color(LIGHT.day.shade) }, lit: { value: new THREE.Color(LIGHT.day.lit) }, rim: { value: new THREE.Vector4(1, 1, 1, 0) } };
const toonTarget = new THREE.Color();
function toneTo(phase: Phase, blend = 1) {
  const l = LIGHT[phase];
  TOON.shade.value.lerp(toonTarget.set(l.shade), blend); TOON.lit.value.lerp(toonTarget.set(l.lit), blend);
  toonTarget.set(l.rim); const r = TOON.rim.value;
  r.set(r.x + (toonTarget.r - r.x) * blend, r.y + (toonTarget.g - r.y) * blend, r.z + (toonTarget.b - r.z) * blend, r.w + (l.rimPower - r.w) * blend);
}
function bend(m: THREE.Material) {
  if (m.userData.bent) return;
  m.userData.bent = true;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uFocus = FOCUS;
    sh.uniforms.uBend = BEND;
    sh.vertexShader = curvedVertexShader(sh.vertexShader);
    sh.uniforms.uShade = TOON.shade; sh.uniforms.uLit = TOON.lit; sh.uniforms.uRim = TOON.rim;
    sh.fragmentShader = toonFragment(sh.fragmentShader);
  };
  m.needsUpdate = true;
}
const CURVED_DEPTH = new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});
/** Black ink outline (inverted hull): pushed out along normals, back faces only, curved like the world. */
const INK_HULL = new THREE.MeshBasicMaterial({ color: "#120c18", side: THREE.BackSide });
INK_HULL.userData.bent = true;
INK_HULL.onBeforeCompile = (sh) => {
  sh.uniforms.uFocus = FOCUS; sh.uniforms.uBend = BEND;
  sh.vertexShader = curvedVertexShader(sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n  transformed += normalize(normal) * 0.045;"));
};
/** Give solid, upright meshes under `root` a black outline (the low-poly ink look). */
function inkOutline(root: THREE.Object3D) {
  const targets: THREE.Mesh[] = [];
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || m.userData.ink || m.userData.glass || (m as unknown as THREE.SkinnedMesh).isSkinnedMesh) return;
    const mat = m.material as THREE.Material;
    if (!mat || (mat as THREE.Material & { transparent?: boolean }).transparent || mat === INK_HULL || /ink/i.test(mat.name ?? "")) return;
    const g = m.geometry; if (!g.attributes.normal || g.attributes.position.count > 30000) return;
    g.computeBoundingBox(); const b = g.boundingBox!; if (b.max.y - b.min.y < 0.08) return; // flat ground and road paint stay clean
    targets.push(m);
  });
  for (const m of targets) { const hull = new THREE.Mesh(m.geometry, INK_HULL); hull.userData.ink = true; hull.renderOrder = -1; m.add(hull); }
}
bend(CURVED_DEPTH); bend(PROP_SOLID); bend(PROP_GLOW); FX_MATERIALS.forEach(bend);
const bendAll = (o: THREE.Object3D) =>
  o.traverse((c) => {
    const mesh = c as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = !(Array.isArray(mesh.material)?mesh.material:[mesh.material]).some(m=>m.transparent||m instanceof THREE.MeshBasicMaterial);
    mesh.customDepthMaterial = CURVED_DEPTH;
    mesh.receiveShadow = true;
    (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach(bend);
  });

let speechTextures: THREE.CanvasTexture[] | null = null;
function speechMark() {
  if (!speechTextures) {
    speechTextures = [0, 1, 2].map(frame => {
      const canvas = document.createElement("canvas");
      canvas.width = 128; canvas.height = 88;
      const ctx = canvas.getContext("2d")!;
      // Same ink-outlined, hard-shadow bubble as the phone's Messages app.
      const shape = (dx: number, dy: number) => { ctx.beginPath(); ctx.roundRect(10 + dx, 6 + dy, 100, 56, 20); ctx.moveTo(32 + dx, 58 + dy); ctx.lineTo(26 + dx, 78 + dy); ctx.lineTo(50 + dx, 60 + dy); ctx.closePath(); };
      ctx.fillStyle = "#120c18"; shape(5, 5); ctx.fill();
      ctx.fillStyle = "#fff8ec"; shape(0, 0); ctx.fill();
      ctx.lineWidth = 5; ctx.strokeStyle = "#120c18"; ctx.lineJoin = "round"; shape(0, 0); ctx.stroke();
      for (let dot = 0; dot < 3; dot++) {
        const x = 38 + dot * 23, y = 35 + (frame === dot ? -2 : 0);
        ctx.fillStyle = frame === dot ? "#6b3fa0" : "#b5a7cc";
        ctx.beginPath(); ctx.arc(x, y, frame === dot ? 6.5 : 5.5, 0, Math.PI * 2); ctx.fill();
      }
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      return texture;
    });
  }
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: speechTextures[0], transparent: true, depthWrite: false, toneMapped: false }));
  sprite.scale.set(0.88, 0.6, 1);
  sprite.position.set(0, 1.85, 0);
  sprite.visible = false;
  return sprite;
}

/** What somebody standing about does: mostly nothing much, now and then a move of their own. */
export function townMove(i: number, secs: number) {
  const beat = Math.floor((secs + i * 3.7) / 5.5), at = (secs + i * 3.7) % 5.5, r = Math.sin((beat + 1) * 12.9 + i * 78.2) * 43758.5, k = r - Math.floor(r);
  return at > 2.6 || k > 0.34 ? "idle" : (["laugh", "point", "shrug", "clap", "sway", "think", "read", "talk"] as const)[Math.floor((k / 0.34) * 8)];
}
/** Keeps a chat bubble the same readable size near the camera instead of filling the screen. */
const speechAt = new THREE.Vector3();
function sizeSpeech(sprite: THREE.Sprite, camera: THREE.Camera) {
  const near = sprite.getWorldPosition(speechAt).distanceTo(camera.position), k = Math.min(1, near / 8);
  sprite.scale.set(0.88 * k, 0.6 * k, 1); sprite.material.opacity = Math.max(0, Math.min(1, (near - 1.6) / 0.8));
}

// ── Shared materials (soft, matte, Animal Crossing-ish) ──
const MATS = new Map<string, THREE.MeshStandardMaterial>();
const mat = (c: string) => {
  let m = MATS.get(c);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color: c, ...physicalSurface(c) });
    bend(m);
    MATS.set(c, m);
  }
  return m;
};
const BOX = new RoundedBoxGeometry(1, 1, 1, 2, 0.025);
function box(g: THREE.Group, colour: string, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) {
  // x right, y up, z south (tile y). Coordinates are min/max corners.
  const m = new THREE.Mesh(BOX, mat(colour));
  m.scale.set(Math.max(0.001, x1 - x0), Math.max(0.001, y1 - y0), Math.max(0.001, z1 - z0));
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  m.castShadow = true;
  m.receiveShadow = true;
  g.add(m);
  return m;
}
function cyl(g: THREE.Group, colour: string, x: number, z: number, y0: number, y1: number, r: number, seg = 16, r2?: number) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r2 ?? r, r, y1 - y0, seg), mat(colour));
  m.position.set(x, (y0 + y1) / 2, z);
  m.castShadow = true;
  g.add(m);
  return m;
}
function roof(g: THREE.Group, colour: string, x0: number, z0: number, x1: number, z1: number, y: number, h: number) {
  // A pitched roof, ridge along x.
  const shape = new THREE.Shape();
  const d = z1 - z0;
  shape.moveTo(0, 0);
  shape.lineTo(d, 0);
  shape.lineTo(d / 2, h);
  shape.lineTo(0, 0);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: x1 - x0, bevelEnabled: false });
  const m = new THREE.Mesh(geo, mat(colour));
  m.rotation.y = Math.PI / 2;
  m.position.set(x0, y, z1);
  m.castShadow = true;
  g.add(m);
}

// ── Signs: crisp canvas-text panels (station names, shop fronts, cartoon company badges) ──
function sign(text: string, o: { bg: string; fg: string; w: number; h: number; font?: string; logo?: string | null; badge?: boolean }) {
  const H = 128;
  const W = Math.round((o.w / o.h) * H);
  const c = document.createElement("canvas");
  c.width = W * 2;
  c.height = H * 2;
  const ctx = c.getContext("2d")!;
  ctx.scale(2, 2);
  ctx.fillStyle = o.bg;
  ctx.fillRect(0, 0, W, H);
  let x = H * 0.18;
  const logo = o.logo ? logoFor(o.logo) : null;
  if (logo) {
    const s = H * 0.76;
    ctx.save();
    ctx.translate(x, (H - s) / 2);
    ctx.scale(s / 64, s / 64);
    ctx.fillStyle = logo.bg;
    ctx.beginPath();
    ctx.roundRect(0, 0, 64, 64, 14);
    ctx.fill();
    for (const sh of logo.shapes) {
      ctx.fillStyle = sh.fill;
      ctx.fill(new Path2D(sh.d));
    }
    ctx.restore();
    x += s + H * 0.14;
  }
  if (o.badge) {
    // Our own hexagon Underground badge (not the real roundel).
    const r2 = H * 0.36;
    const cx = x + r2;
    const cy = H / 2;
    ctx.fillStyle = "#2b5fd9";
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 6;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i + Math.PI / 6;
      ctx[i ? "lineTo" : "moveTo"](cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(cx - r2 * 1.1, cy - 8, r2 * 2.2, 16);
    x += r2 * 2 + H * 0.16;
  }
  ctx.fillStyle = o.fg;
  ctx.font = o.font ?? `800 ${Math.round(H * 0.46)}px system-ui, sans-serif`;
  ctx.textBaseline = "middle";
  let size = Math.round(H * 0.46);
  while (ctx.measureText(text).width > W - x - H * 0.15 && size > 16) {
    size -= 4;
    ctx.font = o.font ? o.font.replace(/\d+px/, `${size}px`) : `800 ${size}px system-ui, sans-serif`;
  }
  ctx.fillText(text, logo || o.badge ? x : Math.max(x, (W - ctx.measureText(text).width) / 2), H / 2 + 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const m = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  bend(m);
  return new THREE.Mesh(new THREE.PlaneGeometry(o.w, o.h), m);
}

// ── Kenney models ──
const loader = new GLTFLoader();
const CACHE = new Map<string, Promise<GLTF>>();
const load = (url: string) => {
  let p = CACHE.get(url);
  if (!p) {
    p = loader.loadAsync(url);
    CACHE.set(url, p);
  }
  return p;
};
/** Places a model fitted into a footprint (x, z, w, d in tiles), standing on y. */
async function place(g: THREE.Group, url: string, x: number, z: number, w: number, d: number, y = 0, rot = 0) {
  const gltf = await load(url);
  const o = gltf.scene.clone(true);
  o.rotation.y = rot;
  const bb = new THREE.Box3().setFromObject(o);
  const size = bb.getSize(new THREE.Vector3());
  const s = Math.min(w / size.x, d / size.z);
  o.scale.setScalar(s);
  const bb2 = new THREE.Box3().setFromObject(o);
  const c = bb2.getCenter(new THREE.Vector3());
  o.position.set(x + w / 2 - c.x, y - bb2.min.y, z + d / 2 - c.z);
  bendAll(o);
  g.add(o);
  return o;
}

/** The kit's compact cars need a shared real footprint, including their mirrors. */
/** Owner's LowPoly Cars pack (exported from LowPoly_Cars_01.blend); police/ambulance keep the kit models. */
const LOWPOLY_CARS: Record<string, string> = {
  sedan: "lp-04", suv: "lp-10", van: "lp-15", cab: "lp-07", taxi: "lp-07", "hatchback-sports": "lp-03", delivery: "lp-22",
  coupe: "lp-01", "coupe-yellow": "lp-02", estate: "lp-05", muscle: "lp-06", "suv-blue": "lp-11", "suv-red": "lp-19", "suv-yellow": "lp-23",
};
/** See-through glazing shared by every car and bus window. */
const GLASS = new THREE.MeshStandardMaterial({ color: "#a9c4d4", transparent: true, opacity: 0.28, roughness: 0.08, metalness: 0, depthWrite: false, side: THREE.DoubleSide });
const glassSplits = new Map<THREE.BufferGeometry, { body: THREE.BufferGeometry; glass: THREE.BufferGeometry } | null>();
/**
 * The low-poly car pack paints from one palette atlas: glazing uses the dark
 * end of its grey strip (glTF v > 0.8, u > 0.6) on the upper, upright faces.
 * Dark-bodied cars use that strip for paint too; there only the pack's own
 * glazing swatch (0.72, 0.84) counts. Glazing moves into a see-through mesh.
 */
function splitGlass(geo: THREE.BufferGeometry, matrix: THREE.Matrix4) {
  if (glassSplits.has(geo)) return glassSplits.get(geo)!;
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  const up = g.clone().applyMatrix4(matrix); up.computeBoundingBox();
  const upPos = up.getAttribute("position"), uv = g.getAttribute("uv"), box = up.boundingBox!;
  if (!uv) { glassSplits.set(geo, null); return null; }
  const h = box.max.y - box.min.y || 1, tri = upPos.count / 3;
  const broad: boolean[] = [], exact: boolean[] = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), n = new THREE.Vector3();
  let upperArea = 0, broadArea = 0;
  for (let t = 0; t < tri; t++) {
    let u = 0, v = 0, y = 0;
    for (let k = 0; k < 3; k++) { u += uv.getX(t * 3 + k) / 3; v += uv.getY(t * 3 + k) / 3; y += upPos.getY(t * 3 + k) / 3; }
    a.fromBufferAttribute(upPos, t * 3); b.fromBufferAttribute(upPos, t * 3 + 1); d.fromBufferAttribute(upPos, t * 3 + 2);
    n.subVectors(b, a).cross(d.sub(a)); const area = n.length() / 2; n.normalize();
    const upper = (y - box.min.y) / h > 0.5 && Math.abs(n.y) < 0.92;
    if (upper) upperArea += area;
    const isBroad = upper && v > 0.8 && u > 0.6;
    if (isBroad) broadArea += area;
    broad.push(isBroad);
    exact.push(Math.abs(u - 0.72) < 0.02 && Math.abs(v - 0.84) < 0.02);
  }
  const glassTri = upperArea && broadArea / upperArea > 0.45 ? exact : broad;
  if (glassTri.filter(Boolean).length < 6) { glassSplits.set(geo, null); return null; }
  const pick = (want: boolean) => {
    const out = new THREE.BufferGeometry();
    for (const [name, attr] of Object.entries(g.attributes)) {
      const src = attr as THREE.BufferAttribute, arr: number[] = [];
      for (let t = 0; t < tri; t++) if (glassTri[t] === want) for (let k = 0; k < 3; k++) for (let j = 0; j < src.itemSize; j++) arr.push(src.array[(t * 3 + k) * src.itemSize + j]);
      out.setAttribute(name, new THREE.Float32BufferAttribute(arr, src.itemSize));
    }
    return out;
  };
  const res = { body: pick(false), glass: pick(true) };
  glassSplits.set(geo, res);
  return res;
}
async function placeCar(g: THREE.Group, model: string) {
  const gltf = await load(LOWPOLY_CARS[model] ? `/world3d/cars/lowpoly/${LOWPOLY_CARS[model]}.glb?v=1` : `/world3d/cars/${model}.glb`);
  const car = gltf.scene.clone(true);
  if (LOWPOLY_CARS[model]) {
    const meshes: THREE.Mesh[] = [];
    car.traverse(o => { if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh); });
    for (const mesh of meshes) {
      mesh.updateMatrix();
      const split = splitGlass(mesh.geometry, mesh.matrix);
      if (!split) continue;
      const round = splitWheels(split.body); mesh.geometry = round?.body ?? split.body;
      for (const w of round?.wheels ?? []) { const steer = new THREE.Group(), spin = new THREE.Mesh(w.geo, mesh.material); steer.position.copy(w.at); steer.userData.wheel = { axis: "y", r: 0.24 }; spin.castShadow = true; steer.add(spin); mesh.add(steer); }
      const glass = new THREE.Mesh(split.glass, GLASS); glass.renderOrder = 2; glass.userData.glass = true;
      mesh.add(glass);
    }
  }
  // The pack's material is exported fully metallic; without an environment that renders black.
  if (LOWPOLY_CARS[model]) car.traverse(node => { const m = (node as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m && "metalness" in m && m.metalness > .2) { m.metalness = 0.05; m.roughness = 0.55; } });
  car.rotation.y = Math.PI / 2;
  const bounds = new THREE.Box3().setFromObject(car);
  const size = bounds.getSize(new THREE.Vector3());
  const fitted = new THREE.Group();
  fitted.add(car);
  fitted.scale.set(CAR_LENGTH / size.x, CAR_WIDTH / size.z, CAR_WIDTH / size.z);
  const fitBounds = new THREE.Box3().setFromObject(fitted);
  const centre = fitBounds.getCenter(new THREE.Vector3());
  fitted.position.set(-centre.x, -fitBounds.min.y, -centre.z);
  bendAll(fitted);
  g.add(fitted);
  feelCar(g, fitted);
  return fitted;
}

const GROUND: Record<string, [string, number]> = {
  g: ["#97cc70", 0.05],
  f: ["#86bf66", 0.05],
  T: ["#97cc70", 0.05],
  "-": ["#d9d5cf", 0.12],
  _: ["#ecd8a4", 0.08],
  "=": ["#586171", 0],
  ":": ["#586171", 0],
  "|": ["#cbbfa8", 0.3],
  X: ["#d6d3d2", 0.12],
  L: ["#d6d3d2", 0.12],
  B: ["#ecd8a4", 0.08],
  k: ["#8fd16f", 0.05],
};

function groundMesh(tiles: string[], highland: boolean, holes = new Set<string>(), forest = false) {
  const pos: number[] = [];
  const col: number[] = [];
  const c = new THREE.Color();
  const quad = (x0: number, z0: number, x1: number, z1: number, y: number, hex: string) => {
    c.set(hex);
    pos.push(x0, y, z0, x0, y, z1, x1, y, z1, x0, y, z0, x1, y, z1, x1, y, z0);
    for (let i = 0; i < 6; i++) col.push(c.r, c.g, c.b);
  };
  const wall = (x0: number, z0: number, x1: number, z1: number, ya: number, yb: number, hex: string) => {
    c.set(hex);
    pos.push(x0, yb, z0, x0, ya, z0, x1, ya, z1, x0, yb, z0, x1, ya, z1, x1, yb, z1);
    for (let i = 0; i < 6; i++) col.push(c.r, c.g, c.b);
  };
  tiles.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (ch === "w" || holes.has(`${x},${y}`)) return;
      const [hex0, h] = GROUND[ch] ?? (highland ? GROUND.g : ["#d6d3d2", 0.12]);
      let hex = hex0;
      // A soft checker on grass and paving, like hand-laid tiles.
      if ((x + y) % 2 && (ch === "-" || ch === "X" || ch === "L")) hex = "#cfcbc8";
      if ((x * 7 + y * 3) % 5 === 0 && (ch === "g" || ch === "T" || ch === "k")) hex = "#8ccb62";
      // Kharis Forest: bright faceted greens and a winding dirt trail.
      const n = ((x * 73856093) ^ (y * 19349663)) >>> 0;
      const wave = Math.sin(x * .33 + y * .11) + Math.cos(y * .29 - x * .07);
      if (forest && (ch === "g" || ch === "T" || ch === "f" || ch === "B")) hex = wave > .9 ? "#8dcb4b" : wave < -.9 ? "#78ba3e" : n % 7 === 0 ? "#86c647" : "#82c344";
      if (forest && ch === "-" && y < 33) hex = n % 5 === 0 ? "#a26641" : "#a96d45";
      quad(x, y, x + 1, y + 1, h, hex);
      if (!highland && !(forest && ch === "-" && y < 33) && ["-", "X", "L"].includes(ch)) {
        // Staggered sandstone flags, baked into the existing ground mesh.
        const joint = "#b3aeac";
        quad(x, y + 0.49, x + 1, y + 0.51, h + 0.002, joint);
        const seam = x + (y % 2 ? 0.3 : 0.7);
        quad(seam, y, seam + 0.018, y + 0.49, h + 0.002, joint);
        quad(x + 0.49, y + 0.51, x + 0.51, y + 1, h + 0.002, joint);
      }
      // Kerb on the south edge where paving meets road.
      const below = tiles[y + 1]?.[x];
      if (below && (GROUND[below]?.[1] ?? 0.12) < h) wall(x, y + 1, x + 1, y + 1, (GROUND[below]?.[1] ?? 0), h, "#c7bda8");
      if (row[x + 1] === "w" || row[x - 1] === "w" || tiles[y + 1]?.[x] === "w" || tiles[y - 1]?.[x] === "w") {
        if (tiles[y + 1]?.[x] === "w") wall(x, y + 1, x + 1, y + 1, -0.35, h, highland ? "#b9ad8f" : "#cfc6b6");
      }
    }),
  );
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .94, metalness: 0 });
  bend(m);
  const mesh = new THREE.Mesh(geo, m);
  mesh.receiveShadow = true;
  return mesh;
}

/** Current lane markings, zebras and stop lines use the same world positions
 * as the canvas fallback and traffic-rule collision checks. */
function roadMarkings(map: WorldMap) {
  const position: number[] = [], colour: number[] = [];
  const c = new THREE.Color();
  const paints = map.island && map.id === "city" ? (() => {
    const marks: {x:number;y:number;w:number;h:number;colour:string}[]=[];
    for (const y of [13,29]) for(let x=13;x<40;x+=3) marks.push({x,y:y-.05,w:1.6,h:.1,colour:"#f9edd5"});
    for (const x of [8,44]) for(let y=18;y<25;y+=3) marks.push({x:x-.05,y,w:.1,h:1.6,colour:"#f9edd5"});
    for(let y=25.4;y<32.7;y+=.8) marks.push({x:23,y,w:4,h:.35,colour:"#f9edd5"});
    for (const y of [9.3,16.7,25.3,32.7]) marks.push({x:12,y,w:28,h:.08,colour:"#d9bd6e"});
    return marks;
  })() : cityRoadPaint(map);
  for (const paint of paints) {
    const x = paint.x, z = paint.y, x1 = x + paint.w, z1 = z + paint.h;
    position.push(x, .018, z, x, .018, z1, x1, .018, z1, x, .018, z, x1, .018, z1, x1, .018, z);
    c.set(paint.colour);
    for (let i = 0; i < 6; i++) colour.push(c.r, c.g, c.b);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colour, 3));
  geometry.computeVertexNormals();
  const material = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  bend(material);
  return new THREE.Mesh(geometry, material);
}

type Signal3D = { post: ReturnType<typeof citySignalPosts>[number]; lamps: THREE.MeshBasicMaterial[]; pedestrian: THREE.MeshBasicMaterial; phase: string };
function streetSignals(world: THREE.Group): Signal3D[] {
  const sphere = new THREE.SphereGeometry(.12, 12, 8);
  const materials = new Map<string, { lamps: THREE.MeshBasicMaterial[]; pedestrian: THREE.MeshBasicMaterial }>();
  return citySignalPosts().map(post => {
    const key = `${post.junction.id}-${post.axis}`;
    let lighting = materials.get(key);
    if (!lighting) {
      lighting = { lamps: ["#53272c", "#54472c", "#244736"].map(color => { const m = new THREE.MeshBasicMaterial({ color, toneMapped: false }); bend(m); return m; }), pedestrian: new THREE.MeshBasicMaterial({ color: "#ff4b52", toneMapped: false }) };
      bend(lighting.pedestrian); materials.set(key, lighting);
    }
    const g = new THREE.Group(); g.position.set(post.x, 0, post.y);
    // Each head faces the driver approaching its stop line. Opposite and
    // perpendicular signals show their housing backs/sides, not another lane's green.
    g.rotation.y = post.approach === "north" ? 0 : post.approach === "south" ? Math.PI : post.approach === "east" ? -Math.PI / 2 : Math.PI / 2;
    world.add(g);
    cyl(g, "#28353e", 0, 0, .12, 2.85, .055, 8);
    box(g, "#52616c", -.33, 1.88, -.15, .33, 3.06, .21);
    box(g, "#17232b", -.29, 1.92, -.17, .29, 3.02, .235);
    lighting.lamps.forEach((material, i) => { const light = new THREE.Mesh(sphere, material); light.position.set(0, 2.82 - i * .35, .25); g.add(light); });
    box(g, "#17232b", -.22, .95, -.13, .22, 1.54, .21);
    // Small pedestrian icon: head and body glow green only during all-red.
    const walker = new THREE.Mesh(new THREE.SphereGeometry(.065, 8, 6), lighting.pedestrian);
    walker.position.set(0, 1.4, .24); g.add(walker);
    const torso = new THREE.Mesh(BOX, lighting.pedestrian); torso.scale.set(.1, .21, .035); torso.position.set(0, 1.22, .24); g.add(torso);
    return { post, lamps: lighting.lamps, pedestrian: lighting.pedestrian, phase: "" };
  });
}
function updateStreetSignals(signals: Signal3D[], now: number) {
  const colours = ["#ff4b52", "#ffd04a", "#46f09c"], dark = ["#53272c", "#54472c", "#244736"];
  for (const signal of signals) {
    const state = signalAt(signal.post.junction, now), colour = state[signal.post.axis], phase = `${colour}-${state.pedestrian}`;
    if (signal.phase === phase) continue;
    signal.phase = phase;
    signal.lamps.forEach((lamp, i) => lamp.color.set(["red", "amber", "green"][i] === colour ? colours[i] : dark[i]));
    signal.pedestrian.color.set(state.pedestrian === "walk" ? "#46f09c" : "#ff4b52");
  }
}

// ── Buildings ──
const COMMERCIAL = "/world3d/commercial/";
const MIDRISE = "abcdefghijklmn".split("").map((c) => `${COMMERCIAL}building-${c}.glb`);
const TOWERS = "abcde".split("").map((c) => `${COMMERCIAL}building-skyscraper-${c}.glb`);

const ARCH = { stone: "#f6f2ea", ink: "#263950", glass: "#95cddd", brass: "#dfb968", slate: "#4c6078" };

// Three shared, small mural textures keep street art inexpensive to draw.
const MURALS = new Map<number, THREE.MeshBasicMaterial>();
function muralMaterial(variant: number) {
  const cached = MURALS.get(variant);
  if (cached) return cached;
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 384;
  const ctx = canvas.getContext("2d")!;
  const palette = [["#143d3a", "#a5f0cb", "#ffbd82"], ["#30264c", "#d2b7ff", "#ff876c"], ["#18364e", "#83d8ec", "#f6d88e"]][variant];
  ctx.fillStyle = palette[0];
  ctx.fillRect(0, 0, 768, 384);
  // Brick seams, flowing spray strokes, and deterministic paint flecks.
  ctx.strokeStyle = "#ffffff12";
  ctx.lineWidth = 2;
  for (let y = 0; y < 384; y += 32) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(768, y); ctx.stroke();
    for (let x = (y / 32 % 2) * 48; x < 768; x += 96) {
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 32); ctx.stroke();
    }
  }
  ctx.lineCap = "round";
  for (let i = 0; i < 7; i++) {
    ctx.strokeStyle = i % 2 ? palette[1] : palette[2];
    ctx.globalAlpha = 0.24;
    ctx.lineWidth = 12 + i * 3;
    ctx.beginPath();
    ctx.moveTo(-30, 70 + i * 44);
    ctx.bezierCurveTo(220, -90 + i * 45, 480, 490 - i * 48, 800, 60 + i * 30);
    ctx.stroke();
  }
  ctx.globalAlpha = 0.55;
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = i % 2 ? palette[1] : palette[2];
    ctx.beginPath(); ctx.arc((i * 173 + variant * 37) % 768, (i * 97) % 384, 1 + i % 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.save(); ctx.translate(384, 207); ctx.rotate(-0.055);
  ctx.textAlign = "center";
  ctx.font = "italic 900 104px system-ui, sans-serif";
  ctx.lineJoin = "round";
  ctx.lineWidth = 17; ctx.strokeStyle = "#101c2b";
  const word = ["GRACE FOR ALL", "WALK IN FAITH", "LOVE GOD"][variant];
  ctx.strokeText(word, 0, 0, 670);
  ctx.fillStyle = palette[1]; ctx.fillText(word, 0, 0, 670);
  ctx.font = "700 20px system-ui, sans-serif";
  ctx.fillStyle = "#fff4df";
  ctx.fillText("KHARIS CHURCH  /  CHANGING THE WORLD WITH A TOUCH OF HIS GRACE", 0, 57);
  ctx.restore();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false });
  bend(material);
  MURALS.set(variant, material);
  return material;
}

/** Flush art panels and bronze edging stay inside existing building footprints. */
function artFrontage(g: THREE.Group, x: number, z: number, width: number, variant: number) {
  const w = Math.min(3.5, width * 0.32);
  if (w < 1.2) return;
  const cx = x + width - w / 2 - 0.25;
  box(g, ARCH.ink, cx - w / 2 - 0.08, 0.38, z - 0.06, cx + w / 2 + 0.08, 2.28, z + 0.035);
  box(g, ARCH.brass, cx - w / 2 - 0.09, 0.34, z, cx + w / 2 + 0.09, 0.4, z + 0.07);
  const mural = new THREE.Mesh(new THREE.PlaneGeometry(w, 1.75), muralMaterial(variant % 3));
  mural.position.set(cx, 1.32, z + 0.045);
  g.add(mural);
}

function architecturalPlanter(g: THREE.Group, x: number, z: number) { prop(g, "planter", x, z, { y: 0.12, scale: 0.72 }); }

let telephoneHeader: THREE.Mesh | null = null;
const TELEPHONE_ROOF = new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2);
/** Classic red street kiosk. Opaque glazing avoids costly transparent layers. */
function telephoneBox(g: THREE.Group, x: number, z: number) {
  const red = "#d52b32", trim = "#a71824", glass = "#344d51";
  const kiosk = new THREE.Group();
  kiosk.position.set(x, 0, z);
  g.add(kiosk);
  box(kiosk, "#676a65", 0.1, 0.02, 0.1, 0.9, 0.15, 0.9);
  box(kiosk, red, 0.14, 0.15, 0.14, 0.86, 0.43, 0.86);
  // Dark interior, with recessed window panes on the front and both sides.
  box(kiosk, glass, 0.17, 0.43, 0.17, 0.83, 1.94, 0.83);
  for (const side of [0.14, 0.8]) {
    box(kiosk, red, side, 0.15, 0.14, side + 0.06, 2.15, 0.2);
    box(kiosk, red, side, 0.15, 0.8, side + 0.06, 2.15, 0.86);
  }
  // Six rows and three columns of narrow red glazing bars.
  for (let row = 0; row <= 6; row++) {
    const y = 0.43 + row * 0.25;
    box(kiosk, red, 0.18, y, 0.835, 0.82, y + 0.025, 0.86);
    for (const side of [0.14, 0.835]) box(kiosk, red, side, y, 0.18, side + 0.025, y + 0.025, 0.82);
  }
  for (let column = 1; column < 3; column++) {
    const p = 0.18 + column * 0.64 / 3;
    box(kiosk, red, p, 0.43, 0.835, p + 0.022, 1.96, 0.86);
    for (const side of [0.14, 0.835]) box(kiosk, red, side, 0.43, p, side + 0.025, 1.96, p + 0.022);
  }
  box(kiosk, trim, 0.12, 1.98, 0.12, 0.88, 2.22, 0.88);
  box(kiosk, red, 0.1, 2.22, 0.1, 0.9, 2.28, 0.9);
  const roof = new THREE.Mesh(TELEPHONE_ROOF, mat(red));
  roof.position.set(0.5, 2.28, 0.5); roof.scale.set(0.4, 0.2, 0.4);
  kiosk.add(roof);
  telephoneHeader ??= sign("TELEPHONE", { bg: "#f5ead0", fg: "#332c29", w: 0.61, h: 0.14, font: "700 42px Georgia, serif" });
  for (const side of [0, -1, 1]) {
    const header = telephoneHeader.clone();
    header.position.set(side === 0 ? 0.5 : side < 0 ? 0.115 : 0.885, 2.11, side === 0 ? 0.885 : 0.5);
    header.rotation.y = side * Math.PI / 2;
    kiosk.add(header);
  }
  // Brass latch, little crest, and a visible phone silhouette behind the glass.
  box(kiosk, ARCH.brass, 0.74, 0.99, 0.867, 0.77, 1.16, 0.9);
  box(kiosk, ARCH.brass, 0.47, 2.3, 0.855, 0.53, 2.37, 0.88);
  box(kiosk, "#b7bab2", 0.28, 1.04, 0.84, 0.44, 1.4, 0.845);
  box(kiosk, "#172328", 0.3, 1.16, 0.846, 0.34, 1.37, 0.855);
}

/** Framed glazing reads clearly from the street without transparent materials. */
function facadeWindow(g: THREE.Group, x: number, y: number, z: number, w: number, h: number, side = false) {
  const pane = (colour: string, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) =>
    side ? box(g, colour, z0, y0, x0, z1, y1, x1) : box(g, colour, x0, y0, z0, x1, y1, z1);
  pane(ARCH.stone, x - 0.055, y - 0.055, z, x + w + 0.055, y + h + 0.055, z + 0.055);
  pane(ARCH.glass, x, y, z + 0.056, x + w, y + h, z + 0.075);
  pane(ARCH.stone, x + w / 2 - 0.025, y, z + 0.076, x + w / 2 + 0.025, y + h, z + 0.09);
  pane(ARCH.ink, x - 0.08, y - 0.08, z - 0.03, x + w + 0.08, y - 0.02, z + 0.12);
}

function entrance(g: THREE.Group, cx: number, front: number, accent: string, width = 0.9) {
  box(g, ARCH.stone, cx - width / 2 - 0.1, 0.14, front - 0.04, cx + width / 2 + 0.1, 1.35, front + 0.06);
  box(g, ARCH.ink, cx - width / 2, 0.15, front + 0.065, cx + width / 2, 1.27, front + 0.09);
  box(g, "#b5dce2", cx - width / 2 + 0.06, 0.46, front + 0.095, cx + width / 2 - 0.06, 1.18, front + 0.11);
  box(g, ARCH.stone, cx - 0.025, 0.16, front + 0.115, cx + 0.025, 1.26, front + 0.13);
  box(g, ARCH.brass, cx + 0.09, 0.62, front + 0.14, cx + 0.13, 0.86, front + 0.17);
  box(g, accent, cx - width / 2 - 0.22, 1.34, front - 0.08, cx + width / 2 + 0.22, 1.44, front + 0.37);
}

/** Each employer has its own architecture, so a workplace is recognisable before its sign. */
function headquarters(g: THREE.Group, t: Extract<ReturnType<typeof buildLondon>["things"][number], { kind: "building" }>, co: Company) {
  const w = t.w - 0.16;
  const d = t.h - 0.16;
  const cx = w / 2;
  const a = co.accent;
  const f = d - 0.12;
  const b = new THREE.Group();
  b.position.set(t.x + 0.08, 0, t.y + 0.08);
  g.add(b);
  const body = (colour: string, top: number, inset = 0) => box(b, colour, inset, 0.14, 0.12 + inset, w - inset, top, f - inset);
  const cornice = (y: number, inset = 0, colour = ARCH.stone) => box(b, colour, inset - 0.04, y, 0.08 + inset, w - inset + 0.04, y + 0.12, f - inset + 0.06);
  const windows = (top: number, cols = 2, start = 2.15, inset = 0) => {
    const pitch = (w - inset * 2) / cols;
    for (let y = start; y + 0.56 < top; y += 1.0)
      for (let col = 0; col < cols; col++) facadeWindow(b, inset + col * pitch + pitch * 0.2, y, f - inset, pitch * 0.6, 0.56);
    for (let z = 0.7 + inset; z < f - 0.5; z += 1.25)
      for (let y = start; y + 0.56 < top; y += 1.0) facadeWindow(b, z, y, w - inset, 0.64, 0.56, true);
  };

  switch (co.building) {
    case "tower": {
      body(ARCH.ink, 2.1);
      box(b, "#92b9ce", 0.26, 2.1, 0.4, w - 0.26, 5.85, f - 0.26);
      for (const y of [2.2, 3.2, 4.2, 5.2, 5.85]) cornice(y, 0.23, ARCH.slate);
      for (const x of [0.42, cx, w - 0.42]) box(b, ARCH.stone, x - 0.04, 2.2, f - 0.25, x + 0.04, 5.85, f - 0.18);
      box(b, a, 0.58, 5.98, 1.0, w - 0.58, 6.3, f - 0.8);
      cyl(b, ARCH.brass, cx, d / 2, 6.3, 7.05, 0.035, 8);
      break;
    }
    case "dome":
    case "courthouse": {
      body("#ded2bc", 3.45);
      box(b, ARCH.ink, 0.16, 0.25, f - 0.22, w - 0.16, 2.8, f + 0.02);
      for (const x of [0.24, 0.78, w - 0.78, w - 0.24]) {
        cyl(b, ARCH.stone, x, f + 0.12, 0.3, 2.72, 0.1, 10);
        box(b, ARCH.stone, x - 0.16, 2.67, f - 0.03, x + 0.16, 2.81, f + 0.27);
        box(b, ARCH.stone, x - 0.16, 0.2, f - 0.03, x + 0.16, 0.34, f + 0.27);
      }
      box(b, ARCH.stone, -0.02, 2.81, f - 0.15, w + 0.02, 3.04, f + 0.32);
      roof(b, ARCH.slate, -0.04, f - 0.25, w + 0.04, f + 0.4, 3.04, 0.65);
      cornice(3.45);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(w * 0.37, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(co.building === "dome" ? "#7aa39a" : ARCH.slate));
      dome.position.set(cx, 3.62, d * 0.43);
      b.add(dome);
      cyl(b, ARCH.brass, cx, d * 0.43, 3.62 + w * 0.37, 4.92, 0.055, 8);
      break;
    }
    case "barn":
    case "nursery": {
      const nursery = co.building === "nursery";
      body(nursery ? "#f2dbb8" : "#c96657", 2.9);
      roof(b, nursery ? "#78988a" : ARCH.slate, -0.03, 0.06, w + 0.03, f + 0.05, 2.9, 1.05);
      cornice(2.82);
      windows(2.9, 2, 2.05);
      if (nursery) for (let i = 0; i < 5; i++) box(b, [a, "#ffd166", "#6bc6ff", "#5fd3a5", a][i], 0.18 + i * (w - 0.36) / 5, 0.2, f + 0.025, 0.18 + (i + 0.7) * (w - 0.36) / 5, 0.9, f + 0.06);
      else {
        box(b, ARCH.stone, cx - 0.44, 3.06, f * 0.54, cx + 0.44, 3.68, f * 0.54 + 0.04);
        box(b, a, cx - 0.37, 3.13, f * 0.54 + 0.045, cx + 0.37, 3.61, f * 0.54 + 0.065);
      }
      break;
    }
    case "hospital": {
      body(ARCH.stone, 4.5);
      box(b, "#dce7e9", 0.16, 4.5, 0.35, w - 0.16, 4.8, f - 0.3);
      windows(4.5);
      for (const x of [0.08, w - 0.22]) box(b, a, x, 0.2, f - 0.015, x + 0.14, 4.46, f + 0.05);
      box(b, a, cx - 0.46, 4.85, d * 0.48, cx + 0.46, 5.74, d * 0.48 + 0.14);
      box(b, ARCH.stone, cx - 0.08, 4.99, d * 0.48 + 0.15, cx + 0.08, 5.6, d * 0.48 + 0.18);
      box(b, ARCH.stone, cx - 0.3, 5.21, d * 0.48 + 0.15, cx + 0.3, 5.37, d * 0.48 + 0.18);
      break;
    }
    case "factory": {
      body(co.id === "tesler" ? "#e4e9e8" : "#a7c3c4", 3.05);
      for (let z = 0.15; z < f - 0.5; z += 1.4) {
        roof(b, ARCH.slate, 0, z, w, Math.min(z + 1.35, f), 3.05, 0.64);
        box(b, ARCH.glass, 0.15, 3.12, z + 1.28, w - 0.15, 3.45, z + 1.31);
      }
      windows(3.05);
      box(b, a, w - 0.5, 3.05, 0.5, w - 0.2, 4.65, 0.88);
      box(b, ARCH.slate, w - 0.56, 4.65, 0.45, w - 0.14, 4.8, 0.93);
      break;
    }
    case "cinema": {
      body("#655d80", 3.65);
      for (const x of [0.16, w - 0.38]) box(b, a, x, 0.2, f, x + 0.22, 4.25, f + 0.08);
      box(b, ARCH.stone, 0.35, 3.3, f - 0.04, w - 0.35, 3.84, f + 0.09);
      box(b, a, 0.55, 3.38, f + 0.1, w - 0.55, 3.76, f + 0.13);
      box(b, a, -0.05, 1.38, f - 0.15, w + 0.05, 1.99, f + 0.49);
      for (let x = 0.12; x < w; x += 0.32) box(b, "#fff0be", x, 2.02, f + 0.38, x + 0.09, 2.12, f + 0.48);
      break;
    }
    case "bakery": {
      body("#eac9a1", 3.08);
      roof(b, "#6a7d8f", -0.03, 0.06, w + 0.03, f + 0.04, 3.08, 0.82);
      windows(3.08);
      const stripes = 8;
      for (let i = 0; i < stripes; i++) box(b, i % 2 ? ARCH.stone : a, i * w / stripes, 1.26, f - 0.05, (i + 1) * w / stripes, 1.39, f + 0.45);
      break;
    }
    case "crane": {
      body("#c49a7c", 3.45);
      windows(3.45);
      for (const y of [2.0, 3.45]) cornice(y, 0, ARCH.slate);
      const mast = w - 0.33;
      box(b, a, mast - 0.1, 0.2, 0.45, mast + 0.1, 5.35, 0.65);
      box(b, a, 0.15, 5.2, 0.36, w + 0.03, 5.4, 0.72);
      for (let y = 0.7; y < 5.1; y += 0.55) box(b, ARCH.slate, mast - 0.13, y, 0.42, mast + 0.13, y + 0.055, 0.68);
      cyl(b, ARCH.ink, 0.45, 0.54, 3.9, 5.2, 0.022, 6);
      box(b, a, 0.3, 3.7, 0.39, 0.6, 3.95, 0.69);
      break;
    }
    case "stadium": {
      body("#d9e4dc", 2.35);
      box(b, "#5c927b", 0.22, 2.36, 0.42, w - 0.22, 2.42, f - 0.4);
      for (const x of [0.08, w - 0.25]) box(b, ARCH.stone, x, 2.35, 0.12, x + 0.17, 3.12, f);
      for (const z of [0.3, f - 0.3]) {
        box(b, ARCH.slate, 0.14, 2.45, z, w - 0.14, 2.73, z + 0.2);
        for (const x of [0.25, w - 0.25]) {
          cyl(b, ARCH.slate, x, z + 0.1, 2.7, 4.3, 0.035, 6);
          box(b, "#fff0be", x - 0.18, 4.25, z, x + 0.18, 4.43, z + 0.18);
        }
      }
      break;
    }
    case "globe": {
      body("#b6ccdd", 3.3);
      windows(3.3);
      cornice(3.3);
      cyl(b, ARCH.brass, cx, d * 0.48, 3.42, 3.8, 0.1, 10);
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.77, 20, 12), mat(a));
      globe.position.set(cx, 4.45, d * 0.48);
      b.add(globe);
      for (const rotation of [0, Math.PI / 2]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.79, 0.035, 5, 28), mat(ARCH.stone));
        ring.position.copy(globe.position);
        ring.rotation.y = rotation;
        b.add(ring);
      }
      break;
    }
  }
  // A shared street-level language: pale plinth, shaded double doors and a crisp fascia.
  box(b, ARCH.slate, 0, 0.14, f - 0.03, w, 0.27, f + 0.06);
  if (co.building !== "cinema") box(b, a, 0.02, 1.48, f - 0.03, w - 0.02, 1.98, f + 0.11);
  entrance(b, cx, f + 0.03, co.building === "bakery" ? ARCH.slate : a);
}

/** A glazed learning pavilion and a sawtooth-roof workshop anchor the Study Quarter. */
function studyQuarterBuilding(g: THREE.Group, t: Extract<ReturnType<typeof buildLondon>["things"][number], { kind: "building" }>) {
  const w = t.w - 0.16;
  const d = t.h - 0.16;
  const maker = t.id === "makerspace";
  const accent = maker ? "#2c7f86" : "#755ab5";
  const b = new THREE.Group();
  b.position.set(t.x + 0.08, 0, t.y + 0.08);
  g.add(b);
  box(b, maker ? "#c58365" : "#e2dbef", 0, 0.15, 0, w, 3.25, d - 0.12);
  box(b, ARCH.stone, -0.04, 0.15, -0.04, w + 0.04, 0.32, d);
  box(b, ARCH.stone, -0.04, 3.2, -0.04, w + 0.04, 3.38, d);
  // A tall transparent-looking study frontage, in warm pale frames.
  for (let x = 0.35; x < w - 1; x += 1.35) facadeWindow(b, x, 0.7, d - 0.1, 0.96, 1.65);
  for (let z = 0.5; z < d - 0.7; z += 1.3) facadeWindow(b, z, 0.8, w, 0.88, 1.5, true);
  box(b, accent, 0.12, 2.56, d - 0.04, w - 0.12, 3.08, d + 0.08);
  entrance(b, w / 2, d - 0.02, accent, 1.1);
  if (maker) {
    for (let z = 0.12; z < d - 1; z += 1.5) {
      roof(b, ARCH.slate, 0, z, w, z + 1.4, 3.38, 0.75);
      box(b, ARCH.glass, 0.2, 3.47, z + 1.32, w - 0.2, 3.83, z + 1.36);
    }
    for (const x of [0.25, w - 0.4]) box(b, accent, x, 0.3, d - 0.04, x + 0.15, 3.2, d + 0.04);
  } else {
    // Roof garden and timber pergola remain inside the existing building footprint.
    box(b, "#8fb794", 0.35, 3.38, 0.35, w - 0.35, 3.51, d - 0.35);
    for (const x of [0.45, w - 0.55]) for (const z of [0.45, d - 0.55]) box(b, "#b7946b", x, 3.5, z, x + 0.1, 4.2, z + 0.1);
    for (let x = 0.4; x < w - 0.3; x += 0.55) box(b, "#c9aa7e", x, 4.16, 0.4, x + 0.12, 4.28, d - 0.35);
    for (const x of [0.5, w - 1.4]) {
      box(b, ARCH.stone, x, 3.51, 0.6, x + 0.85, 3.77, 1.35);
      box(b, "#6eaa7d", x + 0.08, 3.77, 0.68, x + 0.77, 4.0, 1.27);
    }
  }
  const plaque = sign(maker ? "MAKERSPACE" : "STUDY QUARTER", { bg: accent, fg: "#ffffff", w: w - 0.8, h: 0.4 });
  plaque.position.set(w / 2, 2.82, d + 0.1);
  b.add(plaque);
}

/** Visual wayfinding follows the lobby's existing walkable interaction areas. */
function learningLobby(g: THREE.Group, map: WorldMap) {
  const welcome = sign(map.sign?.text ?? "Study Quarter · learn, work, grow", { bg: "#2b5fd9", fg: "#ffffff", w: 7, h: 0.65 });
  welcome.position.set(13, 2.2, 5.8);
  g.add(welcome);

  // The cabinet sits just behind the awards portal; the approach remains open.
  box(g, ARCH.ink, 3.85, 0.15, 4.05, 6.15, 0.65, 4.94);
  box(g, "#e6d2a5", 3.85, 0.65, 4.05, 6.15, 0.73, 4.94);
  box(g, "#46616c", 3.95, 0.73, 4.06, 6.05, 1.86, 4.14);
  for (const x of [3.85, 6.04]) box(g, ARCH.brass, x, 0.73, 4.05, x + 0.11, 1.92, 4.94);
  box(g, ARCH.ink, 3.8, 1.9, 4.01, 6.2, 2.03, 4.98);
  // A sculpted cup with handles, stem and a dark engraved plinth.
  box(g, ARCH.ink, 4.66, 0.74, 4.33, 5.34, 0.88, 4.8);
  cyl(g, ARCH.brass, 5, 4.56, 0.88, 1.1, 0.09, 12);
  cyl(g, "#e8c36d", 5, 4.56, 1.1, 1.59, 0.14, 16, 0.35);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.035, 6, 20), mat("#ffe2a0"));
  rim.position.set(5, 1.59, 4.56);
  rim.rotation.x = Math.PI / 2;
  g.add(rim);
  for (const x of [4.67, 5.33]) {
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.045, 6, 16), mat(ARCH.brass));
    handle.position.set(x, 1.35, 4.56);
    g.add(handle);
  }
  const awards = sign("YOUR AWARDS", { bg: ARCH.ink, fg: "#ffe2a0", w: 2.5, h: 0.38 });
  awards.position.set(5, 2.25, 4.96);
  g.add(awards);

  for (const desk of [
    { x: 2, cx: 4, accent: "#2b5fd9", rug: "#d8e5ee", title: "STUDY DESKS", subtitle: "Choose a subject · earn XP" },
    { x: 20, cx: 22, accent: "#247b69", rug: "#dce9de", title: "CAREERS DESK", subtitle: "Simulated work experience" },
  ]) {
    box(g, desk.rug, desk.x + 0.1, 0.03, 17.1, desk.x + 3.9, 0.045, 18.9);
    for (const x of [desk.x + 0.1, desk.x + 3.8]) box(g, "#b8a184", x, 0.15, 16.05, x + 0.1, 2.2, 16.15);
    box(g, desk.accent, desk.x + 0.1, 1.82, 16.03, desk.x + 3.9, 2.3, 16.19);
    const title = sign(desk.title, { bg: desk.accent, fg: "#ffffff", w: 3.5, h: 0.36 });
    title.position.set(desk.cx, 2.07, 16.21);
    g.add(title);
    const subtitle = sign(desk.subtitle, { bg: "#f6f2ea", fg: ARCH.ink, w: 3.5, h: 0.28 });
    subtitle.position.set(desk.cx, 1.65, 16.21);
    g.add(subtitle);
    // Small coloured books on the existing table connect each sign to its desk.
    for (let i = 0; i < 3; i++) box(g, [desk.accent, ARCH.brass, "#ce8b77"][i], desk.x + 0.3, 0.84 + i * 0.08, 16.28, desk.x + 0.86, 0.91 + i * 0.08, 16.65);
  }
}

function terrace(g: THREE.Group, t: { x: number; y: number; w: number; h: number; id: string; height?: number }, highland: boolean) {
  const seed = t.x * 7 + t.y * 13;
  const x0 = t.x + 0.08;
  const z0 = t.y + 0.08;
  const w = t.w - 0.16;
  const d = t.h - 0.16;
  const wall = highland ? ["#f2ead8", "#e6dcc6", "#efe6d4"][seed % 3] : ["#b9634a", "#a65840", "#d8be92", "#ead9bd", "#c26b4f"][seed % 5];
  const roofC = highland || seed % 3 ? "#4d5862" : "#65534f";
  const floors = highland ? 2 : Math.max(2, Math.min(4, Math.round(t.height ?? 3)));
  const top = 0.15 + floors * 0.95;
  box(g, wall, x0, 0, z0 + 0.25, x0 + w, top, z0 + d);
  box(g, "#877e77", x0, 0.12, z0 + d - 0.03, x0 + w, 0.27, z0 + d + 0.04);
  box(g, "#f6f2ea", x0 - 0.04, top - 0.12, z0 + d - 0.06, x0 + w + 0.04, top, z0 + d + 0.04);
  if (!highland) {
    for (let floor = 1; floor < floors; floor++) box(g, "#e8d5ba", x0, 0.11 + floor * 0.95, z0 + d - 0.02, x0 + w, 0.18 + floor * 0.95, z0 + d + 0.04);
    for (const x of [x0, x0 + w - 0.12])
      for (let y = 0.28; y < top - 0.2; y += 0.35) box(g, "#e8d5ba", x, y, z0 + d - 0.015, x + 0.12, y + 0.2, z0 + d + 0.045);
  }
  roof(g, roofC, x0 - 0.05, z0 + 0.2, x0 + w + 0.05, z0 + d + 0.05, top, 0.48);
  // Slate courses break up the broad, flat roof surface from the game camera.
  for (let course=1;course<5;course++) {
    const z=z0+d/2+(d/2)*course/5;
    const height=top+0.48*(1-course/5);
    box(g,"#778087",x0,height,z,x0+w,height+0.018,z+0.025);
  }
  const bays = Math.max(2, Math.round(w / 1.3));
  const bw = w / bays;
  const door = ["#1b3a6b", "#2d6a4f", "#2a2730", "#c8322d"][seed % 4];
  for (let b = 0; b < bays; b++) {
    if (b % 2 === 0) {
      const cx = x0 + b * bw + 0.15;
      box(g, highland ? "#c9bfaa" : "#8c4433", cx, top + 0.3, z0 + d * 0.45, cx + 0.35, top + 1.2, z0 + d * 0.45 + 0.3);
      box(g, "#d8cbb6", cx - 0.035, top + 1.16, z0 + d * 0.45 - 0.035, cx + 0.385, top + 1.27, z0 + d * 0.45 + 0.335);
    }
    for (let f = 0; f < floors; f++) {
      const y0 = 0.15 + f * 0.95;
      const wx0 = x0 + b * bw + bw * 0.28;
      const wx1 = x0 + b * bw + bw * 0.72;
      const zf = z0 + d;
      if (f === 0 && b === Math.floor(bays / 2)) {
        box(g, door, wx0, y0, zf - 0.02, wx1, y0 + 0.72, zf + 0.03);
        box(g, "#f6f2ea", wx0 - 0.05, y0 + 0.72, zf - 0.02, wx1 + 0.05, y0 + 0.8, zf + 0.04);
        box(g, "#f6f2ea", wx0 - 0.05, y0, zf, wx0, y0 + 0.72, zf + 0.05);
        box(g, "#f6f2ea", wx1, y0, zf, wx1 + 0.05, y0 + 0.72, zf + 0.05);
        box(g, ARCH.brass, wx1 - 0.07, y0 + 0.31, zf + 0.035, wx1 - 0.035, y0 + 0.37, zf + 0.065);
        box(g, "#c9bba2", wx0 - 0.09, 0.12, zf, wx1 + 0.09, 0.18, zf + 0.19);
        continue;
      }
      box(g, "#f6f2ea", wx0 - 0.05, y0 + 0.18, zf - 0.02, wx1 + 0.05, y0 + 0.78, zf + 0.02);
      box(g, (seed+b+f)%3===0?"#c4b284":"#465967", wx0, y0 + 0.23, zf - 0.01, wx1, y0 + 0.73, zf + 0.03);
      box(g, "#f6f2ea", wx0, y0 + 0.47, zf - 0.01, wx1, y0 + 0.49, zf + 0.04);
      box(g, "#f6f2ea", (wx0 + wx1) / 2 - 0.015, y0 + 0.23, zf + 0.025, (wx0 + wx1) / 2 + 0.015, y0 + 0.73, zf + 0.045);
      box(g, "#d4c5ac", wx0 - 0.08, y0 + 0.14, zf - 0.02, wx1 + 0.08, y0 + 0.2, zf + 0.12);
      if (!highland && f===1) {
        box(g,"#4b6254",wx0-0.04,y0+0.09,zf+0.04,wx1+0.04,y0+0.23,zf+0.2);
        box(g,"#79916a",wx0,y0+0.23,zf+0.06,wx1,y0+0.31,zf+0.17);
      }
    }
  }
}

/** Familiar high-street places get their own frontage rather than a generic office. */
function restaurantShop(g: THREE.Group, t: Extract<ReturnType<typeof buildLondon>["things"][number], { kind: "building" }>) {
  const identity = `${t.id} ${t.label ?? ""}`.toLowerCase();
  const coffee = identity.includes("starbucks"), chicken = identity.includes("kfc"), burgers = identity.includes("mcdonald");
  if (!coffee && !chicken && !burgers) return false;
  const x = t.x + 0.12, z = t.y + 0.12, w = t.w - 0.24, d = t.h - 0.24;
  const accent = coffee ? "#006241" : chicken ? "#b72025" : "#c92627";
  const trim = burgers ? "#ffc72c" : "#fff7e9";
  const name = coffee ? "STARBUCKS" : chicken ? "KFC" : "McDonald's";
  const h = coffee ? 2.55 : 2.8;
  box(g, coffee ? "#e7d8bc" : "#e9e2d8", x, 0.12, z, x + w, h, z + d);
  box(g, "#302e30", x - 0.06, h, z - 0.06, x + w + 0.06, h + 0.18, z + d + 0.06);
  // Deep glazing, solid mullions and a separate entrance give the frontage depth.
  for (let i = 0; i < 3; i++) {
    const x0 = x + 0.18 + i * w / 3;
    const x1 = Math.min(x + w - 0.18, x0 + w / 3 - 0.2);
    box(g, "#344e55", x0, 0.35, z + d - 0.06, x1, 1.85, z + d + 0.03);
    box(g, "#9ec6c9", x0 + 0.06, 0.42, z + d + 0.035, x1 - 0.06, 1.77, z + d + 0.045);
    box(g, "#edf3e8", x0, 1.02, z + d + 0.05, x1, 1.07, z + d + 0.08);
  }
  const doorX = x + w / 2;
  box(g, "#233e42", doorX - 0.32, 0.14, z + d + 0.05, doorX + 0.32, 1.88, z + d + 0.1);
  box(g, "#bbd9d6", doorX - 0.25, 0.27, z + d + 0.105, doorX + 0.25, 1.75, z + d + 0.12);
  box(g, "#f2e9ce", doorX + 0.13, 0.8, z + d + 0.12, doorX + 0.18, 1.1, z + d + 0.16);
  box(g, accent, x - 0.04, 1.96, z + d - 0.05, x + w + 0.04, 2.55, z + d + 0.18);
  const board = sign(name, { bg: accent, fg: trim, w: Math.max(1.8, w - 0.4), h: 0.43 });
  board.position.set(x + w / 2, 2.25, z + d + 0.19);
  g.add(board);
  box(g, accent, x - 0.05, 1.82, z + d + 0.06, x + w + 0.05, 1.94, z + d + 0.55);
  if (chicken) {
    // Red and cream awning stripes and a bold bucket-shaped roof sign.
    for (let i = 0; i < 8; i++) box(g, i % 2 ? "#fff7e9" : accent, x + i * w / 8, 1.83, z + d + 0.1, x + (i + 1) * w / 8, 1.96, z + d + 0.56);
    cyl(g, "#fff7e9", x + w * 0.75, z + d * 0.45, h + 0.18, h + 0.9, 0.46, 20, 0.6);
    const bucket = sign("KFC", { bg: accent, fg: "#ffffff", w: 0.76, h: 0.34 });
    bucket.position.set(x + w * 0.75, h + 0.58, z + d * 0.45 + 0.55);
    g.add(bucket);
  } else if (burgers) {
    // Raised golden arches read clearly even when the shop is behind the player.
    const arches = sign("M", { bg: accent, fg: "#ffc72c", w: 1.3, h: 1.05, font: "900 100px system-ui, sans-serif" });
    arches.position.set(x + w * 0.23, h + 0.72, z + d * 0.6);
    g.add(arches);
    box(g, "#ffc72c", x, 0.13, z + d + 0.08, x + w, 0.25, z + d + 0.22);
  } else {
    roof(g, "#344d3e", x - 0.04, z - 0.04, x + w + 0.04, z + d * 0.7, h + 0.18, 0.65);
    for (const xx of [x + 0.22, x + w - 0.22]) cyl(g, "#3c6e45", xx, z + d + 0.18, 0.1, 0.56, 0.19, 12);
  }
  return true;
}

async function building(g: THREE.Group, t: Extract<ReturnType<typeof buildLondon>["things"][number], { kind: "building" }>) {
  if (t.id === "district-kharis-church")
    return place(g, "/world3d/spurgeons-college.glb?v=2", t.x, t.y, t.w, t.h, 0, Math.PI);
  const x0 = t.x + 0.08;
  const z0 = t.y + 0.08;
  const w = t.w - 0.16;
  const d = t.h - 0.16;
  const seed = t.x * 7 + t.y * 13;
  box(g, "#e9e1d0", x0 - 0.05, 0, z0 - 0.05, x0 + w + 0.05, 0.13, z0 + d + 0.05);
  if (t.id.startsWith("hotel-")) {
    const front = z0 + d - 0.65;
    const accent = t.accent ?? "#315b50";
    const top = t.height;
    box(g, "#aa715a", x0, 0.15, z0, x0+w, top, front);
    for (const edge of [x0, x0+w-0.22]) box(g, "#dbc8a8", edge, 0.15, z0, edge+0.22, top, front+0.04);
    for (let level = 0; level < 4; level++) {
      const height = 0.65+level*1.25;
      box(g, "#dccbac", x0-0.04, height-0.25, front, x0+w+0.04, height-0.16, front+0.13);
      for (let bay = 0; bay < 4; bay++) {
        if (level===0 && (bay===1 || bay===2)) continue;
        facadeWindow(g,x0+0.38+bay*1.3,height,front+0.05,0.75,0.85);
      }
    }
    box(g, "#e3d3b7", x0-0.08, top, z0-0.04, x0+w+0.08, top+0.18, front+0.12);
    roof(g,"#46535b",x0-0.1,z0-0.1,x0+w+0.1,front+0.1,top+0.18,0.8);
    entrance(g,x0+w/2,front+0.07,accent,1.4);
    // Shallow, ascending stone treads sit within the reserved building plot.
    for(let step=0;step<4;step++) box(g,"#cfbba0",x0+w/2-1,0.03,front+0.13+step*0.12,x0+w/2+1,0.19-step*0.035,front+0.25+step*0.12);
    const board=sign(t.label ?? "Hotel",{bg:accent,fg:"#f8e6b4",w:w-0.6,h:0.55});
    board.position.set(x0+w/2,2.1,front+0.16);g.add(board);
    for(const edge of [x0+0.28,x0+w-0.28]) architecturalPlanter(g,edge,front+0.1);
    return;
  }
  if (t.id === "district-kharis-church") {
    const stone = "#d8d0bf", highlight = "#eee8da", shadow = "#aaa08c", roofColour = "#49434c";
    const front = z0 + d - 0.55, top = t.height, cx = x0 + w / 2;
    // Broad stone plinth and dressed facade, matching the Walker House
    // reference: pale ashlar, tall sash windows, a raised centre and parapet.
    box(g, shadow, x0, 0.12, z0, x0 + w, top, z0 + d);
    box(g, stone, x0 + 0.22, 0.25, z0 + 0.15, x0 + w - 0.22, top - 0.18, front);
    box(g, highlight, x0 - 0.08, 0.12, z0 - 0.08, x0 + w + 0.08, 0.34, z0 + d + 0.08);
    box(g, shadow, x0 - 0.06, 0.34, z0 - 0.06, x0 + w + 0.06, 0.45, z0 + d + 0.06);
    for (const level of [0.3, 2.2, 4.05]) box(g, highlight, x0 + 0.08, level, z0 + 0.08, x0 + w - 0.08, level + 0.16, front + 0.12);
    // Corner quoins and vertical stone piers articulate the otherwise long facade.
    for (const edge of [x0 + 0.08, x0 + w - 0.34]) {
      box(g, highlight, edge, 0.42, front + 0.02, edge + 0.26, top - 0.14, front + 0.2);
      for (let y = 0.58; y < top - 0.2; y += 0.38)
        box(g, y % 0.76 < 0.3 ? stone : highlight, edge - 0.04, y, front + 0.19, edge + 0.3, y + 0.08, front + 0.26);
    }
    for (const level of [0.55, 2.45]) {
      const windowHeight = level === 0.55 ? 1.05 : 1.25;
      for (let bay = 0; bay < 7; bay++) {
        const wx = x0 + 0.65 + bay * (w - 1.3) / 7;
        if (level === 0.55 && bay === 3) continue;
        facadeWindow(g, wx, level, front + 0.08, 0.82, windowHeight);
        // Sash rails, stone lintel, sill and side jambs.
        box(g, highlight, wx - 0.1, level + windowHeight + 0.04, front + 0.06, wx + 0.92, level + windowHeight + 0.14, front + 0.24);
        box(g, highlight, wx - 0.1, level - 0.12, front + 0.03, wx + 0.92, level - 0.03, front + 0.25);
        box(g, stone, wx + 0.37, level + windowHeight * 0.48, front + 0.096, wx + 0.45, level + windowHeight * 0.53, front + 0.12);
      }
    }
    // Side elevations also receive the reference's tall sash windows and
    // projecting stone string-courses, so the building reads from the road.
    for (const sideX of [x0 + 0.02, x0 + w - 0.1]) {
      for (const level of [0.62, 2.5]) for (let bay = 0; bay < 4; bay++)
        facadeWindow(g, z0 + 0.65 + bay * (d - 1.3) / 4, level, sideX, 0.72, level === 0.62 ? 1.02 : 1.2, true);
      for (const level of [0.32, 2.2, 4.05])
        box(g, highlight, sideX - 0.04, level, z0 + 0.08, sideX + 0.13, level + 0.15, z0 + d - 0.1);
    }
    // Pale rooftop balustrade across both wings, with square end piers.
    box(g, highlight, x0 + 0.15, top, z0 + 0.16, cx - 2.1, top + 0.12, z0 + 0.34);
    box(g, highlight, cx + 2.1, top, z0 + 0.16, x0 + w - 0.15, top + 0.12, z0 + 0.34);
    for (const [left, right] of [[x0 + 0.2, cx - 2.1], [cx + 2.1, x0 + w - 0.2]]) {
      for (let x = left; x < right; x += 0.3)
        box(g, highlight, x, top + 0.12, z0 + 0.2, x + 0.07, top + 0.46, z0 + 0.3);
      box(g, highlight, left - 0.08, top + 0.46, z0 + 0.14, right + 0.04, top + 0.57, z0 + 0.36);
    }
    // Central entrance pavilion with the raised roofline and balustrade from the reference.
    box(g, highlight, cx - 2.1, 4.17, z0 + 0.35, cx + 2.1, 4.55, front + 0.25);
    box(g, stone, cx - 1.65, 4.52, z0 + 0.75, cx + 1.65, top + 0.9, front - 0.5);
    for (const wx of [cx - 1.18, cx + 0.35]) {
      facadeWindow(g, wx, 5.0, front - 0.48, 0.72, 1.04);
      box(g, highlight, wx - 0.13, 6.08, front - 0.53, wx + 0.85, 6.21, front - 0.3);
    }
    box(g, roofColour, cx - 2, top + 0.88, z0 + 0.55, cx + 2, top + 1.15, front - 0.25);
    for (let x = cx - 1.6; x <= cx + 1.61; x += 0.53) {
      box(g, highlight, x, top + 1.15, z0 + 0.62, x + 0.09, top + 1.48, z0 + 0.72);
      cyl(g, highlight, x + 0.045, z0 + 0.67, top + 1.48, top + 1.56, 0.055, 8);
    }
    box(g, highlight, cx - 1.82, top + 1.5, z0 + 0.58, cx + 1.82, top + 1.61, z0 + 0.75);
    box(g, roofColour, cx - 1.75, top + 1.61, z0 + 0.58, cx + 1.75, top + 1.75, z0 + 0.75);
    // Stone chimneys and ornamental finials echo the original roof silhouette.
    for (const [offset, height] of [[-5.1, 0.9], [-3.55, 0.68], [3.55, 0.68], [5.1, 0.9]]) {
      const px = cx + offset;
      box(g, shadow, px - 0.22, top + 0.08, z0 + 0.36, px + 0.22, top + height, z0 + 0.76);
      box(g, highlight, px - 0.3, top + height, z0 + 0.3, px + 0.3, top + height + 0.16, z0 + 0.82);
      for (const sx of [px - 0.13, px + 0.04])
        box(g, stone, sx, top + height + 0.16, z0 + 0.42, sx + 0.09, top + height + 0.56, z0 + 0.68);
    }
    // Main doorway faces the southern forecourt.
    box(g, shadow, cx - 0.72, 0.17, front + 0.12, cx + 0.72, 2.35, front + 0.2);
    box(g, "#242027", cx - 0.56, 0.19, front + 0.21, cx + 0.56, 2.18, front + 0.26);
    box(g, "#cab88b", cx - 0.04, 0.19, front + 0.27, cx + 0.04, 2.18, front + 0.3);
    for (let step = 0; step < 5; step++) box(g, highlight, cx - 1.5, 0.035 + step * 0.01, front + 0.28 + step * 0.24, cx + 1.5, 0.13 + step * 0.01, front + 0.48 + step * 0.24);
    const plaque = sign("KHARIS CHURCH", { bg: "#6d45a2", fg: "#fffdf7", w: 4.6, h: 0.62 });
    plaque.position.set(cx, 3.55, front + 0.16);
    g.add(plaque);
    for (const edge of [x0 + 0.35, x0 + w - 0.35]) {
      box(g, highlight, edge, 0.1, front + 0.18, edge + 0.08, 0.86, front + 0.24);
      for (let y = 0.45; y < 0.86; y += 0.13)
        box(g, shadow, edge - 0.01, y, front + 0.25, edge + 0.09, y + 0.035, front + 0.29);
    }
    return;
  }
  if (restaurantShop(g, t)) return;
  if (t.style === "terrace") return terrace(g, t, false);
  const co = t.companyId ? COMPANIES.find((c) => c.id === t.companyId) : null;
  if (co) return headquarters(g, t, co);
  if (t.id === "makerspace" || t.id === "study-club") return studyQuarterBuilding(g, t);
  const jobs: Promise<unknown>[] = [];
  if (t.style === "office" || t.style === "stone" || t.style === "company" || t.style === "glass") {
    const lib = t.style === "glass" || t.style === "company" ? TOWERS : MIDRISE;
    const cols = Math.max(1, Math.round(w / 3.2));
    const rows = Math.max(1, Math.round(d / 3.6));
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) jobs.push(place(g, lib[(seed + r * 3 + c) % lib.length], x0 + (c * w) / cols, z0 + (r * d) / rows, w / cols, d / rows, 0.13));
    if (t.style === "company") box(g, t.accent ?? "#c8322d", x0 + 0.1, 0.12, z0 + d - 0.12, x0 + w - 0.1, 0.9, z0 + d + 0.02);
  } else {
    const cols = Math.max(1, Math.round(w / 2.2));
    for (let c = 0; c < cols; c++) jobs.push(place(g, MIDRISE[(seed + c * 5) % MIDRISE.length], x0 + (c * w) / cols, z0, w / cols, d, 0.13));
    if (t.style === "shop") box(g, ["#2d6a4f", "#c8322d", "#1b3a6b", "#1f5f8b"][t.x % 4], x0 + 0.1, 1.05, z0 + d - 0.02, x0 + w - 0.1, 1.18, z0 + d + 0.55);
  }
  await Promise.all(jobs);
}

function landmark(g: THREE.Group, t: Extract<ReturnType<typeof buildLondon>["things"][number], { kind: "landmark" }>) {
  const { x, y: z, w, h: d, name } = t;
  const GOLDEN = "#d9b45a";
  const cx = x + w / 2;
  const cz = z + d / 2;
  switch (name) {
    case "big-ben": {
      // Elizabeth Tower: stepped Portland-stone shaft, ornate clock stage,
      // open belfry, slate roof and gold corner pinnacles.
      const x0 = x + 0.25;
      const z0 = z + 0.25;
      const x1 = x + w - 0.25;
      const z1 = z + d - 0.25;
      const stone = "#c6b59a", paleStone = "#e0d2b7", shadow = "#958671", gilt = "#c6a460";
      const side = x1 - x0;
      box(g, shadow, x0 - 0.12, 0, z0 - 0.12, x1 + 0.12, 0.32, z1 + 0.12);
      box(g, paleStone, x0 - 0.06, 0.32, z0 - 0.06, x1 + 0.06, 0.48, z1 + 0.06);
      box(g, stone, x0, 0.48, z0, x1, 6.3, z1);
      // Vertical corner piers and narrow inset panels break up the plain shaft.
      for (const [px, pz] of [[x0, z0], [x1 - 0.14, z0], [x0, z1 - 0.14], [x1 - 0.14, z1 - 0.14]]) {
        box(g, paleStone, px, 0.52, pz, px + 0.14, 6.22, pz + 0.14);
        box(g, shadow, px + 0.045, 0.72, pz + 0.045, px + 0.095, 5.96, pz + 0.095);
      }
      for (const yy of [1.55, 3.08, 4.61, 6.18]) {
        box(g, paleStone, x0 - 0.06, yy, z0 - 0.06, x1 + 0.06, yy + 0.13, z1 + 0.06);
        box(g, shadow, x0 + 0.15, yy - 0.1, z1 + 0.015, x1 - 0.15, yy - 0.055, z1 + 0.045);
      }
      // Tall louvred windows repeat up the tower on each visible face.
      for (const yy of [0.9, 2.4, 3.93, 5.18]) {
        for (const [px, pz, ry] of [[cx, z1 + 0.03, 0], [cx, z0 - 0.03, Math.PI], [x1 + 0.03, cz, Math.PI / 2], [x0 - 0.03, cz, -Math.PI / 2]] as const) {
          const window = box(g, "#344653", px - 0.16, yy, pz - 0.015, px + 0.16, yy + 0.48, pz + 0.015);
          window.rotation.y = ry;
          const lintel = box(g, paleStone, px - 0.21, yy + 0.48, pz - 0.04, px + 0.21, yy + 0.55, pz + 0.04);
          lintel.rotation.y = ry;
        }
      }
      // Clock stage has a deep moulded surround and a readable ivory dial.
      box(g, shadow, x0 - 0.13, 6.32, z0 - 0.13, x1 + 0.13, 8.16, z1 + 0.13);
      box(g, paleStone, x0 - 0.07, 6.38, z0 - 0.07, x1 + 0.07, 8.1, z1 + 0.07);
      box(g, gilt, x0 - 0.035, 6.48, z0 - 0.035, x1 + 0.035, 8.02, z1 + 0.035);
      const r = Math.max(0.32, side * 0.34);
      const face = (px: number, pz: number, ry: number) => {
        const f = new THREE.Group();
        f.position.set(px, 7.3, pz);
        f.rotation.y = ry;
        const outer = new THREE.Mesh(new THREE.CircleGeometry(r * 1.12, 32), mat("#263b3f"));
        f.add(outer);
        const ring = new THREE.Mesh(new THREE.RingGeometry(r * 1.02, r * 1.12, 32), mat("#d7bd7d"));
        ring.position.z = 0.015;
        f.add(ring);
        const disc = new THREE.Mesh(new THREE.CircleGeometry(r, 32), mat("#f2e8cc"));
        disc.position.z = 0.025;
        f.add(disc);
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          const tick = box(f, "#27353b", Math.cos(a) * r * 0.82 - 0.025, Math.sin(a) * r * 0.82 - 0.04, 0.04, Math.cos(a) * r * 0.82 + 0.025, Math.sin(a) * r * 0.82 + 0.04, 0.055);
          tick.rotation.z = a;
        }
        const hand1 = new THREE.Mesh(new THREE.PlaneGeometry(r * 0.08, r * 0.75), mat("#1b1622"));
        hand1.position.set(0, r * 0.32, 0.065);
        f.add(hand1);
        const hand2 = new THREE.Mesh(new THREE.PlaneGeometry(r * 0.55, r * 0.08), mat("#1b1622"));
        hand2.position.set(r * 0.25, 0, 0.07);
        f.add(hand2);
        const pin = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), mat("#c6a460"));
        pin.position.z = 0.08;
        f.add(pin);
        g.add(f);
      };
      face(cx, z1 + 0.095, 0);
      face(cx, z0 - 0.095, Math.PI);
      face(x1 + 0.095, cz, Math.PI / 2);
      face(x0 - 0.095, cz, -Math.PI / 2);
      // Belfry: a pierced arcade, louvres, roof cornice and steep slate spire.
      box(g, paleStone, x0 - 0.1, 8.16, z0 - 0.1, x1 + 0.1, 8.35, z1 + 0.1);
      box(g, "#3d4542", x0 + 0.1, 8.42, z0 + 0.1, x1 - 0.1, 9.2, z1 - 0.1);
      for (const [px, pz, ry] of [[cx, z1 + 0.13, 0], [cx, z0 - 0.13, Math.PI], [x1 + 0.13, cz, Math.PI / 2], [x0 - 0.13, cz, -Math.PI / 2]] as const) {
        const face = new THREE.Group(); face.position.set(px, 8.48, pz); face.rotation.y = ry; g.add(face);
        box(face, "#b9aa8c", -0.32, 0, -0.035, -0.22, 0.56, 0.035);
        box(face, "#b9aa8c", 0.22, 0, -0.035, 0.32, 0.56, 0.035);
        box(face, "#b9aa8c", -0.32, 0.52, -0.035, 0.32, 0.62, 0.035);
        for (const px2 of [-0.24, -0.08, 0.08, 0.24]) box(face, "#d5c9ad", px2, 0.06, -0.04, px2 + 0.035, 0.48, 0.04);
      }
      box(g, gilt, x0 - 0.18, 9.2, z0 - 0.18, x1 + 0.18, 9.38, z1 + 0.18);
      const sp = cyl(g, "#3e4a60", cx, cz, 9.38, 12.05, 0.01, 4, side * 0.7);
      sp.rotation.y = Math.PI / 4;
      for (const [px, pz] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) {
        cyl(g, gilt, px, pz, 8.14, 9.72, 0.015, 6, 0.1);
        const finial = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), mat("#d9b45a"));
        finial.position.set(px, 9.78, pz); g.add(finial);
      }
      cyl(g, "#ffd166", cx, cz, 12.05, 12.55, 0.01, 8, 0.055);
      const weatherVane = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.4, 6), mat("#d9b45a"));
      weatherVane.position.set(cx, 12.72, cz); g.add(weatherVane);
      break;
    }
    case "parliament": {
      const stone = "#c8b99f", trim = "#e2d3b5", roofColor = "#46515a";
      box(g, stone, x, 0, z, x + w, 2.8, z + d);
      box(g, trim, x - 0.12, 2.75, z - 0.12, x + w + 0.12, 2.9, z + d + 0.12);
      for (let i = 0; i <= w; i += 1) {
        const px = x + i;
        box(g, trim, px - 0.035, 0.3, z + d - 0.08, px + 0.035, 2.78, z + d + 0.03);
        if (i % 2 === 1) {
          box(g, "#34434b", px - 0.25, 1.25, z + d + 0.02, px + 0.25, 2.38, z + d + 0.035);
          box(g, trim, px - 0.3, 2.37, z + d - 0.04, px + 0.3, 2.47, z + d + 0.05);
        }
      }
      // Repeated gables and slate roof give the riverfront a readable Gothic silhouette.
      for (let px = x + 0.5; px < x + w; px += 2.2) {
        const gable = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.05, 4), mat(trim));
        gable.position.set(px, 3.38, z + d - 0.02); gable.rotation.y = Math.PI / 4; g.add(gable);
      }
      roof(g, roofColor, x - 0.08, z - 0.08, x + w + 0.08, z + d + 0.08, 2.9, 0.65);
      for (const px of [x + 0.25, x + w - 0.65]) {
        box(g, stone, px, 0, z + 0.25, px + 0.65, 5.2, z + d - 0.25);
        for (let yy = 0.55; yy < 4.9; yy += 0.8) box(g, "#34434b", px + 0.2, yy, z + d + 0.025, px + 0.45, yy + 0.5, z + d + 0.04);
        box(g, trim, px - 0.12, 5.1, z + 0.12, px + 0.77, 5.3, z + d - 0.12);
        const pinnacle = new THREE.Mesh(new THREE.ConeGeometry(0.48, 1.1, 4), mat(roofColor));
        pinnacle.position.set(px + 0.32, 5.82, z + d / 2); pinnacle.rotation.y = Math.PI / 4; g.add(pinnacle);
      }
      break;
    }
    case "eye": {
      const eye = londonEye(x, z, w, d);
      bendAll(eye);
      g.add(eye);
      break;
    }
    case "st-pauls": {
      const limestone = "#d6c9b0", domeColor = "#617b76";
      box(g, limestone, x + 0.9, 0, z + 1.5, x + w - 0.9, 2.3, z + d - 1.4);
      box(g, "#eee4d0", x + 0.55, 0.15, z + d - 1.25, x + w - 0.55, 0.4, z + d - 0.85);
      // West portico with a full pediment and a proper colonnade.
      box(g, limestone, x + 1.6, 2.3, z + d - 1.5, x + w - 1.6, 3.1, z + d - 0.65);
      for (let px = x + 1.9; px <= x + w - 1.9; px += 0.72) cyl(g, "#e5dac5", px, z + d - 0.82, 0.4, 2.72, 0.18, 12);
      const pediment = new THREE.Mesh(new THREE.ConeGeometry(2.55, 1.1, 4), mat(limestone));
      pediment.position.set(cx, 3.62, z + d - 0.72); pediment.rotation.y = Math.PI / 4; pediment.scale.z = 0.32; g.add(pediment);
      // Broad lead-clad dome, segmented ribs and lantern drum.
      cyl(g, limestone, cx, cz, 2.3, 3.35, 2.45, 24);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(2.35, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2), mat(domeColor));
      dome.position.set(cx, 3.35, cz); dome.castShadow = true; g.add(dome);
      for (let i = 0; i < 12; i++) {
        const angle = i * Math.PI / 6;
        const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.055, 2.0, 6), mat("#aabbb0"));
        rib.position.set(cx + Math.cos(angle) * 1.65, 4.28, cz + Math.sin(angle) * 1.65);
        rib.rotation.z = -Math.cos(angle) * 0.48; rib.rotation.x = Math.sin(angle) * 0.48; g.add(rib);
      }
      cyl(g, limestone, cx, cz, 5.55, 6.45, 0.75, 16);
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        box(g, "#34434b", cx + Math.cos(a) * 0.58 - 0.05, 5.72, cz + Math.sin(a) * 0.58 - 0.04, cx + Math.cos(a) * 0.58 + 0.05, 6.25, cz + Math.sin(a) * 0.58 + 0.04);
      }
      cyl(g, GOLDEN, cx, cz, 6.45, 6.75, 0.01, 8, 0.23);
      const cross = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.65, 6), mat(GOLDEN));
      cross.position.set(cx, 7.1, cz); g.add(cross);
      break;
    }
    case "shard": {
      // Faceted, tapering glass profile with a distinct crown and pale vertical mullions.
      const profile = new THREE.LatheGeometry([
        new THREE.Vector2(1.9, 0), new THREE.Vector2(1.65, 2.2), new THREE.Vector2(1.28, 5.1),
        new THREE.Vector2(0.92, 8.1), new THREE.Vector2(0.52, 10.8), new THREE.Vector2(0.14, 13.8), new THREE.Vector2(0.025, 15.2),
      ], 8);
      const glass = new THREE.Mesh(profile, mat("#78a8ba")); glass.position.set(cx, 0, cz); glass.rotation.y = Math.PI / 8; glass.castShadow = true; g.add(glass);
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        const mullion = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.09, 14.8, 5), mat("#c7d8d8"));
        mullion.position.set(cx + Math.cos(a) * 0.92, 7.4, cz + Math.sin(a) * 0.92);
        mullion.scale.set(0.55, 1, 0.55); g.add(mullion);
      }
      cyl(g, "#c8a869", cx, cz, 0, 0.5, 1.95, 8, 1.85);
      break;
    }
    case "gherkin": {
      const profile = new THREE.LatheGeometry([
        new THREE.Vector2(0.48, 0), new THREE.Vector2(0.9, 0.65), new THREE.Vector2(1.25, 1.7),
        new THREE.Vector2(1.5, 3.1), new THREE.Vector2(1.42, 4.25), new THREE.Vector2(1.05, 5.3), new THREE.Vector2(0.44, 6.1), new THREE.Vector2(0.08, 6.6),
      ], 24);
      const gk = new THREE.Mesh(profile, mat("#55839a")); gk.position.set(cx, 0, cz); gk.scale.set(1, 1, 0.86); gk.castShadow = true; g.add(gk);
      for (let level = 1; level < 8; level++) {
        const y = level * 0.73;
        const radius = Math.min(1.48, 0.6 + Math.sin((y / 6.6) * Math.PI) * 0.86);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.025, 5, 32), mat("#b6c8c6"));
        ring.rotation.x = Math.PI / 2; ring.position.set(cx, y, cz); ring.scale.z = 0.86; g.add(ring);
      }
      for (let i = 0; i < 6; i++) {
        const fin = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.035, 6.4, 5), mat("#bfd0cd"));
        const a = i * Math.PI / 3; fin.position.set(cx + Math.cos(a) * 0.72, 3.2, cz + Math.sin(a) * 0.62); g.add(fin);
      }
      break;
    }
    case "tower-bridge": {
      const stone = "#c9b99c", slate = "#52616b", waterBlue = "#7197a0";
      // Twin Gothic towers frame the road and keep the central span open.
      for (const zz of [z + 1, z + d - 1]) {
        box(g, stone, cx - 1.18, 0, zz - 0.58, cx + 1.18, 5.05, zz + 0.58);
        box(g, "#293a42", cx - 0.66, 0.1, zz + 0.59, cx + 0.66, 3.05, zz + 0.63);
        box(g, stone, cx - 0.82, 0, zz + 0.62, cx - 0.7, 3.2, zz + 0.69);
        box(g, stone, cx + 0.7, 0, zz + 0.62, cx + 0.82, 3.2, zz + 0.69);
        box(g, "#e0d3bc", cx - 1.3, 4.9, zz - 0.7, cx + 1.3, 5.15, zz + 0.7);
        box(g, slate, cx - 1.06, 5.15, zz - 0.62, cx + 1.06, 5.45, zz + 0.62);
        for (const px of [cx - 0.86, cx + 0.86]) {
          box(g, stone, px - 0.17, 5.35, zz - 0.16, px + 0.17, 6.2, zz + 0.16);
          const turret = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.62, 4), mat(slate));
          turret.position.set(px, 6.55, zz); turret.rotation.y = Math.PI / 4; g.add(turret);
        }
        for (const yy of [3.45, 4.05]) box(g, "#34434b", cx - 0.25, yy, zz + 0.62, cx + 0.25, yy + 0.38, zz + 0.68);
        box(g, "#e6d8bd", cx - 0.12, 0.5, zz + 0.65, cx + 0.12, 2.7, zz + 0.7);
      }
      box(g, slate, cx - 1.25, 4.52, z + 0.7, cx + 1.25, 4.86, z + d - 0.7);
      box(g, waterBlue, cx - 0.95, 4.22, z + 0.9, cx + 0.95, 4.42, z + d - 0.9);
      // Suspended approach beams and paired cables join the bridge towers.
      for (const side of [-1, 1]) {
        const rail = box(g, "#344d50", side < 0 ? x + 0.35 : x + w - 0.55, 3.4, z + 0.8, side < 0 ? x + 0.55 : x + w - 0.35, 3.55, z + d - 0.8);
        rail.rotation.x = 0;
        for (let zz = z + 1.2; zz < z + d - 0.8; zz += 0.7) box(g, "#687a78", side < 0 ? x + 0.4 : x + w - 0.5, 3.05, zz, side < 0 ? x + 0.48 : x + w - 0.42, 3.45, zz + 0.06);
      }
      break;
    }
    case "tower": {
      const stone = "#b49d7d", trim = "#ddc9a7";
      box(g, stone, x + 0.5, 0, z + 0.5, x + w - 0.5, 4.4, z + d - 0.5);
      for (const [dx, dz] of [[0.8, 0.8], [w - 0.8, 0.8], [0.8, d - 0.8], [w - 0.8, d - 0.8]]) {
        cyl(g, trim, x + dx, z + dz, 0, 4.75, 0.46, 12, 0.38);
        box(g, "#3a3431", x + dx - 0.14, 1.5, z + dz + 0.37, x + dx + 0.14, 2.55, z + dz + 0.42);
        box(g, "#3a3431", x + dx - 0.14, 3.1, z + dz + 0.37, x + dx + 0.14, 4.0, z + dz + 0.42);
      }
      for (const yy of [0.85, 2, 3.2, 4.45]) box(g, trim, x + 0.25, yy, z + 0.22, x + w - 0.25, yy + 0.12, z + d - 0.22);
      box(g, "#594d3d", x + 0.6, 4.55, z + 0.6, x + w - 0.6, 4.85, z + d - 0.6);
      for (let px = x + 0.65; px < x + w - 0.4; px += 0.55) box(g, trim, px, 4.8, z + 0.65, px + 0.16, 5.35, z + d - 0.65);
      break;
    }
    case "battersea": {
      box(g, "#a95e4b", x + 0.55, 0, z + 0.65, x + w - 0.55, 4.0, z + d - 0.65);
      box(g, "#d3b49b", x + 0.35, 0.25, z + 0.4, x + w - 0.35, 0.45, z + d - 0.4);
      for (const [dx, dz] of [[1, 1], [w - 1, 1], [1, d - 1], [w - 1, d - 1]]) {
        cyl(g, "#e6dfcf", x + dx, z + dz, 0, 7.2, 0.45, 16, 0.35);
        cyl(g, "#a95e4b", x + dx, z + dz, 6.75, 7.15, 0.48, 16, 0.38);
        cyl(g, "#69777a", x + dx, z + dz, 7.15, 7.45, 0.38, 12, 0.08);
        for (let yy = 1; yy < 4; yy += 0.8) box(g, "#34434b", x + dx - 0.16, yy, z + dz + 0.35, x + dx + 0.16, yy + 0.48, z + dz + 0.39);
      }
      for (const yy of [0.9, 2.1, 3.3]) box(g, "#d49b7e", x + 0.5, yy, z + d - 0.4, x + w - 0.5, yy + 0.09, z + d - 0.28);
      break;
    }
    case "tate": {
      box(g, "#8c4a3a", x, 0, z, x + w, 3.8, z + d);
      box(g, "#aa6652", x - 0.12, 3.75, z - 0.1, x + w + 0.12, 4.05, z + d + 0.1);
      for (let px = x + 0.5; px < x + w; px += 0.85) {
        box(g, "#34434b", px, 0.7, z + d + 0.015, px + 0.42, 1.6, z + d + 0.03);
        box(g, "#d6c7ae", px - 0.08, 1.62, z + d - 0.04, px + 0.5, 1.71, z + d + 0.05);
      }
      box(g, "#8c4a3a", cx - 0.65, 4.05, cz - 0.65, cx + 0.65, 8.2, cz + 0.65);
      box(g, "#34434b", cx - 0.25, 5, cz + 0.66, cx + 0.25, 6.2, cz + 0.7);
      box(g, "#aa6652", cx - 0.85, 8.1, cz - 0.85, cx + 0.85, 8.35, cz + 0.85);
      break;
    }
    case "palace": {
      const facade = "#e4d9c7", dark = "#34434b", trim = "#c5aa7d";
      box(g, facade, x + 0.5, 0, z + 0.7, x + w - 0.5, 3.3, z + d - 0.7);
      box(g, "#d3c5ae", x, 0, z + d - 0.75, x + w, 0.75, z + d);
      box(g, trim, x + 0.25, 0.52, z + d + 0.015, x + w - 0.25, 0.67, z + d + 0.05);
      for (let px = x + 0.65; px < x + w - 0.3; px += 0.8) {
        box(g, dark, px, 1.1, z + d + 0.025, px + 0.34, 2.25, z + d + 0.04);
        box(g, trim, px - 0.08, 2.23, z + d - 0.04, px + 0.42, 2.34, z + d + 0.05);
        box(g, "#e9e1d0", px + 0.15, 1.1, z + d + 0.045, px + 0.19, 2.25, z + d + 0.06);
      }
      box(g, "#b73236", cx - 0.35, 0.05, z + d + 0.035, cx + 0.35, 1.1, z + d + 0.05);
      box(g, trim, x + 0.25, 3.25, z + 0.45, x + w - 0.25, 3.45, z + d - 0.45);
      for (let px = x + 0.6; px < x + w - 0.4; px += 0.8) {
        const finial = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), mat(trim));
        finial.position.set(px, 3.67, cz); g.add(finial);
      }
      break;
    }
    case "canary":
      for (let i = 0; i < 3; i++) {
        const xx = x + 1 + i * (w / 3);
        box(g, "#b8c6d6", xx, 0, z + 1, xx + w / 3 - 1, 7 + i * 2, z + d - 1);
        cyl(g, "#dfe6ee", xx + (w / 3 - 1) / 2, z + d / 2, 7 + i * 2, 8.5 + i * 2, 0.01, 4, 0.8);
      }
      break;
  }
}

/** A Lyme-style e-bike: white step-through frame, green fork, bars and basket, black rear cover. Faces +x. */
export function lymeBike(green = "#4cd137") {
  const g = new THREE.Group();
  const wheel = (x: number) => {
    const w = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.045, 8, 22), mat("#1b1622"));
    w.position.set(x, 0.24, 0);
    w.userData.bikeWheel = true;
    w.castShadow = true;
    g.add(w);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 10), mat("#8d93a0"));
    hub.rotation.x = Math.PI / 2;
    hub.position.set(x, 0.24, 0);
    g.add(hub);
  };
  wheel(-0.42);
  wheel(0.42);
  // Frame: low step-through tube, seat post, rear cover.
  const tube = (x0: number, y0: number, x1: number, y1: number, c: string, r = 0.035) => {
    const len = Math.hypot(x1 - x0, y1 - y0);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), mat(c));
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0);
    m.rotation.z = Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2;
    m.castShadow = true;
    g.add(m);
  };
  tube(-0.12, 0.24, 0.26, 0.26, "#f3f6fb", 0.05);
  tube(0.26, 0.26, 0.34, 0.66, "#f3f6fb", 0.045);
  tube(-0.12, 0.24, -0.2, 0.62, "#f3f6fb", 0.04);
  box(g, "#2a2733", -0.52, 0.2, -0.08, -0.06, 0.42, 0.08);
  box(g, "#1b1622", -0.3, 0.62, -0.07, -0.08, 0.68, 0.07);
  // Green fork, stem, handlebars and basket.
  tube(0.42, 0.24, 0.36, 0.76, green, 0.035);
  tube(0.36, 0.76, 0.36, 0.86, green, 0.03);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.46, 8), mat("#1b1622"));
  bar.rotation.x = Math.PI / 2;
  bar.position.set(0.34, 0.88, 0);
  g.add(bar);
  box(g, green, 0.46, 0.5, -0.15, 0.72, 0.72, 0.15);
  box(g, "#3aa82b", 0.47, 0.71, -0.14, 0.71, 0.73, 0.14);
  return g;
}

async function busModel(route: string) {
  const asset = await load("/world3d/london-bus.glb?v=blender-3");
  const bus = asset.scene.clone(true);
  // Clear glazing so you can see who is riding on both decks.
  bus.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && /glazing|glass/i.test((m.material as THREE.Material).name)) { m.material = GLASS; m.renderOrder = 2; } });
  bus.userData.route = route;
  bendAll(bus);
  return bus;
}

function legacyBusModel(route: string) {
  const g = new THREE.Group();
  const red = "#c52e32", deepRed = "#8f2027", cream = "#e9d8b6", glass = "#243b49", rubber = "#20252a";
  // Modern London double-decker silhouette with softly stepped front and rear.
  box(g, rubber, -1.37, 0.12, -0.5, 1.38, 0.38, 0.5);
  box(g, deepRed, -1.34, 0.3, -0.49, 1.31, 2.03, 0.49);
  box(g, red, -1.29, 0.42, -0.51, 1.3, 1.98, 0.51);
  box(g, red, -1.22, 1.98, -0.48, 1.18, 2.72, 0.48);
  box(g, cream, -1.29, 1.28, -0.525, 1.31, 1.4, 0.525);
  box(g, deepRed, -1.28, 1.37, -0.53, 1.31, 1.43, 0.53);
  // Continuous upper and lower deck glazing, framed by fine pillar lines.
  box(g, glass, -1.16, 1.56, -0.514, 1.02, 1.92, 0.514);
  box(g, glass, -1.14, 2.1, -0.49, 0.98, 2.56, 0.49);
  for (const zSide of [-0.53, 0.53]) {
    for (const px of [-1.1, -0.76, -0.42, -0.08, 0.26, 0.6, 0.94]) {
      box(g, red, px, 1.53, zSide - 0.018, px + 0.035, 1.95, zSide + 0.018);
      box(g, red, px, 2.07, zSide - 0.018, px + 0.035, 2.59, zSide + 0.018);
    }
    box(g, red, -1.22, 1.94, zSide - 0.026, 1.12, 2.04, zSide + 0.026);
    box(g, red, -1.2, 2.58, zSide - 0.026, 1.08, 2.68, zSide + 0.026);
    // Passenger doors, handle and lower body moulding.
    box(g, deepRed, 0.79, 0.48, zSide - 0.035, 1.13, 1.29, zSide + 0.035);
    box(g, glass, 0.83, 0.92, zSide - 0.05, 1.09, 1.2, zSide + 0.05);
    box(g, cream, 0.76, 0.4, zSide - 0.04, 1.16, 0.46, zSide + 0.04);
    box(g, red, -1.27, 0.36, zSide - 0.018, 1.28, 0.43, zSide + 0.018);
  }
  // Panoramic front glass, split windscreen, destination blinds and lower grille.
  box(g, glass, 1.3, 1.58, -0.39, 1.36, 2.43, 0.39);
  box(g, red, 1.35, 1.58, -0.018, 1.39, 2.43, 0.018);
  box(g, red, 1.31, 1.47, -0.45, 1.38, 1.55, 0.45);
  box(g, rubber, 1.37, 0.39, -0.42, 1.42, 0.86, 0.42);
  for (let i = 0; i < 5; i++) box(g, "#718087", 1.425, 0.47 + i * 0.065, -0.28, 1.44, 0.49 + i * 0.065, 0.28);
  const blind = sign(`${route}  CITY`, { bg: "#101923", fg: "#ffd176", w: 0.82, h: 0.2, font: "bold 56px monospace" });
  blind.position.set(1.39, 2.48, 0); blind.rotation.y = Math.PI / 2; g.add(blind);
  // Wraparound destination/route cards at both sides, plus small fleet crests.
  for (const side of [-1, 1]) {
    const s = sign(`${route}  LONDON`, { bg: "#101923", fg: "#ffd176", w: 0.94, h: 0.15, font: "bold 46px monospace" });
    s.position.set(-0.38, 2.74, side * 0.49); s.rotation.y = side > 0 ? 0 : Math.PI; g.add(s);
    box(g, cream, -1.22, 1.46, side * 0.531 - 0.012, 1.2, 1.5, side * 0.531 + 0.012);
    box(g, "#d9b45a", -1.16, 1.46, side * 0.548 - 0.012, -0.99, 1.5, side * 0.548 + 0.012);
    // Side mirrors on slim arms.
    box(g, deepRed, 1.05, 1.43, side * 0.49, 1.3, 1.47, side * 0.66);
    box(g, glass, 1.27, 1.38, side * 0.63, 1.42, 1.57, side * 0.78);
  }
  // Roof equipment and an illuminated cream safety band around the roofline.
  box(g, cream, -1.23, 2.7, -0.43, 1.12, 2.75, 0.43);
  box(g, "#8f9898", -0.75, 2.75, -0.25, -0.2, 2.9, 0.25);
  box(g, "#667579", -0.68, 2.9, -0.18, -0.27, 2.94, 0.18);
  // Headlights and tail lights: small high-contrast glass lenses.
  for (const zz of [-0.34, 0.34]) {
    box(g, "#f3e6bf", 1.405, 0.92, zz - 0.08, 1.45, 1.1, zz + 0.08);
    box(g, "#d64c40", -1.4, 0.73, zz - 0.08, -1.36, 1.05, zz + 0.08);
    box(g, "#f4b55b", -1.4, 0.55, zz - 0.08, -1.36, 0.66, zz + 0.08);
  }
  // Four detailed wheels with hubs and raised arches.
  for (const xx of [-0.95, 0.98]) for (const zz of [-0.49, 0.49]) {
    const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.16, 16), mat(rubber));
    wh.rotation.x = Math.PI / 2; wh.position.set(xx, 0.34, zz); wh.castShadow = true; g.add(wh);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.17, 12), mat("#a8a69a"));
    hub.rotation.x = Math.PI / 2; hub.position.set(xx, 0.34, zz * 1.025); g.add(hub);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.18, 10), mat("#e4d3ad"));
    cap.rotation.x = Math.PI / 2; cap.position.set(xx, 0.34, zz * 1.04); g.add(cap);
    box(g, deepRed, xx - 0.36, 0.57, zz > 0 ? 0.48 : -0.51, xx + 0.36, 0.63, zz > 0 ? 0.52 : -0.48);
  }
  g.scale.set(BUS_LENGTH / 2.8, 1.35, BUS_WIDTH / 1.0);
  return g;
}

// ── Indoors: rooms built from the tile map (walls, floors, furniture), cut away at the front ──
const TILE_MODEL: Record<string, string> = { d: "desk", c: "chairDesk", t: "table", o: "table", s: "loungeSofa", v: "kitchenFridgeLarge", k: "kitchenCabinet", F: "kitchenFridge", A: "desk", r: "kitchenBar", b: "bookcaseOpen", p: "plantSmall2", L: "lampSquareFloor" };
const FLOOR: Record<string, string> = { ".": "#ead9bb", m: "#dfe7f2", l: "#8e7ae0", ",": "#f2f1ee", e: "#b9ad96", X: "#ead9bb", "-": "#e9e1d0", _: "#ecd8a4" };

/** Compact office props share box geometry and are instanced with the scenery. */
function officeDesk(g: THREE.Group, x: number, z: number, width: number, accent: string) {
  box(g, "#eeeae0", x, 0.86, z, x + width, 0.98, z + 0.9);
  for (const leg of [x + 0.1, x + width - 0.18]) box(g, "#d2d7d8", leg, 0.08, z + 0.08, leg + 0.08, 0.86, z + 0.8);
  box(g, "#bdc6c7", x + 0.12, 0.1, z + 0.1, x + 0.65, 0.83, z + 0.77);
  for (const h of [0.35, 0.62]) box(g, "#687776", x + 0.3, h, z + 0.775, x + 0.48, h + 0.025, z + 0.795);
  const cx = x + width * 0.57;
  box(g, "#353e49", cx - 0.13, 0.98, z + 0.25, cx + 0.13, 1.02, z + 0.49);
  box(g, "#353e49", cx - 0.04, 1.02, z + 0.3, cx + 0.04, 1.25, z + 0.36);
  box(g, "#263441", cx - 0.38, 1.18, z + 0.27, cx + 0.38, 1.72, z + 0.35);
  box(g, "#8ac6d4", cx - 0.34, 1.22, z + 0.355, cx + 0.34, 1.68, z + 0.365);
  box(g, "#edf3ea", cx - 0.27, 1.28, z + 0.37, cx + 0.1, 1.58, z + 0.38);
  box(g, accent, cx - 0.27, 1.52, z + 0.385, cx + 0.1, 1.58, z + 0.39);
  box(g, "#35414b", cx - 0.3, 0.985, z + 0.58, cx + 0.3, 1.02, z + 0.77);
  box(g, "#35414b", x + width - 0.37, 0.98, z + 0.08, x + width - 0.13, 1.52, z + 0.51);
  // Notebook and a ceramic mug keep the desk recognisably lived in.
  box(g, accent, x + width * 0.25, 0.98, z + 0.55, x + width * 0.25 + 0.22, 1.025, z + 0.78);
  box(g, "#faf5e7", x + width * 0.25 + 0.01, 1.025, z + 0.56, x + width * 0.25 + 0.21, 1.035, z + 0.77);
  cyl(g, "#d6aa70", x + width - 0.18, z + 0.7, 0.98, 1.16, 0.075, 8);
}

function officeCabinet(g: THREE.Group, x: number, z: number) {
  box(g, "#99a9ad", x + 0.06, 0.08, z + 0.08, x + 0.94, 2.2, z + 0.86);
  box(g, "#becacc", x + 0.11, 0.18, z + 0.87, x + 0.89, 2.12, z + 0.91);
  for (const h of [1.68, 1.78, 1.88]) box(g, "#7b8d92", x + 0.24, h, z + 0.915, x + 0.76, h + 0.025, z + 0.925);
  box(g, "#e9e8d9", x + 0.4, 1.43, z + 0.915, x + 0.62, 1.55, z + 0.93);
  box(g, "#506369", x + 0.7, 0.9, z + 0.92, x + 0.74, 1.17, z + 0.96);
}

function heritageLamp(g: THREE.Group, x: number, z: number) { prop(g, "street-lamp", x + 0.5, z + 0.5, { y: 0.12, scale: 0.98 }); }

function interior(world: THREE.Group, map: WorldMap, jobs: Promise<unknown>[], station: boolean) {
  const g = new THREE.Group();
  world.add(g);
  // Blender-built interiors (Kharis sanctuary, Pizzazz) replace the tile walls and floor.
  const builtInterior = isChurchMap(map.id) ? "/world3d/spurgeons-interior.glb?v=2" : map.id === "workplace-pizzazz" ? "/world3d/pizzazz-interior.glb?v=1" : map.id === "flight" ? "/world3d/plane-cabin.glb?v=2" : null;
  if (builtInterior) {
    jobs.push(load(builtInterior).then(gltf => {
      const hall = gltf.scene.clone(true);
      // The Kairos Air cabin is modelled nose-forward along Blender Y; lay it along the map's X.
      if (map.id === "flight") { hall.rotation.y = Math.PI / 2; hall.position.set(map.cols / 2, 0, 3.5); }
      hall.traverse(node => { const mesh = node as THREE.Mesh; if (mesh.isMesh) { mesh.castShadow = true; mesh.receiveShadow = true; } });
      bendAll(hall);
      g.add(hall);
    }));
    return;
  }
  const rows = map.tiles;
  const H = rows.length;
  const Wd = rows[0].length;
  const furn = "dctosvkFArbpL";
  const home = map.kind === "home";
  const office = map.kind === "office";
  const hotel = map.id.startsWith("hotel-");
  const deskOffice = office && !["workplace-pizzazz", "workplace-tescow"].includes(map.id);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < Wd; x++) {
      const ch = rows[y][x];
      if (ch === "G" && map.kind === "prison") {
        // Cell bars.
        for (let k = 0; k < 4; k++) {
          const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.4, 8), mat("#5d6070"));
          bar.position.set(x + 0.12 + k * 0.25, 1.2, y + 0.5);
          bar.castShadow = true;
          g.add(bar);
        }
        box(g, "#5d6070", x, 2.35, y + 0.42, x + 1, 2.45, y + 0.58);
        box(g, "#c9c4b8", x, -0.05, y, x + 1, 0.01, y + 1);
        continue;
      }
      if (map.id === "supermarket" && ch === "#" && x > 1 && x < Wd-2 && y > 1 && y < H-2) {
        box(g,"#e2e8ef",x,0,y,x+1,1.5,y+1);
        for(const shelf of [0.35,0.85,1.35]) {
          box(g,"#ffffff",x-0.02,shelf,y-0.03,x+1.02,shelf+0.06,y+1.03);
          for(let item=0;item<3;item++)box(g,["#e99a3b","#6ca962","#c94f58","#8e77bc"][(x+y+item)%4],x+0.08+item*0.3,shelf+0.07,y+0.06,x+0.29+item*0.3,shelf+0.3,y+0.32);
        }
        continue;
      }
      if (ch === "#" || ch === "W" || ch === "G") {
        // Back and side walls full height; the front wall is cut low so you can see in.
        const front = y >= H - 1 || (y > H / 2 && rows[y - 1]?.[x] !== "#" && rows[y + 1]?.[x] === undefined);
        const h = front ? 0.35 : ch === "G" ? 2.4 : 3;
        box(g, ch === "G" ? "#bfe0ef" : home ? "#f3e7d3" : station ? "#f6f2e8" : office ? "#e9e5dc" : "#eef0f4", x, 0, y, x + 1, h, y + 1);
        if (ch === "W") box(g, "#9fd2ef", x + 0.15, 1.1, y + 0.98, x + 0.85, 2.3, y + 1.02);
        if (!front) box(g, home ? "#d9c7a6" : "#c9ced8", x, 0, y + 0.98, x + 1, 0.25, y + 1.03);
        if (office && !front) {
          box(g, "#b4b2a9", x, 2.72, y + 0.98, x + 1, 2.8, y + 1.035);
          if (x % 3 === 0) box(g, "#c4c0b5", x + 0.04, 0.25, y + 0.99, x + 0.1, 2.72, y + 1.04);
        }
        continue;
      }
      if (station && y >= STATION_PLATFORM_Y + 3 && ch === "X") continue; // track pit
      const homeFloor = x < 5 && y >= 7 && y <= 10 ? ((x + y) % 2 ? "#a6b9b3" : "#c8d4ca") : x >= 14 && y < 6 ? "#d5d1c3" : x % 2 ? "#c5a37c" : "#b99772";
      box(g, home ? homeFloor : hotel ? (x>=8&&x<=12?"#95715b":(x+y)%2?"#d1c0a4":"#d9cbb5") : office ? ((x + y) % 2 ? "#555b60" : "#5c6267") : FLOOR[ch] ?? ((x + y) % 2 ? "#ead9bb" : "#e3d1b0"), x, -0.05, y, x + 1, (x + y) % 2 && !home ? 0.02 : 0.01, y + 1);
    }
  // Office / station furniture from tile runs.
  if (!home)
    for (let y = 0; y < H; y++) {
      let x = 0;
      while (x < Wd) {
        const ch = rows[y][x];
        if (!furn.includes(ch)) {
          x++;
          continue;
        }
        let w = 1;
        while (rows[y][x + w] === ch) w++;
        if (hotel && map.id.endsWith("floor-1") && ch === "d" && x < 8) {
          jobs.push(place(g,"/world3d/furniture/bedDouble.glb",x+0.05,y+0.05,w-0.1,1.9));
        } else if (deskOffice && ch === "d") {
          for (let i = 0; i < w; i += 3) officeDesk(g, x + i + 0.05, y + 0.05, Math.min(3, w - i) - 0.1, map.accent ?? "#587e76");
        } else if (deskOffice && map.id.startsWith("workplace-") && ch === "v") {
          officeCabinet(g, x, y);
        } else if (deskOffice && ch === "F") {
          box(g, "#e5e5db", x + 0.15, 0.08, y + 0.12, x + 0.85, 1.4, y + 0.85);
          box(g, "#56626c", x + 0.29, 0.65, y + 0.855, x + 0.71, 1.13, y + 0.87);
          cyl(g, "#78b8d2", x + 0.5, y + 0.46, 1.4, 1.98, 0.25, 12);
          box(g, "#bc5954", x + 0.34, 1.1, y + 0.87, x + 0.42, 1.19, y + 0.94);
          box(g, "#598daf", x + 0.58, 1.1, y + 0.87, x + 0.66, 1.19, y + 0.94);
        } else if (deskOffice && ch === "k") {
          box(g, "#b8c3c3", x + 0.06, 0.1, y + 0.1, x + 0.94, 0.85, y + 0.88);
          box(g, "#eeeae0", x + 0.02, 0.85, y + 0.08, x + 0.98, 1.25, y + 0.92);
          box(g, "#35414a", x + 0.15, 1.08, y + 0.925, x + 0.85, 1.17, y + 0.94);
          box(g, "#59666e", x + 0.1, 1.25, y + 0.15, x + 0.9, 1.3, y + 0.8);
          box(g, "#faf8ee", x + 0.23, 1.3, y + 0.27, x + 0.77, 1.34, y + 0.7);
        } else if (deskOffice && ch === "c") {
          for (let i = 0; i < w; i++) {
            box(g, "#869394", x + i + 0.1, 0.55, y + 0.1, x + i + 0.9, 0.7, y + 0.86);
            box(g, "#647479", x + i + 0.1, 0.7, y + 0.72, x + i + 0.9, 1.48, y + 0.88);
            box(g, "#aab5b5", x + i + 0.45, 0.17, y + 0.42, x + i + 0.55, 0.55, y + 0.52);
            box(g, "#687779", x + i + 0.09, 0.13, y + 0.42, x + i + 0.91, 0.2, y + 0.52);
            box(g, "#687779", x + i + 0.45, 0.13, y + 0.08, x + i + 0.55, 0.2, y + 0.88);
            for (const edge of [0.06, 0.86]) box(g, "#536267", x + i + edge, 0.7, y + 0.25, x + i + edge + 0.08, 0.95, y + 0.7);
          }
        } else if (deskOffice && ch === "s") {
          box(g, "#40685f", x + 0.04, 0.3, y + 0.12, x + w - 0.04, 0.72, y + 0.86);
          box(g, "#32574f", x + 0.04, 0.65, y + 0.74, x + w - 0.04, 1.25, y + 0.94);
          for (const edge of [x + 0.04, x + w - 0.2]) box(g, "#32574f", edge, 0.6, y + 0.12, edge + 0.16, 1, y + 0.9);
          for (let i = 0; i < w; i++) box(g, "#6c9383", x + i + 0.22, 0.72, y + 0.19, x + i + 0.8, 0.78, y + 0.7);
        } else if (deskOffice && ch === "L") {
          box(g, "#6b746c", x + 0.25, 0.05, y + 0.25, x + 0.75, 0.12, y + 0.75);
          box(g, "#a28a63", x + 0.47, 0.12, y + 0.47, x + 0.53, 1.65, y + 0.53);
          box(g, "#e6d9ba", x + 0.2, 1.65, y + 0.2, x + 0.8, 2.08, y + 0.8);
        } else if (map.kind === "hospital" && ch === "d") {
          jobs.push(place(g, "/world3d/furniture/bedSingle.glb", x + 0.1, y + 0.05, w - 0.2, 1.9));
        } else if (map.kind === "prison" && ch === "b") {
          jobs.push(place(g, "/world3d/furniture/bedBunk.glb", x - 0.3, y - 1.5, 1.6, 2.4));
        } else if (deskOffice && ch === "b") {
          for (let i = 0; i < w; i++) {
            box(g, "#8a9b9e", x + i + 0.06, 0.08, y + 0.1, x + i + 0.94, 2.1, y + 0.83);
            for (const shelf of [0.55, 1.25]) {
              box(g, "#34474c", x + i + 0.13, shelf, y + 0.83, x + i + 0.87, shelf + 0.59, y + 0.84);
              for (let binder = 0; binder < 5; binder++) box(g, ["#749d91", "#d8bb7d", "#9699bb", "#c78572", "#c7cdb6"][binder], x + i + 0.17 + binder * 0.13, shelf + 0.04, y + 0.84, x + i + 0.27 + binder * 0.13, shelf + 0.52, y + 0.9);
            }
          }
        } else if (station && ch === "r") {
          for (let i = 0; i < w; i++) box(g, "#c9ced8", x + i, 0, y + 0.3, x + i + 1, 0.9, y + 0.7);
        } else if (station && ch === "v") {
          for (let i = 0; i < w; i++) {
            box(g, "#2b5fd9", x + i + 0.1, 0, y + 0.3, x + i + 0.9, 1.6, y + 0.9);
            box(g, "#bfe3ff", x + i + 0.2, 1.0, y + 0.9, x + i + 0.8, 1.4, y + 0.92);
          }
        } else if (station && ch === "s") {
          box(g, "#4a4fb8", x + 0.05, 0.35, y + 0.3, x + w - 0.05, 0.5, y + 0.8);
          box(g, "#4a4fb8", x + 0.05, 0.5, y + 0.7, x + w - 0.05, 1.0, y + 0.8);
        } else {
          const model = TILE_MODEL[ch];
          if (ch === "p") { prop(g, "house-plant", x + 0.5, y + 0.5, { scale: 0.95 }); x += 1; continue; }
          // Long runs (desk rows, counters) get one model per two tiles.
          const step = w > 2 ? 2 : w;
          for (let i = 0; i < w; i += step) jobs.push(place(g, `/world3d/furniture/${model}.glb`, x + i + 0.05, y + 0.05, Math.min(step, w - i) - 0.1, 0.9));
        }
        x += w;
      }
    }
  // Station gates: steel posts with red paddles.
  if (station)
    for (let x = 0; x < Wd; x++)
      if (rows[7]?.[x] === "e") {
        box(g, "#c9ced8", x, 0, 7.3, x + 0.18, 1, 7.7);
        box(g, "#d72a22", x + 0.18, 0.55, 7.45, x + 0.55, 0.75, 7.55);
      }
  // Your furniture at home, as real 3D pieces.
  if (home && map.layout)
    for (const p of map.layout) {
      const f = furnitureById(p.item);
      if (!f) continue;
      const furniture = homeFurniture(p, Number(map.art?.split("-")[1] ?? 0));
      bendAll(furniture);
      g.add(furniture);
    }
  if (hotel) {
    for (const portal of map.portals.filter(p=>p.id.startsWith("stairs-"))) {
      const x=portal.rect.x/TILE, z=portal.rect.y/TILE;
      for(let step=0;step<6;step++) box(g,"#c7b69a",x,0.03,z-2+step/3,x+2,1.05-step*0.15,z-2+(step+1)/3);
      for(const edge of [x,x+1.95]) {
        for(let step=0;step<6;step++) box(g,"#354b46",edge,0.1,z-2+step/3,edge+0.05,1.75-step*0.15,z-1.95+step/3);
      }
      const board=sign(portal.label,{bg:map.accent,fg:"#f6ead0",w:2.3,h:0.32});
      board.position.set(x+1,2.1,z-1.8);g.add(board);
    }
  }
  return g;
}

/** A deep-level tube train: red cab ends, white and blue cars, red doors. */
/**
 * The M25: lane markings, the central barrier, crash barriers, overhead
 * gantry signs, lighting columns, a tunnel under a wooded hill (no roof, so
 * the camera can follow you through) and the services building.
 */
function motorway(world: THREE.Group) {
  const { cols, rows, tunnel: [t0, t1], services: sv } = M25;
  const g = new THREE.Group();
  world.add(g);
  const y = 0.012;
  // Lane lines: dashed between lanes, solid at the edges, yellow at the shoulder.
  for (const z of [8, 13]) box(g, "#f2c230", 0, y, z - 0.04, cols, y + 0.004, z + 0.04);
  for (const z of [11, 12]) box(g, "#f4f4f4", 0, y, z - 0.035, cols, y + 0.004, z + 0.035);
  for (const z of [9, 10, 14, 15]) for (let x = 0; x < cols; x += 3) box(g, "#f4f4f4", x, y, z - 0.035, x + 1.6, y + 0.004, z + 0.035);
  // Central reservation: concrete step barrier.
  box(g, "#b9b3a5", 0, 0, 11.15, cols, 0.55, 11.85);
  box(g, "#cfc9bb", 0, 0.55, 11.3, cols, 0.75, 11.7);
  // Steel crash barriers along both verges, outside the tunnel.
  for (const z of [6.85, 16.15]) for (const [a, b] of [[0, t0], [t1, cols]]) {
    box(g, "#a9b0b8", a, 0.42, z - 0.04, b, 0.6, z + 0.04);
    for (let x = a + 0.5; x < b; x += 2) box(g, "#7d858e", x - 0.04, 0, z - 0.04, x + 0.04, 0.6, z + 0.04);
  }
  // Lighting columns on the central barrier.
  for (let x = 4; x < cols; x += 10) {
    if (x > t0 - 1 && x < t1 + 1) continue;
    cyl(g, "#8a929b", x, 11.5, 0.75, 5.2, 0.06, 6);
    box(g, "#8a929b", x - 0.04, 5.1, 9.6, x + 0.04, 5.2, 13.4);
    for (const z of [9.6, 13.4]) box(g, "#fff1c9", x - 0.18, 5.0, z - 0.1, x + 0.18, 5.1, z + 0.1);
  }
  // Gantry signs: blue boards over each carriageway.
  const gantry = (x: number, z0: number, z1: number, text: string, face: number) => {
    for (const z of [z0, z1]) box(g, "#6d757e", x - 0.08, 0, z - 0.08, x + 0.08, 4.4, z + 0.08);
    box(g, "#6d757e", x - 0.06, 4.2, z0, x + 0.06, 4.35, z1);
    const s = sign(text, { bg: "#1f4fbf", fg: "#ffffff", w: (z1 - z0) - 0.6, h: 1.05, font: "bold 64px sans-serif" });
    s.position.set(x + face * 0.1, 3.6, (z0 + z1) / 2);
    s.rotation.y = face * Math.PI / 2;
    g.add(s);
  };
  gantry(16, 7, 11, "M25 · J16 M40 Highlands  ↑", -1);
  gantry(62, 12, 16, "J10 A3 London Square  ↓", 1);
  gantry(50, 12, 16, "Services 1 mile", 1);
  // The hill and tunnel: green terraces either side, portals, and lamps on the walls.
  for (const [z0, z1] of [[0, 6.9], [16.1, rows]] as const) {
    for (let i = 0; i < 4; i++) {
      // The camera looks from the south, so that side of the hill stays low.
      const inset = i * 1.2, h = z0 === 0 ? 1.4 + i * 1.3 : 0.35 + i * 0.3;
      box(g, i % 2 ? "#6d8a57" : "#7d9a62", t0 + inset, 0, z0 === 0 ? z0 : z0 + inset * 0.6, t1 - inset, h, z0 === 0 ? z1 - inset * 0.6 : z1);
    }
  }
  for (const x of [t0, t1]) {
    box(g, "#9a917f", x - 0.3, 0, 6.6, x + 0.3, 3.6, 7.2);
    box(g, "#9a917f", x - 0.3, 0, 15.8, x + 0.3, 3.6, 16.4);
    box(g, "#9a917f", x - 0.3, 3.0, 6.6, x + 0.3, 3.6, 16.4);
    const name = sign("Kharis Hill Tunnel", { bg: "#2a2730", fg: "#ffd27a", w: 3.6, h: 0.42, font: "bold 52px sans-serif" });
    name.position.set(x + (x === t0 ? -0.32 : 0.32), 3.3, 11.5);
    name.rotation.y = x === t0 ? -Math.PI / 2 : Math.PI / 2;
    g.add(name);
  }
  box(g, "#3a3640", t0, 0, 6.6, t1, 2.8, 7.0);
  box(g, "#3a3640", t0, 0, 16.0, t1, 1.2, 16.4);
  box(g, "#2a2d36", t0, 0.006, 7, t1, 0.01, 16);
  for (let x = t0 + 1; x < t1; x += 2) {
    const lamp = box(g, "#ffb347", x, 2.2, 6.98, x + 0.6, 2.32, 7.05);
    lamp.material = new THREE.MeshBasicMaterial({ color: "#ffcf7a", toneMapped: false });
    box(g, "#ffb347", x, 0.9, 15.98, x + 0.6, 1.0, 16.02).material = lamp.material;
  }
  // Woodland along the verges.
  const r = (n: number) => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); };
  for (let i = 0; i < 70; i++) {
    const x = r(i) * cols, north = i % 2 === 0;
    if (x > t0 - 1 && x < t1 + 1) continue;
    if (!north && x > sv.x - 2 && x < sv.x + sv.w + 2) continue;
    if ((x > 9 && x < 14 && !north) || (x > 69 && x < 74 && north)) continue;
    const z = north ? 0.8 + r(i + 99) * 5 : 17.5 + r(i + 7) * 9;
    cyl(g, "#6b4a33", x, z, 0, 1.0, 0.12, 5);
    cyl(g, i % 3 ? "#3f7a46" : "#5c9a4c", x, z, 0.8, 2.9, 0.9, 6, 0.05);
  }
  // Services: a low glass-fronted building and parking bays.
  for (let x = sv.x + 1; x < sv.x + sv.w; x += 1.6) box(g, "#f4f4f4", x, y, 18.1, x + 0.06, y + 0.004, 19.4);
  box(g, "#e8e2d4", sv.x + 4, 0, 22, sv.x + 14, 2.8, 26);
  box(g, "#2b5fd9", sv.x + 4, 2.4, 21.95, sv.x + 14, 2.8, 22.0);
  box(g, "#9fc3d6", sv.x + 5, 0.3, 21.97, sv.x + 13, 2.2, 22.0);
  const label = sign("Kairos Services · food · prayer room", { bg: "#2b5fd9", fg: "#ffffff", w: 6, h: 0.5, font: "bold 52px sans-serif" });
  label.position.set(sv.x + 9, 3.2, 22.02);
  g.add(label);
  return g;
}

/**
 * Walk-in lobbies and the mall: arcade cabinets with glowing screens, story
 * kiosks, lounge sofas, a theatre screen, shopfronts with stock, a fountain
 * and a reception desk, all built to the map's lobby description.
 */
function lobbyDecor(world: THREE.Group, map: WorldMap) {
  const lobby = map.lobby!;
  const g = new THREE.Group();
  world.add(g);
  const glow = (c: string) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
  // Floor pattern and a big name on the back wall.
  for (let x = 1; x < map.cols - 1; x += 2) for (let z = 1; z < map.rows - 1; z += 2) if ((x + z) % 4 === 0) box(g, lobby.style === "mall" ? "#efe9dc" : "#2c2140", x, 0.004, z, x + 2, 0.008, z + 2);
  const title = sign(map.name, { bg: "#120c18", fg: "#ffd27a", w: Math.min(10, map.cols - 4), h: 0.8, font: "bold 72px sans-serif" });
  title.position.set(map.cols / 2, lobby.style === "mall" ? 3.6 : 3.3, 1.02);
  g.add(title);
  // Ceiling light panels (thin, so the top-down camera still sees in).
  for (let x = 3; x < map.cols - 2; x += 6) { const l = box(g, "#fff1c9", x, 3.0, map.rows / 2 - 0.1, x + 2, 3.04, map.rows / 2 + 0.1); l.material = glow("#fff3d6"); }
  for (const c of lobby.cabinets) {
    const cab = new THREE.Group();
    const cx = c.face === "s" ? c.x + 1 : c.x + 0.5, cz = c.face === "s" ? c.y + 0.5 : c.y + 1;
    cab.position.set(cx, 0, cz);
    cab.rotation.y = c.face === "s" ? 0 : c.face === "e" ? Math.PI / 2 : -Math.PI / 2;
    g.add(cab);
    if (lobby.style === "arcade" || lobby.style === "library" || lobby.style === "theatre") {
      // Arcade cabinet: body, marquee, angled screen with the game's name, control deck.
      box(cab, "#1f1a24", -0.7, 0, -0.45, 0.7, 2.3, 0.35);
      box(cab, c.colour, -0.72, 0.2, -0.47, -0.62, 2.3, 0.37);
      box(cab, c.colour, 0.62, 0.2, -0.47, 0.72, 2.3, 0.37);
      const marquee = sign(c.label, { bg: c.colour, fg: "#ffffff", w: 1.36, h: 0.32, font: "bold 40px sans-serif" });
      marquee.position.set(0, 2.12, 0.37);
      cab.add(marquee);
      const screen = sign(lobby.style === "library" ? "Begin the story" : "PRESS E TO PLAY", { bg: "#0c0b14", fg: "#7dfcb6", w: 1.1, h: 0.75, font: "bold 40px monospace" });
      screen.position.set(0, 1.45, 0.36);
      screen.rotation.x = -0.18;
      cab.add(screen);
      box(cab, "#2a2433", -0.7, 0.85, 0.2, 0.7, 1.0, 0.75);
      for (const [x, colour] of [[-0.35, "#e8506a"], [0, "#f5c518"], [0.35, "#3d8bd9"]] as const) cyl(cab, colour, x, 0.55, 1.0, 1.06, 0.07, 8);
      const pool = box(cab, c.colour, -0.9, 0.002, 0.4, 0.9, 0.01, 1.4);
      pool.material = new THREE.MeshBasicMaterial({ color: c.colour, transparent: true, opacity: 0.35 });
    } else {
      // Lounge kiosk: a soft-lit screen on a stand with a sofa.
      box(cab, "#efe6d2", -0.6, 0, -0.3, 0.6, 1.1, 0.3);
      const screen = sign(c.label, { bg: c.colour, fg: "#ffffff", w: 1.2, h: 0.7, font: "bold 40px sans-serif" });
      screen.position.set(0, 1.6, 0.05);
      cab.add(screen);
    }
  }
  const mid = Math.floor(map.cols / 2);
  if (lobby.style !== "mall") {
    // Reception desk and a couple of sofas.
    box(g, "#6b3fa0", mid + 2, 0, map.rows - 4, mid + 6, 1.05, map.rows - 3);
    box(g, "#f5c518", mid + 2, 1.05, map.rows - 4.05, mid + 6, 1.12, map.rows - 2.95);
    for (const x of [3, map.cols - 6]) { box(g, "#a16bd0", x, 0, map.rows - 4.5, x + 3, 0.5, map.rows - 3.7); box(g, "#a16bd0", x, 0.5, map.rows - 4.5, x + 3, 1.0, map.rows - 4.2); }
    for (const x of [1.5, map.cols - 1.5]) { cyl(g, "#8a6a45", x, map.rows - 2, 0, 0.6, 0.3, 8); cyl(g, "#4f8a3c", x, map.rows - 2, 0.6, 1.6, 0.45, 6, 0.05); }
    return;
  }
  // The mall: five shopfronts with signs and stock, a fountain, benches and plants.
  const stock = (dept: string, x0: number) => {
    if (dept === "Kharis Wear" || dept === "Clothes") {
      for (let i = 0; i < 4; i++) {
        const x = x0 + 0.5 + i * 1.4;
        box(g, "#8a929b", x - 0.04, 0, 3.2, x + 0.04, 1.6, 3.28);
        const shirt = box(g, dept === "Kharis Wear" ? "#f5c518" : ["#6b3fa0", "#367c73", "#a44760", "#e9dfc7"][i], x - 0.32, 0.7, 3.1, x + 0.32, 1.45, 3.38);
        if (dept === "Kharis Wear") {
          const print = sign(["KHARIS CHURCH", "KHARIS PHASE 2", "KHARIS ON CAMPUS", "KHARIS CHURCH"][i], { bg: "#f5c518", fg: "#111014", w: 0.6, h: 0.22, font: "bold 30px sans-serif" });
          print.position.set(x, 1.15, 3.39);
          g.add(print);
        }
        void shirt;
      }
    } else if (dept === "Furniture") {
      box(g, "#a16bd0", x0 + 0.5, 0, 3.0, x0 + 3, 0.55, 3.9); box(g, "#a16bd0", x0 + 0.5, 0.55, 3.0, x0 + 3, 1.1, 3.3);
      box(g, "#8a6a45", x0 + 3.6, 0.4, 3.1, x0 + 5.6, 0.5, 3.9);
    } else if (dept === "Home & Decor") {
      for (let i = 0; i < 3; i++) { cyl(g, "#c98a4a", x0 + 1 + i * 1.8, 3.5, 0, 0.5, 0.25, 8); cyl(g, "#4f8a3c", x0 + 1 + i * 1.8, 3.5, 0.5, 1.4, 0.4, 6, 0.05); }
    } else {
      for (let i = 0; i < 3; i++) { const sc = box(g, "#0c0b14", x0 + 0.6 + i * 1.8, 0.9, 3.2, x0 + 2 + i * 1.8, 1.8, 3.28); sc.material = glow(["#3d8bd9", "#7dfcb6", "#e8506a"][i]); box(g, "#33313a", x0 + 1.2 + i * 1.8, 0, 3.2, x0 + 1.4 + i * 1.8, 0.9, 3.28); }
    }
  };
  for (const s of MALL_SHOPS) {
    // Glass shopfront (low so you can see in), a counter, a coloured fascia sign.
    box(g, s.colour, s.x - 1, 3.2, 4.8, s.x + 7, 3.7, 5.2);
    const name = sign(s.dept, { bg: s.colour, fg: s.dept === "Kharis Wear" ? "#111014" : "#ffffff", w: 4.6, h: 0.42, font: "bold 52px sans-serif" });
    name.position.set(s.x + 3, 3.45, 5.22);
    g.add(name);
    box(g, "#d7dbe3", s.x - 1, 0, 4.9, s.x + 2, 0.9, 5.1);
    box(g, "#d7dbe3", s.x + 4, 0, 4.9, s.x + 7, 0.9, 5.1);
    box(g, "#efe6d2", s.x, 0, 2, s.x + 3, 1.0, 3);
    box(g, s.colour, s.x, 1.0, 1.95, s.x + 3, 1.08, 3.05);
    stock(s.dept, s.x);
    if (s.dept === "Kharis Wear") {
      const sale = sign("SALE · Kharis hoodies 250", { bg: "#e8506a", fg: "#ffffff", w: 3.2, h: 0.4, font: "bold 44px sans-serif" });
      sale.position.set(s.x + 3, 2.4, 5.24);
      g.add(sale);
    }
  }
  // Fountain in the atrium.
  cyl(g, "#c9c0ae", 22, 10.5, 0, 0.6, 2.2, 12);
  const water = cyl(g, "#4f93b8", 22, 10.5, 0.55, 0.62, 2.0, 12);
  water.material = new THREE.MeshStandardMaterial({ color: "#5aa6cc", roughness: 0.1, metalness: 0.1 });
  cyl(g, "#c9c0ae", 22, 10.5, 0.6, 1.6, 0.25, 8);
  for (const [x, z] of [[14, 9], [29, 9], [14, 13], [29, 13]]) { box(g, "#6d4a2c", x, 0.4, z, x + 2, 0.5, z + 0.6); cyl(g, "#4f8a3c", x - 1, z + 0.3, 0, 1.4, 0.45, 6, 0.05); }
}

const TRAIN_GLASS = new THREE.MeshStandardMaterial({ color: "#a9cfe0", transparent: true, opacity: 0.18, roughness: 0.1, metalness: 0, depthWrite: false });
/**
 * The Grace Line train as it stands in a station. It is see-through on
 * purpose: no roof and glass from the waist up, so you can watch the seats and
 * passengers inside and see yourself step aboard through the open doors.
 */
function tubeTrain() {
  const g = new THREE.Group();
  const seats: { x: number; z: number; facing: number }[] = [];
  const glass = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => {
    const pane = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), TRAIN_GLASS);
    pane.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    pane.userData.flat = true;
    g.add(pane);
  };
  for (let c = 0; c < 4; c++) {
    const x0 = c * 6.2;
    // Underframe, floor and the waist-high body.
    box(g, "#2a2733", x0, 0.05, -0.6, x0 + 6, 0.3, 0.6);
    box(g, "#7b808b", x0 + 0.06, 0.3, -0.72, x0 + 5.94, 0.34, 0.72);
    for (const side of [-1, 1]) {
      for (const [a, b] of [[x0, x0 + 2.45], [x0 + 3.55, x0 + 6]]) {
        box(g, "#eef0f4", a, 0.3, side * 0.78 - 0.04, b, 1.05, side * 0.78 + 0.04);
        box(g, "#1f3fa8", a, 0.82, side * 0.78 - 0.05, b, 1.0, side * 0.78 + 0.05);
        glass(a, 1.05, side * 0.78 - 0.02, b, 2.3, side * 0.78 + 0.02);
        box(g, "#d7dbe3", a, 2.3, side * 0.78 - 0.05, b, 2.4, side * 0.78 + 0.05);
        for (const x of [a + 0.04, b - 0.04]) box(g, "#d8dbe2", x - 0.04, 1.05, side * 0.78 - 0.04, x + 0.04, 2.3, side * 0.78 + 0.04);
      }
      // Split doors: red frames with big windows, they slide apart at the platform.
      for (const direction of [-1, 1]) {
        const door = new THREE.Group();
        door.position.x = x0 + 3 + direction * 0.26;
        door.userData = { slidingDoor: true, restX: door.position.x, direction };
        box(door, "#e63b38", -0.27, 0.34, side * 0.8 - 0.025, 0.27, 0.55, side * 0.8 + 0.025);
        box(door, "#e63b38", -0.27, 2.15, side * 0.8 - 0.025, 0.27, 2.3, side * 0.8 + 0.025);
        for (const x of [-0.25, 0.25]) box(door, "#e63b38", x - 0.025, 0.34, side * 0.8 - 0.025, x + 0.025, 2.3, side * 0.8 + 0.025);
        g.add(door);
      }
      box(g, "#f2c230", x0 + 2.45, 0.341, side * 0.62, x0 + 3.55, 0.35, side * 0.75);
    }
    // Ends of each car: a low partition so the next car still shows through.
    for (const x of [x0 + 0.02, x0 + 5.92]) { box(g, "#e6e8ee", x, 0.3, -0.78, x + 0.06, 1.05, 0.78); glass(x, 1.05, -0.78, x + 0.06, 2.3, 0.78); }
    // Bench seats along both walls, poles by the doors.
    for (const [a, b] of [[x0 + 0.2, x0 + 2.3], [x0 + 3.7, x0 + 5.8]]) {
      for (const side of [-1, 1]) {
        box(g, "#3a3d48", a, 0.34, side * 0.7 - 0.2, b, 0.55, side * 0.7 + 0.04);
        for (let x = a; x < b - 0.4; x += 0.7) {
          const cloth = Math.round((x - x0) / 0.7) % 3 === 2 ? "#b8322f" : "#2c4fa3";
          box(g, cloth, x + 0.03, 0.55, side * 0.66 - 0.22, x + 0.67, 0.62, side * 0.66 + 0.06);
          box(g, cloth, x + 0.03, 0.62, side * 0.74 - 0.04, x + 0.67, 1.0, side * 0.74 + 0.03);
          seats.push({ x: x + 0.35, z: side * 0.52, facing: side > 0 ? Math.PI : 0 });
        }
      }
    }
    for (const x of [x0 + 2.35, x0 + 3.65]) for (const z of [-0.45, 0.45]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.9, 6), mat("#f2c230"));
      pole.position.set(x, 1.29, z);
      g.add(pole);
    }
    for (const axle of [1, 5]) for (const side of [-1, 1]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.12, 12), new THREE.MeshStandardMaterial({color: "#293449", roughness: 0.65}));
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(x0 + axle, 0.2, side * 0.58);
      g.add(wheel);
    }
  }
  // The cab at the front keeps its roof.
  box(g, "#d72a22", 24.2, 0.3, -0.75, 25.4, 2.4, 0.75);
  box(g, "#1c2430", 25.2, 1.2, -0.55, 25.42, 2.1, 0.55);
  for (const z of [-0.5, 0.5]) box(g, "#fff5c4", 25.4, 0.75, z - 0.1, 25.45, 0.95, z + 0.1);
  g.userData.seats = seats;
  return g;
}

export function World3D({
  map,
  getMe,
  getChat,
  getOthers,
  avatar,
  badge = null,
  username = "player",
  affiliation = null,
  car,
  bike = null,
  nearPortal,
  getPolice,
  onGround,
  onUnavailable,
  getHomeAction,
  overview = false,
  quality = "auto",
  immersive = false,
  storyPhase = "explore",
}: {
  storyPhase?: StoryWorldPhase;
  map: WorldMap;
  getMe: () => { x: number; y: number; walking: boolean; heading?: number; speed?: number; jumpHeight?: number };
  getOthers: () => Mover3D[];
  getChat?: () => { text: string; until: number } | null;
  avatar: Avatar;
  badge?: string | null;
  username?: string;
  affiliation?: WorldAffiliation | null;
  car: string | null;
  /** Colour of the hire bike you're riding, if any. */
  bike?: string | null;
  onUnavailable?:()=>void;
  getHomeAction?: () => HomeAction | null;
  overview?: boolean;
  quality?: VisualQuality;
  immersive?: boolean;
  getPolice?: () => Pursuit | null;
  nearPortal: () => Portal | null;
  onGround?: (x: number, y: number) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [storyLoading,setStoryLoading] = useState(Boolean(map.story));
  const [storyError,setStoryError] = useState("");
  const storyPhaseRef = useRef(storyPhase);
  storyPhaseRef.current = storyPhase;
  const [zoom, setZoom] = useState(() => {
    try {
      const saved = Number(localStorage.getItem("kairos-camera-zoom"));
      if (saved >= .75 && saved <= 2.4) return saved;
    } catch { /* Optional camera preference. */ }
    return 1.65;
  });
  const [view, setView] = useState(CAMERA_VIEW.mode);
  useEffect(() => { const on = (e: Event) => setView((e as CustomEvent).detail); addEventListener("kairos-camera-view", on); return () => removeEventListener("kairos-camera-view", on); }, []);
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  useEffect(() => { try { localStorage.setItem("kairos-camera-zoom", String(zoom)); } catch { /* Optional camera preference. */ } }, [zoom]);
  const news = useCityNews();
  const newsRef = useRef(news.headlines);
  newsRef.current = news.headlines;
  const sceneRef = useRef<THREE.Scene | null>(null);
  const carRef = useRef(car);
  carRef.current = car;
  const bikeRef = useRef(bike);
  bikeRef.current = bike;
  const avatarKey = JSON.stringify(avatar), wornKey = useRef(avatarKey), dressRef = useRef<((key: string) => void) | null>(null);
  // Changing how you look only changes you. It used to rebuild the whole world, which phones could not take on every birthday.
  useEffect(() => { if (wornKey.current === avatarKey) return; wornKey.current = avatarKey; dressRef.current?.(avatarKey); }, [avatarKey]);
  const identityKey = JSON.stringify({ badge, username, affiliation });

  const immersiveRef = useRef(immersive);
  immersiveRef.current = immersive;
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const highland = map.art === "highlands";
    const london = map.art === "london";
    // Police work wherever there are streets: London (now the island-built city) and the Highlands.
    const policeHere = london || highland || map.id === "city";
    const portalGates: { swirl: THREE.Mesh; motes: THREE.Points; pos: Float32Array; seed: Float32Array; pool: THREE.Mesh }[] = [];
    const biomeMovers: ((t: number) => void)[] = [];
    const outdoors = map.kind === "campus" || map.kind === "woodland";
    const indoors = !london && !highland && !outdoors;
    const station = map.kind === "station";
    BEND.value.set(indoors || map.story ? 0 : 0.0055, indoors || map.story ? 0 : 0.0012);
    let renderer: THREE.WebGLRenderer;
    try{renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });}catch{onUnavailable?.();return;}
    const contextLost=(e:Event)=>{e.preventDefault();onUnavailable?.();};
    renderer.domElement.addEventListener("webglcontextlost",contextLost);
    const mobile = window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 768;
    // Keep high-DPI Windows screens from multiplying the GPU workload by four.
    const budget = graphicsBudget(quality === "low", mobile);
    const visual = visualProfile(quality,mobile,window.devicePixelRatio||1);
    renderer.setPixelRatio(visual.pixelRatio);
    renderer.shadowMap.enabled = visual.shadows;
    renderer.shadowMap.type = visual.softShadows ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    el.appendChild(renderer.domElement);
    renderer.domElement.style.display = "block";

    const scene = new THREE.Scene();
    sceneRef.current = scene;
    const sky = LIGHT.day.sky;
    scene.background = new THREE.Color(sky);
    scene.fog = new THREE.Fog(sky, 40, 84);
    // Outdoor fog is fully opaque by 70 units; don't draw hidden city blocks
    // out to 200 units behind it. Interiors have no fog and retain more range.
    const camera = new THREE.PerspectiveCamera(30, 1, 0.5, indoors ? 120 : 360);
    // First person: your own hands, in your skin tone and sleeve colour. F throws a punch.
    const fists = new THREE.Group(), hands: THREE.Mesh[] = [];
    {
      const look = (JSON.parse(wornKey.current) as Avatar & { graceAppearance?: { skin?: string } }).graceAppearance;
      const handMat = new THREE.MeshLambertMaterial({ vertexColors: true });
      for (const side of [-1, 1]) {
        const fist = new THREE.Group();
        const hand = new THREE.Mesh(sculptHand(look?.skin ?? "#8a5a3c", (look as { top?: string } | undefined)?.top ?? "#6b3fa0", side as 1 | -1), handMat);
        hand.userData.side = side; hands.push(hand); fist.add(hand);
        fist.rotation.set(0.15, side * 0.12, side * -0.25);
        fists.add(fist);
      }
      // Handcuffs, shown on your wrists in first person while you're arrested.
      const cuffMat = new THREE.MeshStandardMaterial({ color: "#c9ccd2", metalness: 0.6, roughness: 0.35, flatShading: true });
      const cuffs = new THREE.Group(); cuffs.name = "cuffs"; cuffs.visible = false;
      for (const side of [-1, 1]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.008, 6, 12), cuffMat); ring.position.set(side * 0.035, 0, 0.06); ring.rotation.y = Math.PI / 2; cuffs.add(ring); }
      const chain = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.008, 0.008), cuffMat); chain.position.set(0, 0, 0.06); cuffs.add(chain);
      fists.add(cuffs);
      fists.visible = false;
      // Drawn on top so they never disappear into a wall or a pew in front of you.
      // They clear the depth buffer first, so each hand still sorts against itself.
      fists.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m) { m.transparent = true; o.renderOrder = 999; } });
      let depthCleared = -1;
      fists.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.onBeforeRender = (r) => { if (depthCleared !== r.info.render.frame) { depthCleared = r.info.render.frame; r.clearDepth(); } }; });
      camera.add(fists);
      scene.add(camera);
    }
    // Drag the view to turn in the close and first-person views.
    // Each finger is followed on its own, so a thumb on the stick never turns the view; two fingers here pinch to zoom.
    const fingers = new Map<number, { x: number; y: number }>();
    let spread = 0;
    const apart = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    const dragDown = (e: PointerEvent) => { if (e.button !== 0) return; fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (fingers.size === 2) spread = apart(); };
    const dragMove = (e: PointerEvent) => {
      const at = fingers.get(e.pointerId); if (!at) return;
      const dx = e.clientX - at.x; at.x = e.clientX; at.y = e.clientY;
      if (fingers.size === 2) { const now = apart(); if (spread > 0 && !overview) setZoom((v) => Math.max(.75, Math.min(2.4, v * now / spread))); spread = now; return; }
      if (CAMERA_VIEW.mode !== "classic") CAMERA_VIEW.yaw += dx * 0.006 * INPUT.settings.look;
    };
    const dragUp = (e: PointerEvent) => { fingers.delete(e.pointerId); spread = 0; };
    host.current?.addEventListener("pointerdown", dragDown);
    window.addEventListener("pointermove", dragMove);
    window.addEventListener("pointerup", dragUp); window.addEventListener("pointercancel", dragUp);

    // ?time=day|dusk|night previews the lighting; otherwise it follows UK time.
    const forced = map.story ? "day" : new URLSearchParams(window.location.search).get("time");
    let phase = map.land && map.land.kind !== "town" ? (["bethlehem", "olive-garden", "worship-field"].includes(map.land.id) ? "dusk" : "day") : forced === "day" || forced === "dusk" || forced === "night" ? forced : ukPhase();
    const lamp0 = LIGHT[indoors ? "indoors" : phase as Phase];
    toneTo(indoors ? "indoors" : phase as Phase);
    const hemi = new THREE.HemisphereLight(lamp0.above, lamp0.below, lamp0.ambient);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(lamp0.sun, lamp0.strength);
    sun.castShadow = visual.shadows;
    sun.shadow.mapSize.set(visual.shadowSize, visual.shadowSize);
    Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 80 });
    sun.shadow.bias = -0.00035;
    sun.shadow.normalBias = .025;
    sun.shadow.radius = 4;
    scene.add(sun, sun.target);
    if (phase !== "day" && !indoors) {
      const atmosphere = lamp0.sky;
      scene.background = new THREE.Color(atmosphere);
      scene.fog = new THREE.Fog(atmosphere, 38, 80);
    }
    if (indoors) {
      scene.background = new THREE.Color(backdropFor(map));
      scene.fog = null;
      // Electric indoor lighting stays warm and legible after sunset.
    }

    let presentation: ReturnType<typeof cinematicRenderer>;
    try { presentation=cinematicRenderer(renderer,scene,camera,visual); }
    catch { presentation={render:()=>renderer.render(scene,camera),resize:()=>{},dispose:()=>{}} as unknown as typeof presentation; }
    // Hand over this scene's last frame when the player walks into the next one.
    const takeVeil = () => { try { presentation.render(0); return renderer.domElement.toDataURL("image/jpeg", 0.82); } catch { return null; } };
    VEIL.take = takeVeil;

    // ── Build the world ──
    const world = new THREE.Group();
    const graceOccluders: {bounds:{x:number;y:number;w:number;h:number};materials:THREE.Material[]}[]=[];
    scene.add(world);
    const tiles = map.tiles;
    let disposeGroundStyle=()=>{};
    let disposeArchitecture=()=>{};
    const stationHoles=new Set<string>();
    if(london) for(const thing of buildLondon().things) if(thing.kind==="station")
      for(let y=thing.y;y<thing.y+thing.h;y++) for(let x=thing.x;x<thing.x+thing.w;x++) stationHoles.add(`${x},${y}`);
    if(map.island) for(let y=STREET_STAIRS.y;y<STREET_STAIRS.y+STREET_STAIRS.h;y++) for(let x=STREET_STAIRS.x;x<STREET_STAIRS.x+STREET_STAIRS.w;x++) stationHoles.add(`${x},${y}`);
    if (map.look !== undefined || map.grand || map.land) CAMERA_VIEW.yaw = map.look ?? -Math.PI / 2;
    const scenery = map.land ? buildLand(world, map, { bend, light: quality === "low" }) : map.corners?.length ? buildLand(world, map, { bend, light: quality === "low", only: map.corners }) : map.grand ? buildGrandLobby(world, map, { bend: () => {}, light: quality === "low" }) : null;
    if (!indoors && !map.story && !map.land) {
      const ground=groundMesh(tiles, highland,stationHoles,map.id === "woodland");
      const disposeTexture=london?applyGroundStyle(ground):()=>{};
      disposeGroundStyle=()=>{disposeTexture();ground.material.dispose();};
      world.add(ground);
    }
    const dressed = dressWorld(scene, world, map, { bend, holes: stationHoles, indoors: indoors && !map.story && !map.grand, outdoors: !indoors && !map.land && (!map.story || isGreen(landFor(map.story.id, map.story.chapter))), built: isChurchMap(map.id) || map.id === "workplace-pizzazz", tall: isChurchMap(map.id), plant: (x, z) => prop(world, "house-plant", x, z) });
    const wildlife = !indoors && !map.story && !map.land ? addWildlife(world, map, { bend, from: { x: Math.floor(PLAYER.x / TILE), y: Math.floor(PLAYER.y / TILE) }, light: quality === "low" }) : null;
    const signals = london ? streetSignals(world) : [];
    if (!indoors && !map.story && !map.land) {
      // A landscaped apron keeps the following camera above scenery at the edge.
      const apron = (x0: number, z0: number, x1: number, z1: number) => box(world, "#63765b", x0, -0.7, z0, x1, -0.35, z1);
      if (map.island) {
        // Left open over the station stairwell, so the steps really go down.
        const S = STREET_STAIRS, z0 = S.y - 0.6, z1 = S.y + S.h + 0.2;
        apron(-160, -160, map.cols + 160, z0); apron(-160, z1, map.cols + 160, map.rows + 160); apron(-160, z0, S.x - 0.1, z1); apron(S.x + S.w + 0.1, z0, map.cols + 160, z1);
      } else apron(-160, -160, map.cols + 160, map.rows + 160);
      // Around the map the land carries on at ground level, so nothing looks like it's floating on a ledge.
      const C = map.cols, R = map.rows, land = map.island ? "#8fae6e" : "#7f9a66";
      box(world, land, -160, -0.3, -160, C + 160, -0.02, 0);
      box(world, land, -160, -0.3, R, C + 160, -0.02, R + 160);
      box(world, land, -160, -0.3, 0, 0, -0.02, R);
      box(world, land, C, -0.3, 0, C + 160, -0.02, R);
      // Align the low perimeter wall with the existing impassable world bounds.
      const edges = [[-0.18, -0.18, map.cols + 0.18, 0], [-0.18, map.rows, map.cols + 0.18, map.rows + 0.18], [-0.18, 0, 0, map.rows], [map.cols, 0, map.cols + 0.18, map.rows]];
      for (const [x0, z0, x1, z1] of map.island ? [] : edges) {
        box(world, "#776b60", x0, 0, z0, x1, 0.65, z1);
        box(world, "#c9bea5", x0 - 0.03, 0.65, z0 - 0.03, x1 + 0.03, 0.74, z1 + 0.03);
      }
    }
    if (london || (map.island && map.id === "city")) world.add(roadMarkings(map));
    updateStreetSignals(signals, Date.now());
    const river=riverSurface(phase,map.cols,map.rows);
    const water = new THREE.Mesh(riverGeometry(tiles), river.material);
    bend(water.material);
    water.position.set(0, -0.3, 0);
    world.add(water);

    const spinners: THREE.Object3D[] = [];
    const lamps: THREE.Vector3[] = [];
    const jobs: Promise<unknown>[] = [];
    if (map.story) {
      bendAll(buildStoryLand(world, landFor(map.story.id, map.story.chapter)));
      setStoryLoading(false);
    } else if (indoors) {
      if (map.kind !== "train" && !map.grand) interior(world, map, jobs, station);
      if (map.lobby) lobbyDecor(world, map);
      if (map.kind === "home") {
        const style = Number(map.art?.split("-")[1] ?? 0);
        const wall = ["#e5dac9", "#b7c8bb", "#b49c8a", "#a9bda4", "#4c6063"][style % 5];
        box(world, wall, 1, 0.25, 1.92, 19, 3.1, 2.0);
        box(world, "#d9c5a1", 1, 2.96, 1.96, 19, 3.08, 2.06);
        for (const x of [3, 10, 16]) {
          box(world, "#29444a", x, 1.2, 2.03, x + 2, 2.65, 2.1);
          box(world, "#a9cfce", x + 0.08, 1.28, 2.1, x + 1.92, 2.57, 2.12);
          box(world, "#f2e6d0", x + 0.97, 1.2, 2.13, x + 1.03, 2.65, 2.17);
          box(world, "#f2e6d0", x, 1.88, 2.13, x + 2, 1.94, 2.17);
        }
      }
      if (station) {
        const ty = STATION_PLATFORM_Y + 3;
        box(world, "#2a2733", 1, -0.45, ty, map.cols - 1, -0.05, map.rows - 1);
        box(world, "#b8bcc8", 1, -0.05, ty + 0.9, map.cols - 1, 0, ty + 1.0);
        box(world, "#b8bcc8", 1, -0.05, ty + 2.0, map.cols - 1, 0, ty + 2.1);
        box(world, "#ffd400", 1, 0.02, ty - 0.35, map.cols - 1, 0.04, ty - 0.2);
        // Way out: real steps up to the street, through an opening in the wall.
        {
          const S = STATION_STAIRS, n = 8, depth = S.h / n;
          for (let i = 0; i < n; i++) {
            const z1 = S.y + S.h - i * depth, top = Math.min(1.4, (i + 0.5) * depth * 0.6);
            box(world, i % 2 ? "#cfc6b4" : "#d8cfbd", S.x, 0, z1 - depth, S.x + S.w, top, z1);
            box(world, "#f2c230", S.x, top - 0.01, z1 - 0.06, S.x + S.w, top + 0.005, z1);
          }
          for (const x of [S.x - 0.2, S.x + S.w]) box(world, "#9b8f7a", x, 0, S.y - 0.1, x + 0.2, 1.9, S.y + S.h);
          box(world, "#0d0c12", S.x, 1.4, 0.98, S.x + S.w, 2.9, 1.02);
          for (const x of [S.x - 0.12, S.x + S.w + 0.02]) cyl(world, "#d7dbe3", x + 0.05, S.y + S.h / 2, 0.9, 0.95, 0.03, 6);
          const out = sign("Way out  ·  Street", { bg: "#ffd400", fg: "#141418", w: 2.6, h: 0.4, font: "bold 56px sans-serif" });
          out.position.set(S.x + S.w / 2, 3.1, 1.06);
          world.add(out);
        }
        const board = sign("1 Grace Line · Island trains", { bg: "#141418", fg: "#ffd400", w: 3, h: 0.4, font: "bold 64px monospace" });
        board.position.set(map.cols - 5, 3.4, 8.2);
        world.add(board);
        const name = sign(map.name.replace(/ station$/, ""), { bg: "#ffffff", fg: "#13203a", w: 5, h: 0.7, badge: true });
        name.position.set(map.cols / 2, 2.3, 1.02);
        world.add(name);
        // You've just stepped off: start with the train standing at the platform.
        if (TRAIN_CALL.at < 0) TRAIN_CALL.at = performance.now() - 6500;
        const train = tubeTrain();
        world.userData.stationTrain = train;
        // The train only shows inside the station: it comes out of one tunnel and leaves by the other.
        const clip = [new THREE.Plane(new THREE.Vector3(1, 0, 0), -1.6), new THREE.Plane(new THREE.Vector3(-1, 0, 0), map.cols - 1.6)];
        train.traverse((o) => {
          const m = o as THREE.Mesh;
          if (m.isMesh) {
            m.material = (m.material as THREE.Material).clone();
            (m.material as THREE.Material).clippingPlanes = clip;
          }
        });
        renderer.localClippingEnabled = true;
        // Tunnel mouths at both ends of the platform.
        for (const tx of [1, map.cols - 2.6]) {
          box(world, "#4a4552", tx, -0.45, ty - 0.1, tx + 1.6, 2.8, ty + 0.1);
          box(world, "#0b0a0f", tx + (tx < 5 ? 0 : 0.1), -0.45, ty + 0.1, tx + 1.5, 2.6, map.rows - 1);
          box(world, "#d9d2c3", tx - 0.1, 2.6, ty - 0.15, tx + 1.7, 2.9, ty + 0.15);
        }
        train.position.set(-30, -0.05, ty + 1.5);
        train.userData.train = true;
        world.add(train);
        spinners.push(train);
      }
    } else if (map.land) {
      /* Everything here comes from buildLand. */
    } else if (outdoors) {
      for (let y = 0; y < map.rows; y++)
        for (let x = 0; x < map.cols; x++) {
          const ch = map.tiles[y][x];
          const g = new THREE.Group();
          world.add(g);
          const r = (((x * 2654435761) ^ (y * 40503)) >>> 0) / 4294967296;
          if (ch === "T" && map.id === "woodland") {
            // Forest kit from Blender (create_forest_kit.py): tiered and tall pines, round broadleaves.
            const kind = ["pine-tiered-0", "pine-tall-0", "pine-tiered-2", "tree-round-0", "pine-tall-1", "pine-tiered-1", "tree-round-1"][Math.floor(r * 7)];
            const size = kind.startsWith("tree-round") ? 2.4 : kind.startsWith("pine-tall") ? 2.6 : 2.8;
            jobs.push(place(g, `/world3d/forest/${kind}.glb`, x + .5 - size / 2 + (r - .5) * .5, y + .5 - size / 2 + (r * 7 % 1 - .5) * .5, size, size));
          } else if (ch === "T") jobs.push(place(g, `/world3d/suburban/${(x + y) % 3 === 1 ? "tree-small" : "tree-large"}.glb`, x - .4, y - .4, 2.2, 2.2));
          else if (ch === "g" && map.id === "woodland" && r < .14) {
            // Undergrowth: flowers, mushrooms and ferns everywhere; rocks, bushes and logs near the trees.
            const nearTrees = ["T"].includes(map.tiles[y - 1]?.[x] ?? "") || map.tiles[y + 1]?.[x] === "T" || map.tiles[y]?.[x - 1] === "T" || map.tiles[y]?.[x + 1] === "T";
            const kind = r < .04 ? "flowers" : r < .065 ? "mushrooms" : r < .1 ? "fern" : !nearTrees ? null : r < .118 ? "bush" : r < .132 ? (r * 1000 % 2 < 1 ? "rock-0" : "rock-1") : "log";
            const size = kind === "bush" ? 1.2 : kind?.startsWith("rock") ? 1.1 : kind === "log" ? 1.4 : .7;
            if (kind) jobs.push(place(g, `/world3d/forest/${kind}.glb`, x + .5 - size / 2, y + .5 - size / 2, size, size));
          }
          else if (ch === "L") jobs.push(place(g, "/world3d/roads/light-square.glb", x, y, 1, 1, 0.12));
          else if (ch === "-" && !stationHoles.has(`${x},${y}`)) {
            const path = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat((x + y) % 2 ? "#d9d5cf" : "#cfcbc8"));
            path.rotation.x = -Math.PI / 2; path.position.set(x + 0.5, 0.025, y + 0.5); path.receiveShadow = true; world.add(path);
          } else if (ch === "B") {
            box(g, "#775237", x + 0.1, 0.42, y + 0.16, x + 0.9, 0.54, y + 0.84);
            box(g, "#63432f", x + 0.18, 0.08, y + 0.22, x + 0.29, 0.42, y + 0.31);
            box(g, "#63432f", x + 0.71, 0.08, y + 0.69, x + 0.82, 0.42, y + 0.78);
            box(g, "#775237", x + 0.1, 0.57, y + 0.17, x + 0.9, 0.84, y + 0.31);
          }
        }
      for (const [index, st] of map.structures.entries()) {
        const g = new THREE.Group();
        world.add(g);
        if (map.island && (st.label === "Pizzazz Pizza" || st.label === "Kharis Café")) {
          const shop = st.label === "Pizzazz Pizza" ? "pizzazz" : "cafe";
          jobs.push(place(g, `/world3d/restaurant-${shop}.glb?v=1`, st.x, st.y, st.w, st.h, 0, Math.PI));
          const name = sign(st.label.toUpperCase(), { bg: "#1f1a24", fg: shop === "pizzazz" ? "#ffd166" : "#f4ead2", w: 6.4, h: .6 });
          name.position.set(st.x + st.w / 2, 3.1, st.y + st.h - (st.doorInset ?? 0) + .25);
          g.add(name);
          continue;
        }
        if (map.island && st.label === "Your house") {
          // Blender house (create_player_house.py). Its own front door is swapped for the animated one.
          jobs.push(place(g, "/world3d/player-house.glb?v=1", st.x + 0.2, st.y, 7.6, 7.43, 0, Math.PI).then(o => { o.traverse(n => { if (n.name === "door") n.visible = false; }); }));
          continue;
        }
        if (map.island && st.label === "Kairos Mall") {
          // A bright glass-fronted mall with a canopy and a big sign.
          box(g, "#e8e2d4", st.x, 0, st.y, st.x + st.w, 4.2, st.y + st.h);
          box(g, "#2b5fd9", st.x - 0.1, 4.2, st.y - 0.1, st.x + st.w + 0.1, 4.6, st.y + st.h + 0.1);
          const glass = new THREE.Mesh(new THREE.BoxGeometry(st.w - 1, 3, 0.06), new THREE.MeshStandardMaterial({ color: "#9fc3d6", roughness: 0.15, metalness: 0.2 }));
          glass.position.set(st.x + st.w / 2, 1.7, st.y + st.h + 0.02);
          g.add(glass);
          for (let x = st.x + 1; x <= st.x + st.w - 1; x += 2) box(g, "#d7dbe3", x - 0.06, 0.2, st.y + st.h, x + 0.06, 3.2, st.y + st.h + 0.08);
          box(g, "#1f1a24", st.x + 3, 3.25, st.y + st.h, st.x + st.w - 3, 3.4, st.y + st.h + 1.4);
          const name = sign("KAIROS MALL", { bg: "#2b5fd9", fg: "#ffffff", w: 6, h: 0.75, font: "bold 80px sans-serif" });
          name.position.set(st.x + st.w / 2, 3.85, st.y + st.h + 0.12);
          g.add(name);
          const sub = sign("Kharis Wear · Clothes · Furniture · Home · Tech", { bg: "#f5c518", fg: "#111014", w: 7, h: 0.38, font: "bold 44px sans-serif" });
          sub.position.set(st.x + st.w / 2, 2.95, st.y + st.h + 0.1);
          g.add(sub);
          continue;
        }
        if (map.island && st.label.endsWith(" Station")) {
          // A Grace Line entrance: two kiosks either side of an open stairwell going down.
          const S = STREET_STAIRS, top = S.y + S.h + 0.2, n = 10, depth = (top - S.y) / n;
          box(g, "#1b1a20", S.x, -2.3, S.y - 0.6, S.x + S.w, -1.95, top);
          for (let i = 0; i < n; i++) {
            const z1 = top - i * depth, y = -Math.min(1.9, (i + 0.5) * depth * 0.6);
            box(g, i % 2 ? "#b9ad95" : "#d9cfbd", S.x, -2.0, z1 - depth, S.x + S.w, y, z1);
            box(g, "#8d8270", S.x, y - 0.12, z1 - 0.02, S.x + S.w, y, z1 + 0.005);
            box(g, "#f2c230", S.x, y - 0.005, z1 - 0.1, S.x + S.w, y + 0.012, z1);
          }
          for (const x of [S.x - 0.2, S.x + S.w]) {
            box(g, "#b6a68a", x, -2.0, S.y - 0.4, x + 0.2, 0.3, top);
            for (let z = S.y + 0.3; z < top; z += 0.45) box(g, "#293d3c", x + 0.07, 0.3, z, x + 0.13, 1.05, z + 0.06);
            box(g, "#293d3c", x + 0.03, 1.0, S.y, x + 0.17, 1.08, top);
          }
          // The passage at the bottom, lit inside.
          box(g, "#d8cfbd", S.x - 0.2, -2.0, S.y - 0.8, S.x + S.w + 0.2, 0.9, S.y - 0.6);
          box(g, "#0d0c12", S.x + 0.2, -1.95, S.y - 0.6, S.x + S.w - 0.2, -0.2, S.y - 0.55);
          box(g, "#fff1c9", S.x + 0.2, -0.35, S.y - 0.55, S.x + S.w - 0.2, -0.25, S.y - 0.5);
          for (const [x0, x1] of [[st.x, S.x - 0.2], [S.x + S.w + 0.2, st.x + st.w]]) {
            box(g, "#a9443c", x0, 0, st.y, x1, 2.6, st.y + st.h);
            box(g, "#7d2f2b", x0 - 0.04, 0, st.y - 0.04, x1 + 0.04, 0.42, st.y + st.h + 0.04);
            for (const h of [0.42, 1.78]) box(g, "#f1e6d0", x0 - 0.05, h, st.y - 0.05, x1 + 0.05, h + 0.08, st.y + st.h + 0.05);
            for (let z = st.y + 0.7; z < st.y + st.h - 0.9; z += 1.7) for (const x of [x0 - 0.03, x1 - 0.02]) { box(g, "#f1e6d0", x, 0.7, z, x + 0.05, 1.7, z + 0.9); box(g, "#8fc3d6", x - 0.012, 0.78, z + 0.08, x + 0.062, 1.62, z + 0.82); }
            box(g, "#253e3c", x0 - 0.05, 2.6, st.y - 0.05, x1 + 0.05, 2.9, st.y + st.h + 0.05);
            box(g, "#2b5fd9", x0, 1.9, st.y + st.h, x1, 2.1, st.y + st.h + 0.04);
            facadeWindow(g, x0 + 0.35, 0.9, st.y + st.h, 0.9, 0.8);
          }
          box(g, "#253e3c", S.x - 0.3, 2.6, S.y - 0.8, S.x + S.w + 0.3, 2.8, S.y + 0.6);
          // The name board sits on a fascia built up from the canopy (not hovering above it).
          box(g, "#253e3c", st.x + st.w / 2 - 2.55, 2.75, st.y + st.h - 0.15, st.x + st.w / 2 + 2.55, 3.7, st.y + st.h + 0.03);
          const name = sign(st.label.replace(/ Station$/, ""), { bg: "#ffffff", fg: "#13203a", w: 4.6, h: 0.6, badge: true });
          name.position.set(st.x + st.w / 2, 3.25, st.y + st.h + 0.06);
          g.add(name);
          for (const x of [st.x + 1.4, st.x + st.w - 1.4]) {
            const hex = cyl(g, "#2b5fd9", x, st.y + st.h + 0.35, 2.4, 2.46, 0.38, 6);
            hex.rotation.x = Math.PI / 2;
            cyl(g, "#2a2730", x, st.y + st.h + 0.35, 0, 2.4, 0.05, 8);
          }
          continue;
        }
        if (map.island && st.label === "Kharis Church") {
          jobs.push(place(g, "/world3d/spurgeons-college.glb?v=2", st.x, st.y, st.w, st.h, 0, Math.PI));
          // Teak benches on the lawn, as in the photographs; the terrace balustrade is in the model.
          for (const bx of [st.x + 3, st.x + st.w - 6]) {
            box(g, "#8b6a4c", bx, .42, st.y + st.h + 2.2, bx + 2.2, .5, st.y + st.h + 2.7);
            box(g, "#8b6a4c", bx, .5, st.y + st.h + 2.6, bx + 2.2, .95, st.y + st.h + 2.7);
            for (const lx of [bx + .1, bx + 2]) box(g, "#6c513a", lx, 0, st.y + st.h + 2.2, lx + .1, .42, st.y + st.h + 2.7);
          }
          continue;
        }
        if(st.grace){
          const faded:{bounds:typeof st;materials:THREE.Material[]}={bounds:st,materials:[]};graceOccluders.push(faded);
          jobs.push(place(g,'/world3d/grace-pavilion.glb',st.x,st.y,st.w,st.h,0,0).then(model=>{model.traverse(node=>{const mesh=node as THREE.Mesh;if(!mesh.isMesh)return;const original=mesh.material as THREE.MeshStandardMaterial;const m=original.clone();m.transparent=true;if(original.name==='top'||original.name==='roof')m.color.set(st.accent);mesh.material=m;faded.materials.push(m);});}));
          const sg=sign(st.label,{bg:st.accent,fg:'#fff7e6',w:Math.min(st.w-.3,5),h:.48});
          sg.position.set(st.x+st.w/2,2.35,st.y+st.h+.06);g.add(sg);
          if(st.game){const marker=sign(String(map.structures.filter(s=>s.game).findIndex(s=>s.game===st.game)+1).padStart(2,'0'),{bg:'#30213e',fg:'#f6d68e',w:.8,h:.8});marker.position.set(st.x+.65,1.35,st.y+st.h+.08);g.add(marker);}
          continue;
        }
        const front = st.y + st.h;
        const stone = ["#d98f6c", "#a9c2a4", "#efdfc0", "#9fbcd2", "#d9a9a0"][index % 5];
        box(g, stone, st.x, 0, st.y, st.x + st.w, 3.2, front);
        box(g, ARCH.ink, st.x, 0.12, front - 0.05, st.x + st.w, 0.38, front + 0.03);
        box(g, "#253e3c", st.x - 0.05, 2.6, front - 0.05, st.x + st.w + 0.05, 3.3, front + 0.05);
        box(g, ARCH.brass, st.x - 0.06, 2.55, front, st.x + st.w + 0.06, 2.62, front + 0.08);
        box(g, ARCH.stone, st.x - 0.08, 3.3, st.y - 0.08, st.x + st.w + 0.08, 3.46, front + 0.08);
        box(g, st.accent, st.x + 0.3, 3.47, front - 0.18, st.x + 2.1, 3.55, front + 0.04);
        for (let i = 0; i < st.w - 1; i += 1.5) facadeWindow(g, st.x + 0.4 + i, 1.2, front, 0.7, 1.0);
        // The sides and back are finished too: a plinth, a string course and framed windows.
        box(g, "#6d6470", st.x - 0.05, 0, st.y - 0.05, st.x + st.w + 0.05, 0.4, front - 0.06);
        box(g, "#fff3de", st.x - 0.05, 2.36, st.y - 0.05, st.x + st.w + 0.05, 2.46, front - 0.06);
        for (let z = st.y + 0.6; z < front - 1.1; z += 1.7) for (const x of [st.x - 0.05, st.x + st.w - 0.01]) { box(g, "#fff3de", x, 0.85, z, x + 0.06, 2.05, z + 0.95); box(g, "#7fb4cc", x - 0.012, 0.95, z + 0.09, x + 0.072, 1.95, z + 0.86); }
        for (let i = 0.6; i < st.w - 1.1; i += 1.7) { box(g, "#fff3de", st.x + i, 0.85, st.y - 0.05, st.x + i + 0.95, 2.05, st.y + 0.01); box(g, "#7fb4cc", st.x + i + 0.09, 0.95, st.y - 0.062, st.x + i + 0.86, 1.95, st.y); }
        entrance(g, st.x + st.w / 2, front + 0.04, "#253e3c", 1.3);
        architecturalPlanter(g, st.x + 0.55, front - 0.25);
        if (index % 2 === 0) artFrontage(g, st.x, front + 0.09, st.w, index % 3);
        const sg = sign(st.label, { bg: "#253e3c", fg: "#fff3d8", w: Math.min(st.w - 0.4, 5), h: 0.55, logo: st.companyId ?? null });
        sg.position.set(st.x + st.w / 2, 2.95, st.y + st.h + 0.07);
        g.add(sg);
      }
      // LTBS: every story and Scripture challenge is a walk-in portal gate (Blender: create_story_portal.py)
      // with a swirling purple opening, a glow pool, purple motes drifting out and a name tag.
      let moteTex: THREE.CanvasTexture | null = null;
      const moteSprite = () => {
        if (moteTex) return moteTex;
        const c = document.createElement("canvas"); c.width = c.height = 64;
        const x = c.getContext("2d")!; const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
        g.addColorStop(0, "rgba(255,240,255,1)"); g.addColorStop(0.25, "rgba(200,140,255,.9)"); g.addColorStop(1, "rgba(120,40,220,0)");
        x.fillStyle = g; x.fillRect(0, 0, 64, 64);
        return (moteTex = new THREE.CanvasTexture(c));
      };
      const storyPortal = (portal: Portal) => {
        const cx = portal.rect.x / TILE + portal.rect.w / TILE / 2, cz = portal.rect.y / TILE + portal.rect.h / TILE / 2;
        const gate = new THREE.Group(); gate.position.set(cx, 0, cz); world.add(gate);
        // Story portals are grand; the Scripture challenge gates are smaller so the precinct isn't crowded.
        if (portal.to.kind === "scripture-challenge") gate.scale.setScalar(0.66);
        jobs.push(loader.loadAsync("/world3d/story-portal.glb?v=1").then(g => { if (disposed) return; const m = g.scene.clone(true); m.rotation.y = Math.PI; m.traverse(n => { const mesh = n as THREE.Mesh; if (mesh.isMesh) mesh.castShadow = true; }); bendAll(m); gate.add(m); }));
        const swirl = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 2.7), new THREE.ShaderMaterial({
          uniforms: { uTime: { value: 0 } }, transparent: true, depthWrite: false, toneMapped: false,
          vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
          fragmentShader: "uniform float uTime; varying vec2 vUv; float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5); } void main(){ vec2 p = vUv - 0.5; p.x *= 0.74; float r = length(p); float a = atan(p.y, p.x); float swirl = sin(a * 3.0 + r * 22.0 - uTime * 3.2) * 0.5 + 0.5; float rings = sin(r * 34.0 - uTime * 4.5) * 0.5 + 0.5; vec2 cell = floor(vUv * vec2(18.0, 24.0) + vec2(0.0, uTime * 2.0)); float spark = step(0.965, h(cell)); vec3 deep = vec3(0.20, 0.03, 0.42), mid = vec3(0.55, 0.22, 0.95), hot = vec3(0.92, 0.72, 1.0); vec3 c = mix(deep, mid, swirl * 0.75 + rings * 0.25); c = mix(c, hot, smoothstep(0.42, 0.0, r) * 0.35 + spark * 0.8); gl_FragColor = vec4(c, 0.93); }",
        }));
        swirl.position.set(0, 0.16 + 1.35, 0.02); gate.add(swirl);
        const pool = new THREE.Mesh(new THREE.CircleGeometry(1.7, 24), new THREE.MeshBasicMaterial({ color: "#9b5cff", transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
        pool.rotation.x = -Math.PI / 2; pool.position.set(0, 0.03, 0.6); gate.add(pool);
        const count = 36, pos = new Float32Array(count * 3), seed = new Float32Array(count);
        for (let i = 0; i < count; i++) { seed[i] = Math.random(); pos[i * 3] = (Math.random() - 0.5) * 1.8; pos[i * 3 + 1] = 0.3 + Math.random() * 2.5; pos[i * 3 + 2] = Math.random() * 1.5; }
        const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        const motes = new THREE.Points(geo, new THREE.PointsMaterial({ color: "#b06cff", map: moteSprite(), size: 0.32, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
        gate.add(motes);
        const name = portal.to.kind === "story-enter" ? portal.label.replace(/^Enter\s+/i, "") : portal.label;
        const tag = sign(name, { bg: "#120c18", fg: "#f5b83d", w: Math.min(3.4, 1 + name.length * 0.13), h: 0.46 });
        tag.position.set(0, 4.15, 0.05); gate.add(tag);
        portalGates.push({ swirl, motes, pos, seed, pool });
      };
      // LTBS story biomes: each story's corner of the island is a little world of its own,
      // with a board that tells you what the story is about.
      const storyBoard = (b: (typeof STORY_BIOMES)[number]) => {
        const c = document.createElement("canvas"); c.width = 640; c.height = 400;
        const x = c.getContext("2d")!;
        x.fillStyle = "#fff8ec"; x.fillRect(0, 0, 640, 400);
        x.strokeStyle = "#120c18"; x.lineWidth = 16; x.strokeRect(8, 8, 624, 384);
        x.fillStyle = "#6b3fa0"; x.fillRect(16, 16, 608, 92);
        x.fillStyle = "#f5b83d"; x.font = "900 54px system-ui, sans-serif"; x.textBaseline = "middle"; x.fillText(`${b.name}`, 40, 64);
        x.fillStyle = "#fff8ec"; x.font = "800 26px system-ui, sans-serif"; x.textAlign = "right"; x.fillText(b.ref, 600, 64); x.textAlign = "left";
        x.fillStyle = "#120c18"; x.font = "700 30px system-ui, sans-serif";
        wrapLines(b.blurb, 560, (t) => x.measureText(t).width).slice(0, 6).forEach((l, i) => x.fillText(l, 40, 150 + i * 40));
        const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
        const g = new THREE.Group();
        box(g, "#120c18", -1.62, 0.95, -0.08, 1.62, 3.05, 0.02);
        const face = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 1.94), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); face.position.set(0, 2, 0.03); g.add(face);
        box(g, "#6b4a2b", -1.3, 0, -0.1, -1.1, 1.0, 0.1); box(g, "#6b4a2b", 1.1, 0, -0.1, 1.3, 1.0, 0.1);
        g.position.set(b.portal[0] + 5, 0, b.portal[1] + 2.4); world.add(g);
      };
      const storyBiome = (b: (typeof STORY_BIOMES)[number]) => {
        const [px, pz] = b.portal, cx = px + 1, x0 = b.x, x1 = b.x + b.w, z0 = b.y, z1 = b.y + b.h;
        const rnd = (i: number) => Math.abs(Math.sin(i * 12.9898 + b.x * 78.233)) % 1;
        if (b.theme === "pasture") {
          for (let i = 0; i < 4; i++) { const hill = new THREE.Mesh(new THREE.ConeGeometry(1.4 + rnd(i) * 0.8, 1.2 + rnd(i + 9), 6), mat(i % 2 ? "#6fae55" : "#5d9a49")); hill.position.set(x0 + 1 + i * 3.2, 0.6, z0 + 0.6); world.add(hill); }
          box(world, "#46a6cf", x0, 0.01, z1 - 1.3, x1, 0.05, z1 - 0.7);                                   // the brook (five smooth stones)
          for (let i = 0; i < 5; i++) { const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.13, 0), mat("#d6d2c8")); st.position.set(x0 + 2 + i * 0.4, 0.08, z1 - 1); world.add(st); }
          for (let i = 0; i < 5; i++) {
            const hx = x0 + 1.5 + rnd(i + 20) * (b.w - 3), hz = z0 + 2 + rnd(i + 30) * (b.h - 3.5);
            const sheep = prop(world, "sheep", hx, hz, { scale: [1, 0.72, 1.1, 0.85, 1][i], ready: (o) => { const head = o.getObjectByName("head"); if (head) biomeMovers.push((t) => { head.rotation.x = Math.max(0, Math.sin(t * 0.7 + i * 2)) * 0.7; }); } });
            biomeMovers.push((t) => { const a = t * 0.25 + i * 1.3; sheep.position.set(hx + Math.cos(a) * 0.6, Math.abs(Math.sin(t * 3 + i)) * 0.03, hz + Math.sin(a) * 0.3); sheep.rotation.y = -a + Math.PI; });
          }
          prop(world, "round-tree", x1 - 1.2, z0 + 1, { scale: 1.1 }); prop(world, "round-tree", x0 + 0.8, z0 + 1.1, { scale: 0.85, turn: 2 }); prop(world, "signpost", x1 - 1, z1 - 1.6, { turn: -0.3 });
          cyl(world, "#6b4a2b", x0 + 1.2, z0 + 3, 0, 1.4, 0.05, 6); cyl(world, "#6b4a2b", x0 + 1.2, z0 + 3, 1.3, 1.36, 0.25, 6);        // shepherd's crook post
        } else if (b.theme === "field") {
          for (let zz = z0 + 0.5; zz < z1 - 0.3; zz += 0.55) for (let xx = x0 + 0.4; xx < x1 - 0.3; xx += 0.45) {
            if (Math.abs(xx - cx) < 2.2 && zz < pz + 3) continue;
            const stalk = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.55 + rnd(xx * 3 + zz) * 0.25, 4), mat(rnd(xx + zz * 7) > 0.5 ? "#e6c25a" : "#d4a93f"));
            stalk.position.set(xx + (rnd(xx * zz) - 0.5) * 0.15, 0.3, zz); world.add(stalk);
            biomeMovers.push((t) => { stalk.rotation.z = Math.sin(t * 1.6 + xx * 0.7) * 0.12; });
          }
          for (const [sx, sz] of [[x1 - 2.4, z1 - 1.2], [x1 - 3.6, z1 - 0.8]]) { cyl(world, "#d9b04a", sx, sz, 0, 0.8, 0.22, 7, 0.12); cyl(world, "#a77f2d", sx, sz, 0.35, 0.45, 0.24, 7); }
          prop(world, "market-stall", x0 + 2.2, z0 + 1.2, { scale: 0.85 }); prop(world, "cafe-table", x0 + 4.9, z0 + 1.5, { scale: 0.75 });
          cyl(world, "#a6a2a8", x0 + 1.6, z1 - 1.4, 0, 0.6, 0.55, 8); cyl(world, "#46a6cf", x0 + 1.6, z1 - 1.4, 0.55, 0.6, 0.42, 8);   // well
        } else if (b.theme === "palace") {
          box(world, "#6b3fa0", cx - 0.8, 0.01, pz + 2, cx + 0.8, 0.04, z1);                                      // royal carpet
          box(world, "#f5b83d", cx - 0.85, 0.01, pz + 2, cx - 0.75, 0.045, z1); box(world, "#f5b83d", cx + 0.75, 0.01, pz + 2, cx + 0.85, 0.045, z1);
          for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
            const colX = cx + side * (2.6 + i * 1.6), colZ = pz + 1.5 + i * 0.5;
            cyl(world, "#efe6d2", colX, colZ, 0, 2.6, 0.24, 8); box(world, "#f5b83d", colX - 0.34, 2.6, colZ - 0.34, colX + 0.34, 2.85, colZ + 0.34);
          }
          const sceptre = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), new THREE.MeshStandardMaterial({ color: "#f5b83d", emissive: "#8a5a00", flatShading: true }));
          sceptre.position.set(cx + 3.2, 1.6, z1 - 1.4); world.add(sceptre); cyl(world, "#f5b83d", cx + 3.2, z1 - 1.4, 0, 1.4, 0.05, 6);
          biomeMovers.push((t) => { sceptre.rotation.y = t; sceptre.position.y = 1.6 + Math.sin(t * 2) * 0.06; });
        } else if (b.theme === "den") {
          for (let i = 0; i < 7; i++) { const h = 1.6 + rnd(i) * 1.5, xx = x0 + (i + 0.5) * (b.w / 7), c = new THREE.Mesh(tapered(b.w / 7 * 1.25, h, 1.5 + rnd(i + 3) * 0.6, 0.55), mat(["#c48a4a", "#b07338", "#d29c5c"][i % 3])); c.position.set(xx, h / 2, z0 + 0.7); c.rotation.y = (rnd(i + 5) - 0.5) * 0.6; c.castShadow = c.receiveShadow = true; world.add(c); }
          for (let i = 0; i < 3; i++) {
            const lx = x0 + 2 + i * 5.2 - (i === 1 ? -0.6 : 0), lz = z0 + 3.2 + rnd(i + 7) * 1.4;
            prop(world, "lion", lx, lz, { turn: [0.5, -0.35, 0.15][i], scale: [1.05, 0.95, 1.1][i], ready: (lion) => {
              const tail = lion.getObjectByName("tail"), head = lion.getObjectByName("head");
              biomeMovers.push((t) => { if (tail) tail.rotation.y = Math.sin(t * 1.7 + i * 2) * 0.45; if (head) { head.rotation.y = Math.sin(t * 0.5 + i * 1.9) * 0.4; head.rotation.x = Math.sin(t * 1.3 + i) * 0.05; } });
            } });
          }
          for (const tx of [cx - 2.4, cx + 2.4]) {
            prop(world, "torch", tx, pz + 1.6, { ready: (torch) => { const flame = torch.getObjectByName("glow"); if (flame) biomeMovers.push((t) => { flame.scale.set(1, 1 + Math.sin(t * 9 + tx) * 0.05, 1); }); } });
          }
        }
        storyBoard(b);
      };
      if (map.island) {
        for (const portal of map.portals.filter(portal => ["games","act","story-enter","scripture-challenge"].includes(portal.to.kind))) {
          if (map.id === "scripture-island" && (portal.to.kind === "story-enter" || portal.to.kind === "scripture-challenge")) { storyPortal(portal); continue; }
          const marker = sign(portal.label, { bg: "#38214e", fg: "#f8dfa1", w: 4, h: .5 });
          marker.position.set(portal.rect.x/TILE+1,1.6,portal.rect.y/TILE-.3);world.add(marker);
          cyl(world,"#d8cdb8",portal.rect.x/TILE+1,portal.rect.y/TILE-.3,0,1.4,.065,8);
        }
        if (map.id === "scripture-island") for (const b of STORY_BIOMES) storyBiome(b);
        if (map.id === "city") {
          const events=sign("KHARIS · SUNDAY WORSHIP · PRAYER · FELLOWSHIP",{bg:"#38214e",fg:"#f8dfa1",w:8,h:.8});events.position.set(34,4.4,21.2);world.add(events);
          // Two posts hold the banner up.
          for (const x of [30.1, 37.9]) box(world, "#2a2730", x - 0.08, 0, 21.12, x + 0.08, 4.8, 21.28);
        }
      }
      if(map.id === "universities") {
        for(const st of map.structures)for(let i=0;i<4;i++) {
          const column=new THREE.Mesh(new THREE.CylinderGeometry(0.18,0.2,2.3,12),mat("#f7f1e6"));
          column.position.set(st.x+1.4+i*2.8,1.15,st.y+st.h-0.3);world.add(column);
        }
      }
    } else if (highland) {
      const H = buildHighlands();
      for (const t of H.things) {
        const g = new THREE.Group();
        world.add(g);
        if (t.kind === "mountain") {
          const geo = new THREE.BoxGeometry(1, 1, 1);
          const cx = t.x + t.w / 2;
          const cz = t.y + t.h / 2;
          for (let yy = t.y; yy < t.y + t.h; yy++)
            for (let xx = t.x; xx < t.x + t.w; xx++) {
              const dd = Math.hypot((xx + 0.5 - cx) / (t.w / 2), (yy + 0.5 - cz) / (t.h / 2));
              if (dd > 1) continue;
              const n = Math.sin(xx * 0.9 + t.x) * 0.35 + Math.cos(yy * 1.3 + t.y) * 0.35;
              const hh = Math.max(0.4, Math.round((t.peak * (1 - dd ** 1.25) + n) * 2) / 2);
              const f = hh / t.peak;
              const m = new THREE.Mesh(geo, mat(f > 0.72 ? "#f4f6fa" : f > 0.42 ? "#a19fa9" : f > 0.3 ? "#8c8a93" : (xx + yy) % 3 ? "#86c062" : "#79b457"));
              m.scale.set(1, hh, 1);
              m.position.set(xx + 0.5, hh / 2, yy + 0.5);
              m.castShadow = m.receiveShadow = true;
              g.add(m);
            }
        } else if (t.kind === "pine") jobs.push(place(g, `/world3d/nature/${["tree_pineTallA", "tree_pineRoundB", "tree_pineDefaultA", "tree_pineTallC"][(t.x + t.y) % 4]}.glb`, t.x - 0.25, t.y - 0.25, 1.5, 1.5));
        else if (t.kind === "rock") jobs.push(place(g, `/world3d/nature/${(t.x + t.y) % 2 ? "rock_largeA" : "rock_largeC"}.glb`, t.x + 0.05, t.y + 0.05, 0.9, 0.9));
        else if (t.kind === "flower") jobs.push(place(g, `/world3d/nature/${["flower_redA", "flower_yellowB", "flower_purpleA"][(t.x + t.y) % 3]}.glb`, t.x + 0.3, t.y + 0.3, 0.4, 0.4));
        else if (t.kind === "tent") jobs.push(place(g, "/world3d/nature/tent_detailedOpen.glb", t.x + 0.1, t.y + 0.1, 1.8, 1.8));
        else if (t.kind === "campfire") jobs.push(place(g, "/world3d/nature/campfire_stones.glb", t.x + 0.1, t.y + 0.1, 0.8, 0.8));
        else if (t.kind === "building") {
          terrace(g, t, true);
          if (t.label) {
            const sg = sign(t.label, { bg: t.label.includes("Cafe") ? "#2d6a4f" : "#7a4f32", fg: "#ffffff", w: 2.6, h: 0.45 });
            sg.position.set(t.x + t.w / 2, 1.05, t.y + t.h + 0.04);
            g.add(sg);
          }
        }
        else if (t.kind === "station") {
          box(g, "#b5463a", t.x + 0.05, 0, t.y + 0.05, t.x + t.w - 0.05, 2.6, t.y + t.h - 0.05);
          box(g, "#2d1b69", t.x, 2, t.y + t.h - 0.1, t.x + t.w, 2.35, t.y + t.h);
          const nm = sign(t.name, { bg: "#ffffff", fg: "#13203a", w: t.w + 0.4, h: 0.5, badge: true });
          nm.position.set(t.x + t.w / 2, 2.18, t.y + t.h + 0.04);
          g.add(nm);
        } else if (t.kind === "lamp") {
          jobs.push(place(g, "/world3d/roads/light-square.glb", t.x, t.y, 1, 1, 0.1));
          lamps.push(new THREE.Vector3(t.x + 0.5, 2, t.y + 0.5));
        } else if (t.kind === "bench") prop(g, "bench", t.x + 0.5, t.y + 0.5, { y: 0.05, scale: 0.8 });
      }
    } else {
      const L = buildLondon();
      for (const t of L.things) {
        const g = new THREE.Group();
        world.add(g);
        if (t.kind === "building") {
          jobs.push(building(g, t));
          if (!t.companyId && t.id !== "district-kharis-church" && !t.id.startsWith("hotel-") && t.style !== "terrace" && t.w >= 5 && (t.x + t.y) % 3 === 0) {
            artFrontage(g, t.x, t.y + t.h + 0.1, t.w, Math.floor((t.x + t.y) / 3) % 3);
          }
          const co = t.companyId ? COMPANIES.find((c) => c.id === t.companyId) : null;
          if (co) {
            const sg = sign(co.name, { bg: co.accent, fg: "#13203a", w: Math.min(t.w - 0.4, 4), h: 0.4, logo: co.id });
            sg.position.set(t.x + t.w / 2, 1.73, t.y + t.h + (co.building === "cinema" ? 0.3 : 0.04));
            g.add(sg);
          }
        }
        else if (t.kind === "landmark") {
          landmark(g, t);
          g.traverse((c) => c.userData.spin && spinners.push(c));
        } else if (t.kind === "tree") {
          // Rounded planted trees are supplied in one shared scenery batch below.
        }
        else if (t.kind === "lamp") {
          heritageLamp(g, t.x, t.y);
          lamps.push(new THREE.Vector3(t.x + 0.5, 2, t.y + 0.5));
        } else if (t.kind === "phonebox") {
          telephoneBox(g, t.x, t.y);
        } else if (t.kind === "postbox") prop(g, "postbox", t.x + 0.5, t.y + 0.5, { y: 0.1 });
        else if (t.kind === "bench") {
          prop(g, "bench", t.x + 0.5, t.y + 0.5, { y: 0.12, scale: 0.8 });
          if ((t.x + t.y) % 3 === 0) prop(g, "bin", t.x + 1.3, t.y + 0.4, { y: 0.12, scale: 0.8 });
        } else if (t.kind === "busstop") {
          box(g, "#263e3b", t.x - 0.1, 1.9, t.y + 0.25, t.x + 1.1, 2, t.y + 0.75);
          box(g, ARCH.brass, t.x - 0.1, 1.86, t.y + 0.73, t.x + 1.1, 1.91, t.y + 0.77);
          box(g, "#cfe6ef", t.x - 0.05, 0.4, t.y + 0.25, t.x + 1.05, 1.8, t.y + 0.3);
          box(g, "#2a2730", t.x - 0.1, 0.1, t.y + 0.25, t.x - 0.05, 1.9, t.y + 0.75);
          box(g, "#2a2730", t.x + 1.05, 0.1, t.y + 0.25, t.x + 1.1, 1.9, t.y + 0.75);
        } else if (t.kind === "station") {
          box(g,"#273735",t.x+0.12,-1.4,t.y+0.12,t.x+t.w-0.12,-1.2,t.y+t.h);
          for(let tread=0;tread<8;tread++) {
            const z=t.y+0.18+tread*(t.h-0.18)/8;
            const top=-1.1+tread*0.17;
            box(g,tread%2?"#c8bca5":"#d4c7af",t.x+0.35,-1.35,z,t.x+t.w-0.35,top,z+(t.h-0.18)/8);
            box(g,"#e6d9bf",t.x+0.35,top-0.035,z+(t.h-0.18)/8-0.035,t.x+t.w-0.35,top,z+(t.h-0.18)/8);
          }
          for(const side of [t.x+0.05,t.x+t.w-0.25]) box(g,"#b6a68a",side,-1.4,t.y,side+0.2,0.2,t.y+t.h);
          box(g,"#b6a68a",t.x,-1.4,t.y,t.x+t.w,0.2,t.y+0.2);
          const st = L.stations.find((x) => x.id === t.id);
          const nm = sign(st?.name ?? t.name, { bg: "#ffffff", fg: "#13203a", w: t.w + 0.4, h: 0.5, badge: true });
          nm.position.set(t.x + t.w / 2, 1.15, t.y + 0.22);
          g.add(nm);
          const hex = cyl(g, "#2b5fd9", t.x + t.w + 0.35, t.y + t.h + 0.3, 2.6, 2.66, 0.42, 6);
          hex.rotation.x = Math.PI / 2;
          cyl(g, "#2a2730", t.x + t.w + 0.35, t.y + t.h + 0.3, 0.1, 2.6, 0.05, 8);
          // Stone piers and iron railings frame the existing walk-in entrance.
          // Everything stays inside the station footprint, away from the portal.
          for (const edge of [t.x + 0.15, t.x + t.w - 0.35]) {
            box(g, "#d6c9af", edge - 0.09, 0.1, t.y + 0.3, edge + 0.29, 0.32, t.y + t.h - 0.08);
            for (let dz = 0.5; dz < t.h - 0.1; dz += 0.4) box(g, "#293d3c", edge + 0.06, 0.3, t.y + dz, edge + 0.12, 1.12, t.y + dz + 0.06);
            box(g, "#293d3c", edge + 0.03, 1.08, t.y + 0.3, edge + 0.15, 1.17, t.y + t.h - 0.08);
          }
        }
      }
    }
    const newsroom = london ? buildLondon().things.find(t => t.kind === "building" && !t.companyId && t.w >= 6 && t.height >= 3) : null;
    const broadcastCanvas = document.createElement("canvas");
    broadcastCanvas.width = 768; broadcastCanvas.height = 384;
    const broadcastTexture = new THREE.CanvasTexture(broadcastCanvas);
    broadcastTexture.colorSpace = THREE.SRGBColorSpace;
    const broadcastMaterial = new THREE.MeshBasicMaterial({ map: broadcastTexture, toneMapped: false });
    if (newsroom && newsroom.kind === "building") {
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(6, newsroom.w - 0.4), 3), broadcastMaterial);
      screen.position.set(newsroom.x + newsroom.w / 2, 3.2, newsroom.y + newsroom.h + 0.12);
      bend(broadcastMaterial); world.add(screen);
    }
    let nextBroadcast = 0;
    let nextWeather = 0;
    const precipitationGeometry = new THREE.BufferGeometry();
    const precipitationPositions = new Float32Array(180 * 3);
    precipitationGeometry.setAttribute("position", new THREE.BufferAttribute(precipitationPositions, 3));
    const precipitationMaterial = new THREE.PointsMaterial({ color: "#dce9ee", size: 0.055, transparent: true, opacity: 0.65, depthWrite: false });
    const precipitation = new THREE.Points(precipitationGeometry, precipitationMaterial);
    precipitation.frustumCulled = false; precipitation.visible = false;
    scene.add(precipitation);
    let weatherKind = "Sunny";
    const streetscape=london?addStreetscape(world,map,phase):null;
    if(streetscape) {
      bendAll(streetscape);
      streetscape.traverse(object=>{if((object as THREE.Mesh).isMesh){object.castShadow=false;object.receiveShadow=false;}});
    }
    // Shop fronts with names over the door.
    if (!highland && map.art === "london")
      for (const p of map.portals) {
        const name = p.id === "pizzazz" ? "Pizzazz Pizza" : p.id === "dealer" ? "Motor Mile Cars" : null;
        if (!name) continue;
        const sg = sign(name, { bg: p.id === "pizzazz" ? "#c8322d" : "#13203a", fg: "#ffffff", w: 3, h: 0.5 });
        sg.position.set((p.rect.x + p.rect.w / 2) / TILE, 1.9, p.rect.y / TILE - 0.02);
        world.add(sg);
      }
    // A fixed pool lights nearby lamps without adding a shader light for every
    // street in the city. The visible lamp models remain in the scenery.
    const lampLights = lamps.slice(0, budget.lights).map(() => {
      const light = new THREE.PointLight("#ffcc88", phase === "night" ? 3.5 : 1.2, 7, 1.6);
      scene.add(light);
      return light;
    });
    let nextLampUpdate = 0;

    if (map.id === "study-lobby") learningLobby(world, map);
    if (map.id === "m25") motorway(world);

    // Portal markers: soft glowing rings on the ground.
    const rings: THREE.Mesh[] = [];
    const ringMat = new THREE.MeshBasicMaterial({ color: "#f2d9a6", transparent: true, opacity: 0.55 });
    bend(ringMat);
    // Buildings get real doors that swing open as you approach; no ring needed.
    const doors = map.story ? [] : doorways(map).map(d => { const door = buildDoor(d, bendAll); world.add(door.root); return door; });
    const doorPortals = new Set(doors.map(d => d.doorway.portal.id));
    const doorLight = new THREE.PointLight("#ffcf8a", 0, 6, 1.8);
    scene.add(doorLight);
    for (const p of map.portals) {
      // Stairs, train doors and the platform edge are the visual: no ring.
      if (p.to.kind === "bus" || p.to.kind === "alight" || p.to.kind === "story-discover" || p.id === "board" || isStairway(map, p) || doorPortals.has(p.id)) continue;
      if (p.to.kind === "bike") {
        const b = lymeBike();
        b.position.set((p.rect.x + p.rect.w / 2) / TILE, 0.12, (p.rect.y + p.rect.h / 2) / TILE);
        b.rotation.y = ((p.rect.x / TILE) % 2) * 0.4 + Math.PI / 2;
        b.scale.setScalar(0.95);
        bendAll(b);
        world.add(b);
      }
      const r = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.42, 28), ringMat);
      r.rotation.x = -Math.PI / 2;
      r.position.set((p.rect.x + p.rect.w / 2) / TILE, 0.2, (p.rect.y + p.rect.h / 2) / TILE);
      r.userData.portal = p.id;
      world.add(r);
      rings.push(r);
    }

    // ── Characters ──
    let ambientBuilds: Promise<void> = Promise.resolve();
    const bodies = new Set<Body>();
    interface Body {
      root: THREE.Group;
      char: Character3D | null;
      walking: boolean;
      /** A new look on the same body: a birthday or a change of clothes. The old one stays until the new one is ready. */
      wear: (a: Avatar) => Promise<void>;
      dispose: () => void;
    }
    const makeBody = (a: Avatar, logo: string | null = null, ambient = false, figure?: Character): Body => {
      const root = new THREE.Group();
      let removed = false;
      let worn = 0;
      const b: Body = { root, char: null, walking: false, wear: async (next) => {
        const turn = ++worn; await loading.catch(() => {}); if (disposed || removed || turn !== worn) return;
        const c = await buildCharacter(next, 1.15, logo, ambient ? "felt" : "avatar"); if (disposed || removed || turn !== worn) { c.dispose(); return; }
        bendAll(c.object); c.object.position.y = 0.12; hold(b, null); const old = b.char; root.add(c.object); b.char = c; old?.object.removeFromParent(); old?.dispose(); c.play(b.walking ? "walk" : "idle");
      }, dispose: () => {
        if (removed) return;
        removed = true;
        bodies.delete(b);
        root.removeFromParent();
        if (b.char) { b.char.dispose(); b.char = null; }
        shadow.geometry.dispose(); shadow.material.dispose(); root.clear();
      } };
      const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.32, 20), new THREE.MeshBasicMaterial({ color: "#2a1c42", transparent: true, opacity: 0.2, depthWrite: false }));
      bend(shadow.material);
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = 0.14;
      root.add(shadow);
      bodies.add(b);
      const loadBody = async () => {
        if (disposed || removed) return;
        // Story characters wear period costume on the same rig.
        const c = figure ? await buildFigure(figure.costume, figure.height ?? 1.15) : await buildCharacter(a, 1.15, logo, ambient ? "felt" : "avatar");
        if (disposed || removed) { c.dispose(); return; }
        bendAll(c.object);
        c.object.position.y = 0.12;
        root.add(c.object);
        b.char = c;
        c.play(b.walking ? "walk" : "idle");
      };
      // Player/remote models load immediately. Decorative residents build one
      // at a time between input/paint opportunities instead of freezing one frame.
      let loading: Promise<void> = Promise.resolve();
      if (ambient) ambientBuilds = ambientBuilds.then(() => new Promise<void>(resolve => setTimeout(resolve, 8))).then(loadBody).catch(() => {});
      else loading = loadBody().catch(() => { /* Keep the shadow if an asset fails. */ });
      return b;
    };
    // Whatever somebody is holding, in their right hand. Food goes down a bite at a time.
    const inHand = new WeakMap<Body, { kind: string; o: THREE.Object3D }>();
    const hold = (b: Body, kind: string | null, left = 1) => { let h = inHand.get(b); if (h && h.kind !== kind) { h.o.traverse((m) => { const q = m as THREE.Mesh; if (q.isMesh) { q.geometry.dispose(); (q.material as THREE.Material).dispose(); } }); h.o.removeFromParent(); inHand.delete(b); h = undefined; } if (!kind || !b.char) return; if (!h) { const hand = b.char.object.getObjectByName("right_hand"); if (!hand) return; const o = handProp(kind); o.position.set(0, -0.05, -0.06); o.rotation.y = Math.PI; bendAll(o); hand.add(o); h = { kind, o }; inHand.set(b, h); } h.o.scale.setScalar(Math.max(0.001, left)); };
    const bites = (from: number, until: number, now: number) => { const k = (now - from) / Math.max(1, until - from); return k > 0.94 ? 0 : 1 - Math.floor(k * 4) * 0.17; };
    // Getting into a car: round to the driver's side, door open, in, door shut.
    const BOARD = 0.95, boarding = { at: -1, side: null as THREE.Group | null }, smoke = exhaust(scene);
    const setWalking = (b: Body, on: boolean) => {
      if (b.walking === on) return;
      b.walking = on;
      b.char?.play(on ? "walk" : "idle");
    };
    // Passengers already on the train you see pull in, sitting behind the glass.
    const trainRiders: Body[] = [];
    const stationTrain = world.userData.stationTrain as THREE.Group | undefined;
    if (stationTrain) {
      const seats = stationTrain.userData.seats as { x: number; z: number; facing: number }[];
      seats.filter((_, i) => (i * 5 + 2) % 7 < 3).slice(0, Math.max(6, Math.min(14, budget.residents))).forEach((seat, i) => {
        const b = makeBody(npcLook(i + 90), null, true);
        b.root.position.set(seat.x, 0.32, seat.z);
        b.root.rotation.y = seat.facing;
        b.root.scale.setScalar(0.8);
        stationTrain.add(b.root);
        trainRiders.push(b);
      });
    }
    // Aboard a Grace Line train: a real carriage, passengers, and the line going by outside.
    let carriage: Carriage | null = null;
    const seated: Body[] = [];
    const standers: Body[] = [];
    PASSENGERS.length = 0;
    if (map.kind === "train") {
      carriage = buildCarriage(world, {
        box, cyl, sign, scene, hemi, sun,
        getRide: () => RIDE.current,
        person: (i) => { const b = makeBody(npcLook(30 + Math.floor(i) % 50), null, true); return { root: b.root, dispose: b.dispose }; },
      });
      const seatBudget = Math.max(8, Math.min(24, budget.residents));
      carriage.seats.filter((_, i) => ((i * 7 + 3) % 5) < 2).slice(0, seatBudget).forEach((seat, i) => {
        const b = makeBody(npcLook(i + 5), null, true);
        b.root.position.set(seat.x, 0.16, seat.z + (seat.facing === 0 ? 0.08 : -0.08));
        b.root.rotation.y = seat.facing;
        scene.add(b.root);
        seated.push(b);
        PASSENGERS.push({ x: seat.x * TILE, y: (seat.z + (seat.facing === 0 ? 0.6 : -0.6)) * TILE });
      });
      carriage.standing.slice(0, 4).forEach((spot, i) => {
        const b = makeBody(npcLook(i + 61), null, true);
        b.root.position.set(spot.x, 0, spot.z);
        b.root.rotation.order = "ZYX";
        b.root.rotation.y = spot.facing;
        scene.add(b.root);
        standers.push(b);
        PASSENGERS.push({ x: spot.x * TILE, y: spot.z * TILE });
      });
    }

    // Kharis Church: a packed congregation, a preacher at the lectern and the giant scripture screen.
    const congregation: Body[] = [];
    let churchScreen: { tex: THREE.CanvasTexture; ctx: CanvasRenderingContext2D; version: number } | null = null;
    let preacher: Body | null = null;
    if (isChurchMap(map.id)) {
      const seats = churchSeats();
      const limit = map.id.startsWith("branch-") ? Math.min(seats.length, 40) : map.id === "branch" ? Math.min(seats.length, LIFE_WORLD.branch?.members ?? 12) : Math.min(seats.length, Math.max(70, budget.residents * 5)); // packed, front to back
      seats.filter((_, i) => !isOpenSeat(i)).slice(0, limit).forEach((seat, i) => {
        const b = makeBody(npcLook(i + 140), null, true);
        b.root.position.set(seat.x, 0.18, seat.z);
        b.root.rotation.y = Math.PI; // facing the stage (0 faces the camera, +Z)
        scene.add(b.root);
        congregation.push(b);
      });
      preacher = makeBody(npcLook(3), null, true);
      preacher.root.position.set(13, 0.62, 3.1);
      preacher.root.rotation.y = 0; // facing the congregation
      scene.add(preacher.root);
      const canvas = document.createElement("canvas");
      canvas.width = 1280; canvas.height = 720;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        const frame = new THREE.Mesh(new THREE.BoxGeometry(10.4, 6.1, 0.25), new THREE.MeshStandardMaterial({ color: "#14101e", roughness: 0.6 }));
        frame.position.set(13, 5.6, 0.75);
        const screen = new THREE.Mesh(new THREE.PlaneGeometry(10, 5.625), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
        screen.position.set(13, 5.6, 0.89);
        world.add(frame, screen);
        churchScreen = { tex, ctx, version: -1 };
      }
    }
    // Kairos International: the Blender terminal and a Kairos Air jet that taxis out and takes off.
    let airliner: THREE.Object3D | null = null;
    const airlinerHome = new THREE.Vector3(AIRPORT.plane.x, 0, AIRPORT.plane.z);
    if (map.id === "airport") {
      jobs.push(loader.loadAsync("/world3d/airport-terminal.glb?v=1").then(gltf => {
        if (disposed) return;
        const t = gltf.scene; t.position.set(AIRPORT.centre.x, 0, AIRPORT.centre.z);
        bendAll(t); world.add(t);
      }));
      // The front of the terminal: doors, banners between the ribs, planters, benches and trolleys.
      const f = new THREE.Group(), cx = AIRPORT.centre.x, fz = AIRPORT.centre.z + 5.95, put = (c: string, x: number, y: number, z: number, w: number, h: number, d: number) => { const m = new THREE.Mesh(carved(w, h, d), mat(c)); m.position.set(cx + x, y, z); m.castShadow = m.receiveShadow = true; f.add(m); };
      for (const [x, c] of [[-10.6, "#6b3fa0"], [-6.4, "#e0ab3c"], [6.4, "#2ea289"], [10.6, "#c0563b"]] as const) { put(c, x, 2.7, fz, 1.7, 3.1, 0.12); put("#fff3de", x, 3.55, fz + 0.07, 1.1, 0.14, 0.04); put("#fff3de", x, 3.25, fz + 0.07, 0.8, 0.1, 0.04); const p = new THREE.Mesh(new THREE.ConeGeometry(0.34, 1.1, 3), mat("#fff3de")); p.position.set(cx + x, 2.3, fz + 0.1); p.rotation.set(0, 0, -0.75); p.scale.z = 0.12; f.add(p); }
      for (const x of [-2.2, 0, 2.2]) { put("#fff3de", x, 1.3, fz, 1.9, 2.6, 0.16); for (const s of [-1, 1]) { put("#3f78b5", x + s * 0.42, 1.2, fz + 0.06, 0.76, 2.3, 0.1); put("#a9dcef", x + s * 0.42, 1.4, fz + 0.12, 0.54, 1.5, 0.04); } put("#ffd45c", x, 2.82, fz + 0.05, 1.7, 0.34, 0.14); }
      world.add(f); bendAll(f);
      for (const x of [-8.5, -4.4, 4.4, 8.5]) prop(world, "planter", cx + x, fz + 0.8); for (const x of [-10.6, 10.6]) prop(world, "bench", cx + x, fz + 1);
      jobs.push(loader.loadAsync("/world3d/airliner.glb?v=1").then(gltf => {
        if (disposed) return;
        airliner = gltf.scene; airliner.rotation.y = -Math.PI / 2; airliner.position.copy(airlinerHome);
        airliner.traverse(n => { const m = n as THREE.Mesh; if (m.isMesh) m.castShadow = true; });
        bendAll(airliner); world.add(airliner);
      }));
    }
    // Aboard: passengers fill the seats and clouds stream past below the open cabin.
    const flyers: Body[] = [];
    const clouds = new THREE.Group();
    if (map.id === "flight") {
      scene.background = new THREE.Color("#8fc7ef");
      const seats: { x: number; z: number }[] = [];
      for (let row = 0; row < 14; row++) for (const xb of [-1.75, -1.2, -0.65, 0.65, 1.2, 1.75]) seats.push({ x: map.cols / 2 - (-8.6 + row * 1.15), z: 3.5 - xb });
      seats.filter((_, i) => (i * 5) % 7 < 5).slice(0, Math.max(24, budget.residents * 2)).forEach((seat, i) => {
        const b = makeBody(npcLook(i + 210), null, true);
        b.root.position.set(seat.x + 0.1, 0.18, seat.z); b.root.rotation.y = -Math.PI / 2; b.root.scale.setScalar(0.85); // facing the nose
        scene.add(b.root); flyers.push(b);
      });
      const puff = new THREE.MeshStandardMaterial({ color: "#ffffff", flatShading: true, roughness: 1 });
      for (let i = 0; i < 26; i++) {
        const c = new THREE.Mesh(new THREE.IcosahedronGeometry(1.4 + (i % 4) * 0.6, 0), puff);
        c.position.set((i * 7.3) % 60 - 18, -6 - (i % 3) * 2, (i * 11.7) % 30 - 12); c.scale.y = 0.55;
        clouds.add(c);
      }
      scene.add(clouds);
    }
    if (map.id === "greater-london") {
      // Blender set pieces for Greater London: Kairos Coach Station and a terrace row.
      const piece = (url: string, x: number, z: number, rot = 0) => jobs.push(loader.loadAsync(url).then((gltf) => {
        if (disposed) return;
        const o = gltf.scene; o.position.set(x, 0, z); o.rotation.y = rot;
        o.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
        bendAll(o); world.add(o);
      }));
      piece("/world3d/gl-coach-station.glb?v=1", 121, 38.2);
      piece("/world3d/gl-terrace-row.glb?v=1", 151, 10.5);
    }
    // The Kairos Clipper: riding the Thames to Fellowship Quay.
    let ferryBoat: THREE.Object3D | null = null;
    if (map.id === "ferry") {
      jobs.push(loader.loadAsync("/world3d/ferry.glb?v=1").then(gltf => {
        if (disposed) return;
        ferryBoat = gltf.scene; ferryBoat.rotation.y = -Math.PI / 2; ferryBoat.position.set(15, -1.0, 7.5);
        bendAll(ferryBoat); world.add(ferryBoat);
      }));
    }
    // Kairos Life: your family, at home and outside your house on London Square.
    type FamilyBody = { m: typeof LIFE_WORLD.family[number]; b: Body; label: HTMLElement; bubble: HTMLElement; x: number; z: number; phase: number; sayUntil: number; nextSay: number; walkTo: { x: number; z: number } | null };
    const family: FamilyBody[] = [];
    // At home, and in London around wherever you arrive, so you actually meet them.
    // Family come out with you: at home, in London, Kharis Forest, Greater London and the UK branch towns.
    const familyOut = map.id === "city" || map.id === "woodland" || map.id === "greater-london" || map.id.startsWith("uk-");
    const arrive = { x: (PLAYER.x || map.spawn.x) / TILE, z: (PLAYER.y || map.spawn.y) / TILE };
    const familyHome = map.kind === "home" ? { x: map.spawn.x / TILE, z: map.spawn.y / TILE - 2 } : familyOut ? { x: arrive.x + 2.2, z: arrive.z + 1.2 } : null;
    let familyKey = "";
    let nextFamilyApproach = performance.now() + 25000 + Math.random() * 20000;
    const FAMILY_CHAT: Record<string, string[]> = {
      mother: ["Dinner in ten!", "Did you pray today?", "Take a coat, it's cold."], father: ["Turn that music down!", "Who left the lights on?", "Proud of you."],
      sibling: ["That's MY hoodie.", "Race you!", "Mum, they started it!"], child: ["Watch this!", "Can I have a snack?", "Look what I drew!"],
      spouse: ["Love you.", "Shall we pray tonight?", "Long day?"], partner: ["Miss you already.", "Movie later?"], grandparent: ["In my day…", "God is faithful.", "Come, sit."],
    };
    const syncFamily = () => {
      const key = familyHome ? LIFE_WORLD.family.map((m) => `${m.name}:${m.age}`).join("|") : "";
      if (key === familyKey) return;
      familyKey = key;
      for (const f of family.splice(0)) { f.b.dispose(); f.label.remove(); f.bubble.remove(); }
      if (!familyHome) return;
      LIFE_WORLD.family.slice(0, 8).forEach((m, i) => {
        const look = { ...npcLook(familySeed(m.name)), lifeAge: m.age } as Avatar;
        const b = makeBody(look, null, false);
        const a = (i / Math.max(1, LIFE_WORLD.family.length)) * Math.PI * 2;
        const x = familyHome.x + Math.cos(a) * 1.6, z = familyHome.z + Math.sin(a) * 1.2;
        b.root.position.set(x, 0, z);
        world.add(b.root);
        const label = makeNameplate(`${m.name.split(" ")[0]} · ${m.relation}`, null);
        el.appendChild(label);
        const bubble = document.createElement("div");
        bubble.className = "kw-family-say"; bubble.style.visibility = "hidden";
        el.appendChild(bubble);
        family.push({ m, b, label, bubble, x, z, phase: i * 1.7, sayUntil: 0, nextSay: performance.now() + 4000 + i * 3500, walkTo: null });
      });
    };
    syncFamily();
    const drawChurchScreen = () => {
      if (!churchScreen) return;
      const { ctx, tex } = churchScreen, W = 1280, H = 720;
      churchScreen.version = CHURCH_SCREEN.version;
      ctx.fillStyle = "#0c0918"; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#1d1533"; ctx.fillRect(0, H - 70, W, 70);
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      if (CHURCH_SCREEN.active && CHURCH_SCREEN.reference) {
        ctx.fillStyle = "#f5b83d"; ctx.font = "800 52px system-ui, sans-serif";
        ctx.fillText(CHURCH_SCREEN.reference, W / 2, 90);
        ctx.fillStyle = "#ffffff"; ctx.font = "600 46px Georgia, serif";
        const body = CHURCH_SCREEN.lines.length ? CHURCH_SCREEN.lines.join(" ") : "Turn with me in your Bibles…";
        const lines = wrapLines(body, W - 160, (t) => ctx.measureText(t).width).slice(0, 8);
        lines.forEach((l, i) => ctx.fillText(l, W / 2, 190 + i * 62));
        ctx.fillStyle = "#c7b8ea"; ctx.font = "700 28px system-ui, sans-serif";
        ctx.fillText(`${CHURCH_SCREEN.title} · KJV`, W / 2, H - 35);
      } else {
        ctx.fillStyle = "#f5b83d"; ctx.font = "900 92px system-ui, sans-serif";
        ctx.fillText(map.id.startsWith("branch-") ? map.name.toUpperCase() : map.id === "branch" ? `KHARIS ${(LIFE_WORLD.branch?.name ?? "").toUpperCase()}` : "KHARIS CHURCH", W / 2, H / 2 - 70);
        ctx.fillStyle = "#ffffff"; ctx.font = "600 44px system-ui, sans-serif";
        ctx.fillText("Sunday Service · 2:00pm", W / 2, H / 2 + 6);
        ctx.fillStyle = "#ffe08a"; ctx.font = "700 36px system-ui, sans-serif";
        ctx.fillText(`Latest message: ${newestMessage().title} · ${newestMessage().ref}`, W / 2, H / 2 + 66, W - 80);
        ctx.fillStyle = "#c7b8ea"; ctx.font = "600 32px system-ui, sans-serif";
        ctx.fillText("Establishing believers · Strengthening churches", W / 2, H / 2 + 128);
      }
      tex.needsUpdate = true;
    };

    let disposed = false;
    const mountainMaterials: THREE.Material[] = [];
    if (!indoors && !map.story && !map.land) jobs.push(loader.loadAsync("/world3d/mountain-surround.glb?v=lowpoly-tunnels-1").then(asset => {
      if (disposed) {
        asset.scene.traverse(node => {
          if (!(node instanceof THREE.Mesh)) return;
          node.geometry.dispose();
          (Array.isArray(node.material) ? node.material : [node.material]).forEach(material => material.dispose());
        });
        return;
      }
      const mountains = asset.scene;
      mountains.scale.set(map.cols / 52, 1, map.rows / 46);
      // Tunnel portals only where a road runs off the edge of the map, never at random.
      const ends = roadEnds(map);
      for (const portal of mountains.children.filter(n => n.name.startsWith("Tunnel portal"))) {
        const p = portal.position, side = p.x < 0 ? "w" : p.x > 52 ? "e" : p.z < 0 ? "n" : "s";
        const here = ends.filter(e => e.side === side);
        portal.visible = here.length > 0;
        here.forEach((e, i) => {
          const node = i === 0 ? portal : portal.clone(true);
          if (side === "w" || side === "e") node.position.z = e.at * 46 / map.rows; else node.position.x = e.at * 52 / map.cols;
          if (i > 0) mountains.add(node);
        });
      }
      mountains.traverse(node => {
        if (!(node instanceof THREE.Mesh)) return;
        node.castShadow = false;
        node.receiveShadow = false;
        const original = node.material as THREE.MeshStandardMaterial;
        const material = original.clone();
        original.dispose();
        material.fog = false;
        material.side = THREE.DoubleSide;
        // The mountains curve away with the rest of the world. Without this the
        // map edges (platforms, roads, cars) dip under the flat backdrop and
        // the ranges look like they're rolling in over the game.
        // The ground skirt fills everything beyond the map, so it is never cut away.
        if (node.name.startsWith("Ground skirt")) { node.receiveShadow = true; node.material = material; bend(material); mountainMaterials.push(material); return; }
        // Keep the near, camera-facing ridge from concealing the character.
        // Far and side ranges remain continuous beyond the playable boundary.
        material.userData.bent = true;
        material.onBeforeCompile = shader => {
          shader.uniforms.uMountainFocus = FOCUS;
          shader.uniforms.uFocus = FOCUS;
          shader.uniforms.uBend = BEND;
          shader.vertexShader = "varying vec3 vMountainWorld;\n" + curvedVertexShader(shader.vertexShader).replace("#include <begin_vertex>", "#include <begin_vertex>\nvMountainWorld = (modelMatrix * vec4(position, 1.0)).xyz;");
          shader.fragmentShader = "uniform vec3 uMountainFocus;\nvarying vec3 vMountainWorld;\n" + shader.fragmentShader.replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\nif (vMountainWorld.z > uMountainFocus.z + 5.0) discard;");
        };
        node.material = material;
        mountainMaterials.push(material);
      });
      scene.add(mountains);
    }));
    // In a Bible story you play its hero, dressed for the time and place.
    const hero = map.story ? CHARACTERS[HEROES[map.story.id]?.[map.story.chapter] ?? ""] : undefined;
    const me = makeBody(JSON.parse(wornKey.current) as Avatar, badge, false, hero);
    if (!hero) dressRef.current = (key) => { const next = JSON.parse(key) as Avatar & { graceAppearance?: { skin?: string }; top?: string }; void me.wear(next).catch(() => { /* Keep the old look. */ }); for (const h of hands) { const g = sculptHand(next.graceAppearance?.skin ?? "#8a5a3c", next.graceAppearance ? (next.graceAppearance as { top?: string }).top ?? "#6b3fa0" : "#6b3fa0", h.userData.side as 1 | -1); h.geometry.dispose(); h.geometry = g; } };
    // Keep your character recognisable in crowds and behind tall buildings.
    const playerRing = new THREE.Mesh(new THREE.RingGeometry(0.38, 0.47, 32), new THREE.MeshBasicMaterial({ color: "#62e5ff", transparent: true, opacity: 0.85, depthTest: false, depthWrite: false }));
    playerRing.rotation.x = -Math.PI / 2;
    playerRing.renderOrder = 1000;
    const playerLabel = makeNameplate(username, map.story ? null : affiliation, true);
    el.appendChild(playerLabel);
    scene.add(playerRing);
    scene.add(me.root);
    let storyScene: StoryScene | null = null;
    if (map.story) {
      const campaign = BIBLE_STORIES.find(item => item.id === map.story!.id);
      const chapter = campaign?.chapters[map.story.chapter];
      if (campaign && chapter) storyScene = buildStoryScene(world, chapter, {
        box, cyl, colour: campaign.colour,
        person: (id, x, z, facing) => {
          const b = makeBody(look({}), null, false, CHARACTERS[id]);
          b.root.position.set(x, 0, z);
          b.root.rotation.y = facing;
          scene.add(b.root);
          return { root: b.root, play: (mode: string) => b.char?.play(mode) };
        },
      });
      if (storyScene) bendAll(storyScene.object);
    }
    // People who work here: the judge in court, guards in prison, a doctor at the hospital.
    const staff: [Avatar, number, number, number][] =
      map.kind === "court"
        ? [[look({ top: "top-suit", topColor: "topcol-black", hair: "hair-short", hairColor: "haircol-silver", skin: "skin-3" }), 11, 1.9, 0]]
        : map.kind === "prison"
          ? [
              [look({ top: "top-suit", topColor: "topcol-navy", bottom: "bottom-smart", bottomColor: "botcol-navy", hat: "hat-cap", hair: "hair-buzz", skin: "skin-6" }), 8, 9.4, 0.3],
              [look({ top: "top-suit", topColor: "topcol-navy", bottom: "bottom-smart", bottomColor: "botcol-navy", hat: "hat-cap", hair: "hair-bob", skin: "skin-2" }), 16, 9.4, -0.3],
            ]
          : map.kind === "hospital"
            ? [[look({ top: "top-labcoat", hair: "hair-ponytail", skin: "skin-5" }), 13, 10.6, 0]]
            : [];
    for (const [a, x, z, ry] of staff) {
      const b = makeBody(a);
      b.root.position.set(x, 0, z);
      b.root.rotation.y = ry;
      scene.add(b.root);
    }
    // Your car (when driving): a Kenney model swapped in for your character.
    const carHolder = new THREE.Group();
    scene.add(carHolder);
    let carLoaded: string | null = null;
    let rideBike: THREE.Group | null = null;

    const others = new Map<string, Body & { x: number; z: number; lookKey: string; label: HTMLDivElement }>();
    const homeScreens: THREE.Mesh[] = [];
    world.traverse(object => { if (object.userData.homeScreen) homeScreens.push(object as THREE.Mesh); });
    const homeProps = new THREE.Group();
    scene.add(homeProps);
    const held = box(homeProps, "#e2c598", -0.12, 0.75, 0.3, 0.12, 0.86, 0.54);
    const droplets = Array.from({ length: 12 }, () => {
      const drop = new THREE.Mesh(new THREE.SphereGeometry(0.035, 5, 4), mat("#93d1e0"));
      homeProps.add(drop); return drop;
    });
    homeProps.visible = false;
    const otherCars = new Map<string, { model: string; root: THREE.Group }>();

    // Traffic: buses and Kenney cars driving the road loops on the left.
    // Motorway lanes loop out of sight beyond each end: east on the top carriageway, back west below.
    const motorwayRoutes = map.id === "m25" ? M25.east.map((ey, i) => [[-8, ey], [M25.cols + 8, ey], [M25.cols + 8, M25.west[2 - i]], [-8, M25.west[2 - i]], [-8, ey]] as [number, number][]) : null;
    const L = london ? buildLondon() : map.island && map.id === "city" ? { routes: Array.from({length:3}, () => [[8,13],[44,13],[44,29],[8,29],[8,13]] as [number,number][]) } : motorwayRoutes ? { routes: motorwayRoutes } : null;
    const traffic: { obj: THREE.Group; route: number; at: number; distance: number; speed: number; velocity?: number; commuter?: { body: Body; offset: number } }[] = [];
    if (L) {
      const kinds = map.id === "m25"
        ? ["sedan", "van", "coupe", "suv-blue", "delivery", "estate", "muscle", "suv-red", "taxi", "coupe-yellow", "suv", "hatchback-sports", "suv-yellow", "sedan", "delivery", "estate", "coupe", "van"]
        : ["bus", "taxi", "sedan", "bus", "police", "van", "delivery", "coupe", "suv-blue", "muscle", "police", "suv-red", "estate", "coupe-yellow"];
      // Riders sit inside every car and on both decks of each bus, visible through the glass.
      const seatRiders = (g: THREE.Group, bus: boolean, seed: number) => {
        if (disposed) return;
        const saved = { p: g.position.clone(), r: g.rotation.clone() };
        g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(g), size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3());
        g.position.copy(saved.p); g.rotation.copy(saved.r);
        const seats: [number, number, number][] = bus
          ? [[-0.28, 0.12, 0.2], [0.02, 0.12, -0.2], [0.24, 0.12, 0.2], [-0.3, 0.55, -0.2], [-0.05, 0.55, 0.2], [0.2, 0.55, -0.2]]
          : seed % 3 === 0 ? [[0.02, 0.2, 0.2], [0.02, 0.2, -0.2]] : [[0.02, 0.2, 0.2]];
        seats.forEach(([fx, fy, fz], k) => {
          const rider = makeBody(npcLook(500 + seed * 7 + k), null, true);
          rider.root.children[0].visible = false; // no ground shadow inside a vehicle
          rider.root.position.set(mid.x + fx * size.x, box.min.y + fy * size.y, mid.z + fz * size.z);
          rider.root.rotation.y = Math.PI / 2; // face the direction of travel (+x)
          rider.root.scale.setScalar(bus ? 0.82 : 0.7);
          rider.root.userData.seated = true;
          g.add(rider.root);
        });
      };
      kinds.forEach((k, i) => {
        const route = i % 3;
        const g = new THREE.Group();
        if (k === "bus") {
          jobs.push(busModel(BUS_ROUTE_CODES[route]).then(b => { if (!disposed) { g.add(b); seatRiders(g, true, i); } }));
          g.userData.label = BUS_ROUTE_CODES[route];
        } else void placeCar(g, k).then((fitted) => {
          if (k === "police") { const b = new THREE.Box3().setFromObject(fitted); lightBar(g, b.max.y + 0.05); g.userData.police = true; }
          seatRiders(g, false, i);
        });
        scene.add(g);
        // Motorway traffic is fast: inside lane steady, outside lane quickest.
        traffic.push({ obj: g, route, at: (i * 0.173) % 1, distance: 0, speed: map.id === "m25" ? [7, 8.5, 10][route] : [2.6, 2.8, 2.5][route] });
      });
      for (const coach of COACHES.slice(0, map.island ? 0 : 1)) {
        const obj=coachModel(coach.id);inkOutline(obj);bendAll(obj);scene.add(obj);
        traffic.push({obj,route:coach.route,at:coach.at,distance:0,speed:2.4});
      }
    }
    const paths = L ? L.routes.map(route => { const first = route[0], last = route[route.length - 1]; return first[0] === last[0] && first[1] === last[1] ? route : [...route, first]; }) : [];
    const lengths = paths.map((pts) => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0));
    const pointAt = (pi: number, dist: number) => {
      const pts = paths[pi];
      let t = ((dist % lengths[pi]) + lengths[pi]) % lengths[pi];
      for (let i = 1; i < pts.length; i++) {
        const seg = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        if (t <= seg) {
          const k = seg ? t / seg : 0;
          return { x: pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, z: pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k, dx: pts[i][0] - pts[i - 1][0], dz: pts[i][1] - pts[i - 1][1] };
        }
        t -= seg;
      }
      return { x: pts[0][0], z: pts[0][1], dx: 1, dz: 0 };
    };

    // A crash: the wreck stays where it stopped, with smoke, until an ambulance arrives.
    let crashScene: { at: number; group: THREE.Group; ambulance: THREE.Group; smoke: THREE.Mesh[]; lights: THREE.Mesh[]; beacon: THREE.PointLight; from: THREE.Vector3; to: THREE.Vector3 } | null = null;
    const updateCrash = (now: number) => {
      const c = CRASH.current;
      if (!c || c.map !== map.id) {
        if (crashScene) { crashScene.group.removeFromParent(); crashScene = null; }
        return;
      }
      if (!crashScene || crashScene.at !== c.at) {
        if (crashScene) crashScene.group.removeFromParent();
        const group = new THREE.Group();
        scene.add(group);
        const wreck = new THREE.Group();
        wreck.position.set(c.x, 0, c.y);
        wreck.rotation.set(0, 0.5, c.vehicle === "bike" ? Math.PI / 2.4 : 0.06);
        if (c.vehicle === "bike") { const b = lymeBike(); b.position.y = 0.3; wreck.add(b); } else void placeCar(wreck, c.car && LOWPOLY_CARS[c.car] ? c.car : "sedan");
        group.add(wreck);
        const smoke = Array.from({ length: 6 }, (_, i) => {
          const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22 + i * 0.03, 0), new THREE.MeshStandardMaterial({ color: "#8d8a94", transparent: true, opacity: 0.6, flatShading: true }));
          puff.position.set(c.x, 0.8, c.y);
          group.add(puff);
          return puff;
        });
        // The ambulance comes along the road from behind you and stops just short.
        const ambulance = new THREE.Group();
        void placeCar(ambulance, "ambulance");
        const lights = ["#ff2d3c", "#2d6bff"].map((colour, i) => {
          const l = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.22), new THREE.MeshBasicMaterial({ color: colour, toneMapped: false }));
          l.position.set(0, 1.0, i ? -0.2 : 0.2);
          ambulance.add(l);
          return l;
        });
        const beacon = new THREE.PointLight("#2d6bff", 0, 9, 1.4);
        beacon.position.set(0, 1.4, 0);
        ambulance.add(beacon);
        group.add(ambulance);
        bendAll(group);
        const from = new THREE.Vector3(c.x - 22, 0, c.y + 1.1);
        const to = new THREE.Vector3(c.x - 3, 0, c.y + 1.1);
        crashScene = { at: c.at, group, ambulance, smoke, lights, beacon, from, to };
      }
      const t = (now - c.at) / 1000;
      const k = Math.min(1, t / AMBULANCE_ARRIVES);
      const ease = 1 - Math.pow(1 - k, 2);
      crashScene.ambulance.position.lerpVectors(crashScene.from, crashScene.to, ease);
      const flash = Math.floor(now / 160) % 2;
      crashScene.lights[0].visible = flash === 0;
      crashScene.lights[1].visible = flash === 1;
      crashScene.beacon.color.set(flash ? "#2d6bff" : "#ff2d3c");
      crashScene.beacon.intensity = 6;
      crashScene.smoke.forEach((puff, i) => {
        const life = ((t * 0.6 + i / 6) % 1);
        puff.position.y = 0.7 + life * 2.2;
        puff.position.x = c.x + Math.sin(i * 2 + t) * 0.3 * life;
        (puff.material as THREE.MeshStandardMaterial).opacity = 0.65 * (1 - life);
        puff.scale.setScalar(0.6 + life * 1.6);
      });
    };

    // Deliveries: a Kairos Express van drives to your house, the driver carries
    // the parcel up the garden path, leaves it at the door and drives off.
    const HOUSE_DOOR = { x: 35, z: 39.4 }, VAN_STOP = { x: 35, z: 31.3 };
    // The driver walks round the side of the house to the front garden.
    const ROUTE = [{ x: 35.9, z: 32.2 }, { x: 30.5, z: 32.6 }, { x: 30.5, z: 40.4 }, { x: 34.4, z: 39.8 }];
    const along = (k: number) => {
      const segs = ROUTE.slice(1).map((p, i) => Math.hypot(p.x - ROUTE[i].x, p.z - ROUTE[i].z));
      let t = Math.max(0, Math.min(1, k)) * segs.reduce((a, b) => a + b, 0);
      for (let i = 0; i < segs.length; i++) { if (t <= segs[i]) { const f = segs[i] ? t / segs[i] : 0; return { x: ROUTE[i].x + (ROUTE[i + 1].x - ROUTE[i].x) * f, z: ROUTE[i].z + (ROUTE[i + 1].z - ROUTE[i].z) * f }; } t -= segs[i]; }
      return ROUTE[ROUTE.length - 1];
    };
    let delivery: { id: string; group: THREE.Group; van: THREE.Group; driver: Body; carried: THREE.Mesh; parcel: THREE.Mesh } | null = null;
    const updateDelivery = (now: number) => {
      const run = DELIVERY_RUN.current;
      if (!map.island || map.id !== "city" || !run || run.status === "packing") {
        if (delivery) { delivery.group.removeFromParent(); delivery.driver.dispose(); delivery = null; }
        return;
      }
      if (!delivery || delivery.id !== run.id) {
        if (delivery) { delivery.group.removeFromParent(); delivery.driver.dispose(); }
        const group = new THREE.Group();
        scene.add(group);
        const van = new THREE.Group();
        void placeCar(van, "delivery");
        const stripe = sign(run.express ? "KAIROS EXPRESS" : "KAIROS DELIVERY", { bg: run.express ? "#e8506a" : "#2b5fd9", fg: "#ffffff", w: 1.6, h: 0.28, font: "bold 40px sans-serif" });
        stripe.position.set(0, 0.75, 0.47);
        van.add(stripe);
        group.add(van);
        const driver = makeBody(look({ top: "top-polo", topColor: run.express ? "topcol-red" : "topcol-blue", hat: "hat-cap", hair: "hair-short", skin: "skin-5" }));
        group.add(driver.root);
        const carried = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.32, 0.36), new THREE.MeshStandardMaterial({ color: "#c49a6c", flatShading: true }));
        carried.position.set(0, 0.85, 0.3);
        driver.root.add(carried);
        const parcel = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.38, 0.42), new THREE.MeshStandardMaterial({ color: "#c49a6c", flatShading: true }));
        parcel.position.set(HOUSE_DOOR.x + 0.6, 0.31, HOUSE_DOOR.z);
        const tape = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.06, 0.1), new THREE.MeshBasicMaterial({ color: "#2b5fd9" }));
        tape.position.y = 0.19;
        parcel.add(tape);
        group.add(parcel);
        bendAll(group);
        delivery = { id: run.id, group, van, driver, carried, parcel };
      }
      const d = delivery;
      const total = run.eta - run.placed, left = run.eta - now;
      const arriveWindow = Math.min(45_000, total * 0.5);
      const ease = (k: number) => k * k * (3 - 2 * k);
      let vanX = VAN_STOP.x, driverAt: { x: number; z: number } | null = null, carrying = false;
      if (run.status === "on-the-way") {
        const k = Math.max(0, Math.min(1, (total * 0.8 - left) / Math.max(1, total * 0.8 - arriveWindow)));
        vanX = 6 + (VAN_STOP.x - 6) * ease(k);
      } else if (run.status === "arriving") {
        const k = 1 - left / arriveWindow;
        const walk = Math.max(0, Math.min(1, (k - 0.15) / 0.8));
        driverAt = along(walk);
        carrying = true;
      } else {
        const after = (now - run.eta) / 1000;
        if (after < 8) driverAt = along(1 - after / 8);
        vanX = after < 8 ? VAN_STOP.x : VAN_STOP.x + (after - 8) * 5;
      }
      d.van.visible = vanX < 52;
      d.van.position.set(vanX, 0, VAN_STOP.z);
      d.driver.root.visible = Boolean(driverAt);
      if (driverAt) {
        const prev = d.driver.root.position.clone();
        d.driver.root.position.set(driverAt.x, 0, driverAt.z);
        const moving = prev.distanceToSquared(d.driver.root.position) > 1e-6;
        setWalking(d.driver, moving);
        if (moving) d.driver.root.rotation.y = Math.atan2(d.driver.root.position.x - prev.x, d.driver.root.position.z - prev.z);
      }
      d.carried.visible = carrying;
      d.parcel.visible = run.status === "delivered";
    };

    // Local ambient residents are fictional, scripted characters, separate from connected players.
    // Populate London and the Kharis woodland generously while keeping indoor rooms calmer.
    const residentLimit = map.grand ? Math.round(budget.residents * 1.4) + 4 : map.kind === "home" || map.kind === "prison" || map.id === "training" || map.story || isChurchMap(map.id) && map.id !== "church" || map.id === "flight" ? 0 : Math.min(budget.residents, london || map.id === "woodland" ? budget.residents : highland || map.kind === "station" || map.kind === "campus" ? Math.max(12, budget.residents - 4) : Math.max(8, Math.floor(budget.residents / 2)));
    const riderAt = new THREE.Vector3();
    // In the Grand Lobby everybody has a mind of their own instead of a fixed walk.
    const crowd = map.grand ? createCrowd(lobbyPlan(map, residentLimit, 1 + Math.floor(Math.random() * 1e6))) : null, crowdPose: string[] = [], crowdSays = [0, 1, 2].map(() => ({ id: -1, el: null as HTMLElement | null }));
    const npcs = (crowd ? crowd.people.map(() => ({ x0: 0, z0: 0, x1: 0, z1: 0 })) : residentPaths(map, residentLimit)).filter(path=>map.kind !== "prison" || path.x0<25&&path.x1<25).map((path, i) => {
      const body = makeBody(map.kind === "prison" ? {...npcLook(i),...PRISON_LOOK} : (london || map.id === "city") && i % 9 === 4 ? officerLook(i) : crowd ? lookFor(LOBBY_LOOKS[i % LOBBY_LOOKS.length]) : npcLook(i), null, true);
      const speech = speechMark(); body.root.add(speech);
      scene.add(body.root);
      return {
        body,
        speech,
        path,
        offset: i * 3.71,
        greetUntil: 0,
        nextGreeting: 10_000 + ((i * 7919) % 24_000),
        greetingPoint: new THREE.Vector3(),
        greeting: false,
        talkUntil: 0,
        nextConversation: 8_000 + ((i * 6073) % 18_000),
        talkPoint: new THREE.Vector3(),
        talkTarget: new THREE.Vector3(),
        talkingAnimation: false,
        shove: new THREE.Vector3(),
        bumpedAt: 0,
        index: i,
        officer: (london || map.id === "city") && i % 9 === 4,
        downUntil: 0,
      };
    });
    let lastPunch = CAMERA_VIEW.punchAt, lastPush = CAMERA_VIEW.pushAt ?? 0;
    let luckyMesh: THREE.Group | null = null;
    let injuryKind: string | null = null, injuryProp: THREE.Group | null = null;
    let arrestStart = 0;
    const crossingNpcs = london ? crossingPedestrianPoses(Date.now()).map((pose, i) => {
      const body = makeBody(npcLook(90 + i)); scene.add(body.root);
      return { id: pose.id, body };
    }) : [];
    const cyclists = L ? Array.from({ length: budget.cyclists }, (_, i) => {
      const body = makeBody(npcLook(i + 30), null, true);
      const bike = lymeBike(["#4cd137", "#2b5fd9", "#a65cdb", "#ed8b3b"][i % 4]);
      bendAll(bike);
      scene.add(body.root, bike);
      return { body, bike, route: i % paths.length, at: i * 0.217, distance: 0, moving: false };
    }) : [];
    if (L) for (let i = 0; i < 2; i++) {
      const obj = new THREE.Group();
      void placeCar(obj, ["sedan", "suv", "taxi"][i]);
      const body = makeBody(npcLook(40 + i), null, true);
      scene.add(obj, body.root);
      traffic.push({ obj, route: i, at: 0.12 + i * 0.19, distance: 0, speed: 2.1, commuter: { body, offset: i * 13 } });
    }

    const trafficPose = (v: typeof traffic[number]) => {
      const q = pointAt(v.route, v.distance), length = Math.hypot(q.dx, q.dz) || 1;
      return { ...q, x: q.x + q.dz / length * (map.island && map.id === "city" ? 1.8 : ROAD_LANE_OFFSET), z: q.z - q.dx / length * (map.island && map.id === "city" ? 1.8 : ROAD_LANE_OFFSET) };
    };
    const cyclistPose = (c: typeof cyclists[number]) => {
      const q = pointAt(c.route, c.distance), length = Math.hypot(q.dx, q.dz) || 1;
      return { ...q, x: q.x + q.dz / length * (map.island && map.id === "city" ? 1.8 : ROAD_LANE_OFFSET), z: q.z - q.dx / length * (map.island && map.id === "city" ? 1.8 : ROAD_LANE_OFFSET) };
    };
    const bicycleLength = 1.7, bicycleWidth = .65;
    const parked: TrafficVehicle[] = [];
    traffic.forEach((v, i) => {
      v.distance = v.at * lengths[v.route];
      for (let attempt = 0; attempt < 100; attempt++) {
        const q = trafficPose(v), length = v.obj.userData.coach ? COACH_LENGTH : v.obj.userData.label ? BUS_LENGTH : CAR_LENGTH;
        if (!parked.some(other => Math.hypot(other.x - q.x, other.y - q.z) < (length + (other.length ?? CAR_LENGTH)) / 2 + .8)) {
          parked.push({ id: `ambient-${i}`, x: q.x, y: q.z, heading: Math.atan2(q.dz, q.dx), length }); break;
        }
        v.distance += .9;
      }
    });

    cyclists.forEach((c, i) => {
      c.distance = c.at * lengths[c.route];
      for (let attempt = 0; attempt < 100; attempt++) {
        const q = cyclistPose(c);
        if (!parked.some(other => Math.hypot(other.x - q.x, other.y - q.z) < (bicycleLength + (other.length ?? CAR_LENGTH)) / 2 + .8)) {
          parked.push({ id: `cyclist-${i}`, x: q.x, y: q.z, heading: Math.atan2(q.dz, q.dx), length: bicycleLength, width: bicycleWidth }); break;
        }
        c.distance += .9;
      }
    });

    // A responding car and its officers are tied to the actual pursuit simulation.
    const responseCar = new THREE.Group();
    let wasTased = false;
    const responders = policeHere ? [makeBody(officerLook(51)),makeBody(officerLook(52))] : [];
    const lightBars: THREE.Mesh[][] = [];
    /** A blue-and-red light bar on a police car; it flashes when the car is responding. */
    const lightBar = (car: THREE.Group, y = 0.62) => {
      const blue = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.22), new THREE.MeshBasicMaterial({ color: "#2b5fd9" }));
      const red = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.22), new THREE.MeshBasicMaterial({ color: "#e04a3f" }));
      blue.position.set(0, y, -0.12); red.position.set(0, y, 0.12); car.add(blue, red); lightBars.push([blue, red]);
      // Metropolitan Police livery: a roof sign readable from both sides.
      const roof = sign("POLICE", { bg: "#16307a", fg: "#ffffff", w: 0.9, h: 0.2 });
      roof.position.set(0, y + 0.18, 0); car.add(roof);
      const back = roof.clone(); back.rotation.y = Math.PI; car.add(back);
    };
    // The Met: a station sign on London Square where the response car waits.
    if (map.id === "city") {
      const met = sign("METROPOLITAN POLICE · KAIROS SQUARE STATION", { bg: "#16307a", fg: "#ffffff", w: 7.5, h: 0.6 });
      met.position.set(map.cols / 2 + 8, 3.1, 4.6); world.add(met);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshBasicMaterial({ color: "#2b5fd9" }));
      lamp.position.set(map.cols / 2 + 8, 4.0, 4.6); world.add(lamp);
    }
    if (policeHere) {
      void placeCar(responseCar, "police").then((fitted) => { const b = new THREE.Box3().setFromObject(fitted); lightBar(responseCar, b.max.y + 0.05); });
      scene.add(responseCar,...responders.map(b=>b.root));
    }
    const carLast = new THREE.Vector3();
    const guardBodies = map.kind === "prison" ? [makeBody(officerLook(53)),makeBody(officerLook(54))] : [];
    guardBodies.forEach(b=>scene.add(b.root));
    // The penitentiary: grey stone walls topped with razor wire, four guard towers
    // with sweeping searchlights, and the name over the wing.
    const searchlights: THREE.Group[] = [];
    if (map.kind === "prison") {
      const stone = "#8d8a84", dark = "#5c5a56";
      for (const [x0, z0, x1, z1] of [[0, 0, map.cols, 0.6], [0, map.rows - 0.6, map.cols, map.rows], [0, 0, 0.6, map.rows], [map.cols - 0.6, 0, map.cols, map.rows]] as const) {
        box(world, stone, x0, 0, z0, x1, 4.2, z1);
        box(world, dark, x0, 4.2, z0, x1, 4.35, z1);
        const len = Math.max(x1 - x0, z1 - z0), along = x1 - x0 > z1 - z0;
        for (let t = 0.5; t < len; t += 0.55) {
          const coil = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.025, 4, 8), new THREE.MeshLambertMaterial({ color: "#c9ccd2" }));
          coil.position.set(along ? x0 + t : (x0 + x1) / 2, 4.6, along ? (z0 + z1) / 2 : z0 + t);
          coil.rotation.y = along ? Math.PI / 2 : 0;
          world.add(coil);
        }
      }
      for (const [x, z] of [[1.5, 1.5], [map.cols - 1.5, 1.5], [1.5, map.rows - 1.5], [map.cols - 1.5, map.rows - 1.5]]) {
        box(world, dark, x - 0.5, 0, z - 0.5, x + 0.5, 6.2, z + 0.5);
        box(world, stone, x - 1, 6.2, z - 1, x + 1, 6.35, z + 1);
        box(world, "#2a2f36", x - 0.9, 6.35, z - 0.9, x + 0.9, 7.4, z + 0.9);
        box(world, dark, x - 1.05, 7.4, z - 1.05, x + 1.05, 7.6, z + 1.05);
        const light = new THREE.Group();
        const beam = new THREE.Mesh(new THREE.ConeGeometry(1.6, 7, 12, 1, true), new THREE.MeshBasicMaterial({ color: "#fff6c8", transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide }));
        beam.rotation.x = -Math.PI / 2.6; beam.position.set(0, -1.8, 3.2);
        light.add(beam); light.position.set(x, 7, z); world.add(light); searchlights.push(light);
      }
      const name = sign("HMP THAMES · STATE PENITENTIARY", { bg: "#2a2f36", fg: "#e8e4da", w: 9, h: 0.7 });
      name.position.set(map.cols / 2, 3.4, 0.7); world.add(name);
    }
    // HMP Thames inmates keep the same timetable you do (roll call, meals, work, yard, lights out).
    const routineInmates: { b: Body; i: number; via: THREE.Vector2 | null }[] = [];
    if (map.kind === "prison") {
      for (let i = 0; i < 14; i++) {
        const b = makeBody({ ...npcLook(70 + i), ...PRISON_LOOK }, null, true);
        const cell = i % 5;
        b.root.position.set(1 + cell * 5 + 1 + (i % 3) * 0.8, 0, 3 + (i % 2));
        scene.add(b.root);
        routineInmates.push({ b, i, via: null });
      }
      // The yard: weight benches and a pull-up bar; the canteen serving hatch.
      for (const [x, z] of [[19.5, 14], [22.5, 14], [19.5, 18]] as const) {
        box(world, "#3b3f46", x - 0.6, 0, z - 0.25, x + 0.6, 0.45, z + 0.25);
        box(world, "#9aa0a8", x - 0.9, 0.85, z - 0.03, x + 0.9, 0.9, z + 0.03);
        box(world, "#22252b", x - 0.95, 0.7, z - 0.2, x - 0.85, 1.05, z + 0.2); box(world, "#22252b", x + 0.85, 0.7, z - 0.2, x + 0.95, 1.05, z + 0.2);
      }
      box(world, "#5d6070", 23.2, 0, 18.6, 23.3, 2.4, 18.7); box(world, "#5d6070", 24.7, 0, 18.6, 24.8, 2.4, 18.7); box(world, "#9aa0a8", 23.2, 2.3, 18.62, 24.8, 2.36, 18.68);
      const hatch = sign("CANTEEN", { bg: "#e98a1f", fg: "#1b1226", w: 2.4, h: 0.4 }); hatch.position.set(9, 2.3, 12.1); world.add(hatch);
      const yard = sign("EXERCISE YARD", { bg: "#2a2f36", fg: "#e8e4da", w: 3, h: 0.4 }); yard.position.set(21.5, 2.3, 12.1); world.add(yard);
      const work = sign("LAUNDRY · WORKSHOP", { bg: "#2a2f36", fg: "#e8e4da", w: 3.6, h: 0.4 }); work.position.set(13, 2.3, 24.1); world.add(work);
    }
    const inmateSlot = (id: string, i: number) => {
      const cell = i % 5;
      switch (id) {
        case "rollcall": return new THREE.Vector2(2.5 + i * 1.6, 9.2);
        case "meal": return new THREE.Vector2([3, 4.5, 6, 12, 13.5, 15][i % 6], i % 2 ? 14 : 12.4);
        case "work": return new THREE.Vector2(i % 2 ? 4 + (i % 6) : 15.5 + (i % 7), i % 3 ? 26.2 : 28.6);
        case "exercise": return new THREE.Vector2(19 + (i % 4) * 1.5, 13 + Math.floor(i / 4) * 1.8);
        case "lights": return new THREE.Vector2(1 + cell * 5 + 1.2 + (i % 3) * 0.7, 3.5 + (i % 2));
        default: return new THREE.Vector2(3 + ((i * 37) % 21), 9 + ((i * 13) % 12));
      }
    };
    const tickInmates = (dt: number) => {
      if (!routineInmates.length) return;
      const p = prisonPhase(Date.now());
      for (const r of routineInmates) {
        const pos = r.b.root.position;
        const goal = inmateSlot(p.phase.id, r.i);
        // Cells open through a single door gap in the bars (row 7).
        const inCell = pos.z < 7.4, goalInCell = goal.y < 7.4;
        const door = new THREE.Vector2(1 + Math.floor(Math.max(0, Math.min(24, inCell ? pos.x : goal.x) - 1) / 5) * 5 + 2.5, inCell ? 6.3 : 8.4);
        const target = inCell !== goalInCell && Math.abs(pos.x - door.x) > 0.25 ? door : inCell !== goalInCell ? new THREE.Vector2(door.x, inCell ? 8.6 : 6.2) : goal;
        const dx = target.x - pos.x, dz = target.y - pos.z, d = Math.hypot(dx, dz);
        if (d > 0.15) {
          const step = Math.min(d, dt * 2.6);
          pos.x += (dx / d) * step; pos.z += (dz / d) * step;
          r.b.root.rotation.y = Math.atan2(dx, dz);
          r.b.char?.play("walk");
        } else {
          r.b.root.rotation.y = p.phase.id === "rollcall" ? Math.PI : p.phase.id === "meal" ? (r.i % 2 ? Math.PI : 0) : r.b.root.rotation.y;
          r.b.char?.play(p.phase.id === "exercise" ? (r.i % 2 ? "punch" : "jump") : p.phase.id === "meal" ? "talk" : p.phase.id === "work" ? "read" : p.phase.id === "free" ? (r.i % 3 ? "talk" : "idle") : "idle");
        }
      }
    };
    // Training Room: Hope the guide by the window, and the glowing target pad.
    let trainingPad: THREE.Mesh | null = null;
    if (map.id === "training") {
      const hope = makeBody({ skinUrl: "/skins/youth-worker.png" } as never, null, true);
      hope.root.position.set(20.5, 0, 5.6); hope.root.rotation.y = 0; scene.add(hope.root);
      const tag = sign("Hope · your guide", { bg: "#f2c84b", fg: "#120c18", w: 2.6, h: 0.4 }); tag.position.set(20.5, 2.15, 5.6); world.add(tag);
      trainingPad = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 0.06, 6), new THREE.MeshBasicMaterial({ color: "#b98aff", transparent: true, opacity: 0.55 }));
      trainingPad.position.set(14.5, 0.04, 10.5); scene.add(trainingPad);
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.2, 2), new THREE.MeshBasicMaterial({ color: "#f2c84b", transparent: true, opacity: 0.5 }));
      door.position.set(30, 1.1, 10); scene.add(door);
    }
    if(map.kind === "prison") for(const portal of map.portals.filter(p=>p.to.kind === "prison"&&p.to.action === "talk")) {
      const person=makeBody({...npcLook(portal.id === "inmate-sam"?57:58),...PRISON_LOOK});
      person.root.position.set(portal.rect.x/TILE+0.5,0,portal.rect.y/TILE+0.5);
      scene.add(person.root);
    }

    for(const [i,portal] of map.portals.filter(p=>p.to.kind === "university").entries()) {
      const body=makeBody(npcLook(60+i));
      const x=(portal.rect.x+portal.rect.w/2)/TILE,z=portal.rect.y/TILE-0.5;
      body.root.position.set(x,0,z);scene.add(body.root);
      const caption=sign(["Subject guide","Events ambassador","Networking mentor"][i%3],{bg:"#ffffff",fg:"#13203a",w:2.5,h:0.35});
      caption.position.set(x,1.9,z);world.add(caption);
      box(world,["#b7d8f1","#d8c7f2","#bce0bd"][i%3],x-1,0,z-1.3,x+1,0.65,z-0.7);
    }
    let guideIndex = 0;
    for (const portal of map.portals) {
      if (portal.to.kind !== "guide" && portal.to.kind !== "bank") continue;
      const role = portal.to.kind === "bank" ? "Bank adviser" : portal.to.guide === "careers" ? "Careers adviser" : portal.to.guide === "study" ? "Study mentor" : "Station staff";
      const body = makeBody(npcLook(72 + guideIndex), null, true);
      const x = (portal.rect.x + portal.rect.w / 2) / TILE;
      const z = portal.rect.y / TILE - 0.65;
      body.root.position.set(x, 0, z);
      body.char?.play("wave");
      scene.add(body.root);
      const caption = sign(role, { bg: "#f8f2e5", fg: "#17233a", w: 2.25, h: 0.34 });
      caption.position.set(x, 1.95, z);
      world.add(caption);
      guideIndex++;
    }
    if(map.id === "city") {
      const gate=map.portals.find(p=>p.id === "universities");
      if(gate){const x=gate.rect.x/TILE,z=gate.rect.y/TILE;for(const dx of [-0.3,2.3])box(world,"#d6c8b3",x+dx,0,z-0.5,x+dx+0.2,2.6,z);
      const board=sign("University Quarter",{bg:"#7153b9",fg:"#ffffff",w:3.1,h:0.45});board.position.set(x+1.1,2.5,z);world.add(board);}
    }
    // Ground selection belongs only to the furniture editor overview.
    const ray = new THREE.Raycaster();
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.1);
    const onClick = (e: MouseEvent) => {
      if (!overview || !onGround) return;
      const r = renderer.domElement.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
      const hit = new THREE.Vector3();
      if (ray.ray.intersectPlane(plane, hit) && hit.x >= 0 && hit.z >= 0 && hit.x <= map.cols && hit.z <= map.rows) onGround(hit.x * TILE, hit.z * TILE);
    };
    renderer.domElement.addEventListener("click", onClick);
    const onWheel = (event: WheelEvent) => {
      if (overview) return;
      event.preventDefault();
      setZoom(value => Math.max(.75, Math.min(2.4, value * Math.exp(-Math.max(-100, Math.min(100, event.deltaY)) * .0018))));
    };
    renderer.domElement.addEventListener("wheel", onWheel, { passive: false });
    let viewportWidth = el.clientWidth, viewportHeight = el.clientHeight;
    const fit = () => {
      const w = viewportWidth = el.clientWidth;
      const h = viewportHeight = el.clientHeight;
      renderer.setSize(w, h, false);
      presentation.resize(w,h);
      renderer.domElement.style.width = `${w}px`;
      renderer.domElement.style.height = `${h}px`;
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);

    const focus = new THREE.Vector3();
    let cinematicPhase = storyPhaseRef.current;
    let cinematicStarted = performance.now();
    const lastMe = new THREE.Vector3();
    const projectedPoint = new THREE.Vector3();
    const lightingColour = new THREE.Color();
    let first = true;
    let cameraZoom = zoomRef.current;
    let raf = 0;
    let last = performance.now();
    const start = last;
    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduce = motionPreference.matches;
    const motionChanged = () => {reduce=motionPreference.matches;};
    motionPreference.addEventListener("change",motionChanged);
    const renderDue = frameBudget(60);
    let bendSweep = 0;
    const oneFrame = (now: number) => {
      if (document.hidden || FILM.playing) {
        last = now;
        raf = requestAnimationFrame(frame);
        return;
      }
      if (!renderDue(now)) { raf = requestAnimationFrame(frame); return; }
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const secs = (now - start) / 1000;
      // Everything sits on the curved ground: anything added without the
      // curvature (late-loading models, vehicles, props) would float above it.
      if (BEND.value.x > 0 && ++bendSweep % 45 === 1) scene.traverse(o => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh || mesh.userData.flat) return;
        for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material])
          if (!m.userData.bent && m.onBeforeCompile === THREE.Material.prototype.onBeforeCompile) bend(m);
        if (!mesh.customDepthMaterial && mesh.castShadow) mesh.customDepthMaterial = CURVED_DEPTH;
      });
      if (newsroom && now >= nextBroadcast) {
        nextBroadcast = now + (reduce ? 8_000 : 250);
        const ctx = broadcastCanvas.getContext("2d")!;
        ctx.fillStyle = "#11283a"; ctx.fillRect(0, 0, 768, 384);
        ctx.fillStyle = "#be343e"; ctx.fillRect(0, 0, 768, 68);
        ctx.fillStyle = "#ffffff"; ctx.font = "bold 30px sans-serif";
        ctx.fillText("KAIROS GAMES WORLD · NEWSROOM", 24, 45);
        const headlines = newsRef.current;
        const headline = headlines[Math.floor(now / 12_000) % Math.max(1, headlines.length)];
        ctx.font = "bold 29px sans-serif";
        const words = (headline?.title ?? "Welcome to Kairos World. Explore London, share grace and meet your neighbours.").split(" ");
        let line = "", y = 125;
        for (const word of words) {
          if (ctx.measureText(`${line} ${word}`).width > 710) { ctx.fillText(line, 24, y); y += 42; line = word; } else line += `${line ? " " : ""}${word}`;
        }
        ctx.fillText(line, 24, y);
        ctx.fillStyle = "#f2d9a6"; ctx.font = "22px sans-serif";
        ctx.fillText(headline ? "Kharis Church · Open gatherings for details" : "KHARIS CHURCH", 24, 330);
        ctx.fillStyle = "#55c3a2";
        ctx.fillRect(0, 372, reduce ? 768 : (now % 12_000) / 12_000 * 768, 12);
        broadcastTexture.needsUpdate = true;
      }
      const p = getMe();
      // Fade foreground pavilions so the player stays visible at their doors.
      for(const item of graceOccluders){const st=item.bounds,px=p.x/TILE,pz=p.y/TILE;const obscures=px>st.x-.5&&px<st.x+st.w+.5&&pz<st.y+st.h&&pz>st.y-6;for(const m of item.materials){m.opacity=obscures?.16:1;m.depthWrite=!obscures;}}
      const mx = p.x / TILE;
      const mz = p.y / TILE;
      // Doors swing open as you approach, with warm light spilling out.
      let litDoor: (typeof doors)[number] | null = null;
      for (const door of doors) {
        const d = door.doorway;
        door.update(Math.hypot(mx - d.x, mz - d.z) < 1.6 && doing()?.anim === "open" ? 1 : doorOpenTarget(Math.hypot(mx - d.x, mz - d.z)), dt);
        if (door.open > (litDoor?.open ?? 0.01)) litDoor = door;
      }
      if (litDoor) {
        const d = litDoor.doorway, out = { south: [0, 0.7], north: [0, -0.7], east: [0.7, 0], west: [-0.7, 0] }[d.facing];
        doorLight.position.set(d.x + out[0], 1.7, d.z + out[1]);
      }
      doorLight.intensity = (litDoor?.open ?? 0) * 2.4;
      if (!indoors) {
        phase = map.land && map.land.kind !== "town" ? (["bethlehem", "olive-garden", "worship-field"].includes(map.land.id) ? "dusk" : "day") : forced === "day" || forced === "dusk" || forced === "night" ? forced : ukPhase();
        const blend = 1 - Math.exp(-dt * 1.5);
        const night = phase === "night", dusk = phase === "dusk", l = LIGHT[phase as Phase];
        toneTo(phase as Phase, blend);
        (scene.background as THREE.Color).lerp(lightingColour.set(map.land && map.land.kind !== "town" ? map.land.pal.sky : l.sky), blend);
        if (scene.fog instanceof THREE.Fog) scene.fog.color.copy(scene.background as THREE.Color);
        hemi.color.lerp(lightingColour.set(l.above), blend);
        hemi.groundColor.lerp(lightingColour.set(l.below), blend);
        hemi.intensity += (l.ambient - hemi.intensity) * blend;
        sun.color.lerp(lightingColour.set(l.sun), blend);
        const strength = ["Sunny", "Bright"].includes(weatherKind) ? l.strength : l.dull;
        sun.intensity += (strength - sun.intensity) * blend;
        lampLights.forEach(light => { light.intensity += ((night ? 3.5 : dusk ? 1.2 : 0) - light.intensity) * blend; });
        river.material.color.lerp(lightingColour.set(night ? "#63848b" : "#a3c7bf"), blend);
      }
      if (!indoors && now >= nextWeather) {
        nextWeather = now + 10_000;
        // Bible stories are always clear, so the scene reads at every zoom.
        weatherKind = map.land && map.land.kind !== "town" ? (map.land.snow ? "Snow" : "Sunny") : map.story ? "Sunny" : weatherAt(new Date()).kind;
        precipitation.visible = !reduce && ["Light rain", "Drizzle", "Snow"].includes(weatherKind);
        precipitationMaterial.size = weatherKind === "Snow" ? 0.09 : 0.045;
        if (scene.fog instanceof THREE.Fog) { scene.fog.near = weatherKind === "Fog" ? 18 : 34; scene.fog.far = weatherKind === "Fog" ? 46 : 70; }
      }
      if (precipitation.visible) {
        const speed = weatherKind === "Snow" ? 1.2 : 8;
        for (let i = 0; i < 180; i++) {
          precipitationPositions[i * 3] = mx + ((i * 7.13 + secs * 0.4) % 24) - 12;
          precipitationPositions[i * 3 + 1] = 12 - ((secs * speed + i * 0.37) % 12);
          precipitationPositions[i * 3 + 2] = mz + ((i * 3.71) % 24) - 12;
        }
        precipitationGeometry.attributes.position.needsUpdate = true;
      }
      if (lampLights.length && now >= nextLampUpdate) {
        nextLampUpdate = now + 500;
        const nearest = [...lamps].sort((a, b) =>
          (a.x - mx) ** 2 + (a.z - mz) ** 2 - ((b.x - mx) ** 2 + (b.z - mz) ** 2));
        lampLights.forEach((light, i) => light.position.copy(nearest[i]));
      }
      // Face the way you're going.
      const dx = mx - lastMe.x;
      const dz = mz - lastMe.z;
      if (CAMERA_VIEW.mode !== "classic" && !p.heading) {
        const ang = Math.atan2(Math.cos(CAMERA_VIEW.yaw), Math.sin(CAMERA_VIEW.yaw));
        const difference = Math.atan2(Math.sin(ang - me.root.rotation.y), Math.cos(ang - me.root.rotation.y));
        me.root.rotation.y += difference * (1 - Math.exp(-dt * 18));
      } else if (Math.hypot(dx, dz) > 0.002) {
        const ang = Math.atan2(dx, dz);
        const difference = Math.atan2(Math.sin(ang - me.root.rotation.y), Math.cos(ang - me.root.rotation.y));
        me.root.rotation.y += difference * (1 - Math.exp(-dt * 18));
      }
      // Heading belongs to the car, so reversing never makes its body flip around.
      if (p.heading !== undefined) carHolder.rotation.y = -p.heading;
      else if (Math.hypot(dx, dz) > 0.002) carHolder.rotation.y = Math.atan2(-dz, dx);
      lastMe.set(mx, 0, mz);
      me.root.position.set(mx, (p.jumpHeight ?? 0) + stairLift(map, mx, mz), mz);
      me.root.rotation.x = 0;
      carHolder.position.set(mx, 0.08, mz);
      setWalking(me, p.walking && !bikeRef.current);
      // Swap your character for your car when driving.
      const want = carRef.current;
      if (want !== carLoaded) {
        carLoaded = want;
        carHolder.clear();
        if (want) {
          const model = new THREE.Group();
          carHolder.add(model);
          void placeCar(model, want === "cab" ? "taxi" : want);
          boarding.at = reduce ? -1 : now; boarding.side?.removeFromParent(); boarding.side = null;
          if (!reduce) { const g = new THREE.Group(), leaf = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.05), new THREE.MeshStandardMaterial({ color: "#4a4458", flatShading: true })), pane = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.03), new THREE.MeshStandardMaterial({ color: "#a9d6ea", flatShading: true, transparent: true, opacity: 0.6 })); leaf.position.set(-0.31, 0.2, 0); pane.position.set(-0.33, 0.52, 0); g.add(leaf, pane); g.position.set(0.42, 0.28, 0.6); bendAll(g); carHolder.add(g); boarding.side = g; }
        } else { boarding.at = -1; smoke.update(1, null, true); }
      }
      me.root.visible = !want;
      if (want && boarding.at > 0) {
        const t = (now - boarding.at) / 1000 / BOARD, h = carHolder.rotation.y, side = (d: number, along: number) => ({ x: mx + Math.cos(h) * along + Math.sin(h) * d, z: mz - Math.sin(h) * along + Math.cos(h) * d }), sm = (a: number, b: number) => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
        if (t >= 1) { boarding.at = -1; boarding.side?.removeFromParent(); boarding.side = null; dipCar(carHolder); }
        else { const inn = sm(0.45, 0.78), at = side(1.35 - inn * 1.05, 0.1); me.root.visible = inn < 0.98; me.root.position.set(at.x, inn * 0.25 + Math.sin(inn * Math.PI) * 0.12, at.z); me.root.rotation.set(0, h + Math.PI - 0 + (inn > 0.4 ? -Math.PI / 2 : 0), 0); me.root.scale.setScalar(1 - inn * 0.35); me.char?.play(inn > 0.3 ? "drive" : "open"); if (boarding.side) boarding.side.rotation.y = -(sm(0.1, 0.42) - sm(0.8, 1)) * 1.15; if (t > 0.6 && t < 0.64) dipCar(carHolder); }
      } else if (me.root.scale.x !== 1) me.root.scale.setScalar(1);
      // A crash: you stay in the wrecked car until the paramedics get you out (off a bike, you're on the ground).
      if (CRASH.current && CRASH.current.map === map.id) {
        const c = CRASH.current;
        if (c.vehicle === "car") me.root.visible = false;
        else { me.root.position.set(c.x + 0.6, 0.05, c.y + 0.3); me.root.rotation.x = -Math.PI / 2; }
      }
      // Injuries: a wheelchair (you sit and roll) or crutches (you limp).
      {
        const inj = (globalThis as { __kairosInjury?: { current: { kind: string; until: number } | null } }).__kairosInjury?.current;
        const kind = inj && inj.until > Date.now() && !want && !CRASH.current ? inj.kind : null;
        if (kind !== injuryKind) {
          injuryKind = kind;
          if (injuryProp) { me.root.remove(injuryProp); injuryProp = null; }
          if (kind === "wheelchair") {
            const g = new THREE.Group(), metal = new THREE.MeshStandardMaterial({ color: "#8a929c", flatShading: true }), dark = new THREE.MeshStandardMaterial({ color: "#1d1d22", flatShading: true }), seat = new THREE.MeshStandardMaterial({ color: "#2b5fd9", flatShading: true });
            const add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, rx = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); g.add(o); };
            add(new THREE.BoxGeometry(0.56, 0.08, 0.5), seat, 0, 0.5, 0);
            add(new THREE.BoxGeometry(0.56, 0.5, 0.08), seat, 0, 0.78, -0.26);
            for (const sx of [-0.33, 0.33]) { add(new THREE.TorusGeometry(0.3, 0.04, 6, 14), dark, sx, 0.32, -0.05, 0, Math.PI / 2); add(new THREE.BoxGeometry(0.04, 0.04, 0.5), metal, sx, 0.62, 0); }
            for (const sx of [-0.2, 0.2]) add(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 8), dark, sx, 0.07, 0.3, 0, Math.PI / 2);
            g.scale.setScalar(1.05); injuryProp = g;
          } else if (kind === "crutches") {
            const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: "#c9ccd2", flatShading: true });
            for (const sx of [-0.42, 0.42]) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.5, 0.06), m); c.position.set(sx, 0.75, 0.12); c.rotation.z = sx > 0 ? -0.08 : 0.08; g.add(c); const top = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 0.1), m); top.position.set(sx * 0.95, 1.5, 0.12); g.add(top); }
            injuryProp = g;
          }
          if (injuryProp) { bendAll(injuryProp); me.root.add(injuryProp); }
        }
        if (kind === "wheelchair") { me.char?.play("sit"); }
        else if (kind === "crutches" && p.walking) me.root.position.y += Math.abs(Math.sin(secs * 5)) * 0.05; // a hobbling step
      }
      // Riding a hire bike: the bike appears under you and you sit up on it.
      const riding = !want && bikeRef.current;
      if (riding && !rideBike) {
        rideBike = lymeBike(bikeRef.current ?? undefined);
        bendAll(rideBike);
        scene.add(rideBike);
      }
      if (!riding && rideBike) {
        scene.remove(rideBike);
        rideBike = null;
      }
      if (rideBike) {
        rideBike.position.set(mx, 0.12, mz);
        rideBike.rotation.y = me.root.rotation.y - Math.PI / 2;
        me.root.position.y = 0.42;
      }

      // Keep outdoor gameplay centred on the player, including at map edges.
      if (first) {
        focus.set(mx, 0, mz);
        first = false;
      }
      const followed = followPlayerCamera(focus, { x: mx, z: mz }, dt);
      focus.set(followed.x, 0, followed.z);
      cameraZoom += (zoomRef.current-cameraZoom)*(1-Math.exp(-dt*10));
      const framing = frameMapCamera(focus.x, focus.z, map.cols, map.rows, camera.aspect, indoors, { x: mx, z: mz }, cameraZoom, true);
      FOCUS.value.set(framing.x, 0, framing.z);
      camera.position.set(framing.x, framing.height, framing.z + framing.distance);
      camera.lookAt(framing.x, framing.target, framing.z);
      // Close and first-person views (V to switch; drag or A/D to turn).
      const view = overview || carRef.current ? "classic" : CAMERA_VIEW.mode;
      const fx = Math.cos(CAMERA_VIEW.yaw), fz = Math.sin(CAMERA_VIEW.yaw), jumpY = p.jumpHeight ?? 0;
      const sitDrop = SEAT.seat ? 0.32 : 0;
      if (view === "behind") {
        camera.position.set(mx - fx * (map.grand ? 4 : 3.1), (map.grand ? 1.75 : 2.05) + jumpY - sitDrop, mz - fz * (map.grand ? 4 : 3.1));
        camera.lookAt(mx + fx * 2.2, (map.grand ? 2.05 : 0.95) + jumpY, mz + fz * 2.2);
      } else if (view === "first") {
        const bob = p.walking && !reduce ? Math.sin(secs * 9) * 0.025 : 0;
        camera.position.set(mx + fx * 0.12, 1.02 + jumpY + bob - sitDrop, mz + fz * 0.12);
        camera.lookAt(mx + fx * 4, 0.95 + jumpY + bob - sitDrop * 0.6, mz + fz * 4);
      }
      if (view === "first" && !getHomeAction?.()) me.root.visible = false;
      fists.visible = view === "first" && !getHomeAction?.();
      if (fists.visible) {
        const since = (performance.now() - CAMERA_VIEW.punchAt) / 1000, punch = since < 0.32 ? Math.sin((since / 0.32) * Math.PI) : 0;
        const sway = p.walking && !reduce ? Math.sin(secs * 9) : 0;
        const cuffed = ARREST_SCENE.active && arrestStart && (performance.now() - arrestStart) / 1000 > 1.6;
        const cuffs = fists.getObjectByName("cuffs");
        if (cuffs) cuffs.visible = !!cuffed;
        const [lh, rh] = [fists.children[0], fists.children[1]];
        const pushSince = (performance.now() - (CAMERA_VIEW.pushAt ?? -1e9)) / 1000, push = pushSince < 0.4 ? Math.sin((pushSince / 0.4) * Math.PI) : 0;
        // Guard is up for a moment after a punch or shove; otherwise your hands hang relaxed.
        const guard = Math.min(since, pushSince) < 2.2;
        const pose = SEAT.seat?.pose;
        const ease = 1 - Math.exp(-dt * 14);
        const to = (h: THREE.Object3D, x: number, y: number, z: number, rx: number, ry: number, rz: number) => {
          h.position.lerp(new THREE.Vector3(x, y, z), ease);
          h.rotation.set(h.rotation.x + (rx - h.rotation.x) * ease, h.rotation.y + (ry - h.rotation.y) * ease, h.rotation.z + (rz - h.rotation.z) * ease);
        };
        if (cuffed) {
          // Wrists pulled together in front of you, cuffed.
          lh.position.set(-0.035, -0.17, -0.24);
          rh.position.set(0.035, -0.17, -0.24);
          cuffs!.position.set(0, -0.17, -0.3);
        } else if (pose === "pray") {
          to(lh, -0.022, -0.12, -0.25, 1.35, 0.4, 0); to(rh, 0.022, -0.12, -0.25, 1.35, -0.4, 0);
        } else if (pose === "worship") {
          const lift = reduce ? 0 : Math.sin(secs * 1.6) * 0.01;
          to(lh, -0.2, 0.08 + lift, -0.3, 1.5, 0, 0.3); to(rh, 0.2, 0.08 - lift, -0.3, 1.5, 0, -0.3);
        } else if (pose === "sit") {
          to(lh, -0.09, -0.24, -0.24, -0.3, 0.2, 0.2); to(rh, 0.09, -0.24, -0.24, -0.3, -0.2, -0.2);
        } else if (push > 0) {
          // Shove: both open hands thrust forward.
          to(lh, -0.08, -0.08, -0.26 - push * 0.16, 1.2, 0, 0); to(rh, 0.08, -0.08, -0.26 - push * 0.16, 1.2, 0, 0);
        } else if (guard) {
          to(lh, -0.11, -0.1 + sway * 0.008, -0.26, 0.15, -0.12, 0.25);
          to(rh, 0.11, -0.1 - sway * 0.008, -0.26, 0.15, 0.12, -0.25);
          rh.position.y += punch * 0.04; rh.position.z -= punch * 0.14;
        } else {
          // Relaxed: hands low at your sides, swinging gently as you walk.
          to(lh, -0.17, -0.27 + Math.abs(sway) * 0.01, -0.22 - sway * 0.03, -0.25, 0, 0.15);
          to(rh, 0.17, -0.27 + Math.abs(sway) * 0.01, -0.22 + sway * 0.03, -0.25, 0, -0.15);
          if (punch > 0) { rh.position.set(0.11, -0.1 + punch * 0.04, -0.26 - punch * 0.14); }
        }
      }
      const fov = view === "first" ? 72 : view === "behind" ? 60 : camera.userData.baseFov ?? camera.fov;
      const nearClip = view === "first" ? 0.05 : 0.5;
      if (view !== "classic" && camera.userData.baseFov === undefined) camera.userData.baseFov = camera.fov;
      if (camera.fov !== fov || camera.near !== nearClip) { camera.fov = fov; camera.near = nearClip; camera.updateProjectionMatrix(); }
      if (view === "classic") camera.userData.baseFov = undefined;
      // Riding: the view rocks gently with the carriage.
      if (carriage) { camera.position.y += carriage.bump() * 1.6; camera.rotation.z += Math.sin(performance.now() / 650) * 0.0025 * Math.min(1, carriage.speed() / 8); }
      if (map.story && storyPhaseRef.current !== "explore") {
        if (cinematicPhase !== storyPhaseRef.current) { cinematicPhase = storyPhaseRef.current; cinematicStarted = performance.now(); }
        const age = (performance.now()-cinematicStarted)/1000;
        const shot = Math.min(3,Math.floor(age/3));
        if (storyPhaseRef.current === "opening") {
          const eyes = [[29,14,31],[22,7,27],[13,3,24],[17,2.3,23]][shot];
          camera.position.set(eyes[0]+Math.sin(age*.25)*.4,eyes[1],eyes[2]);
          camera.lookAt(mx,1,mz);
        } else {
          camera.position.set(mx+3+Math.sin(age*.2),2.8,mz+4.8);
          camera.lookAt(mx,1.1,mz);
        }
      } else if (map.story) { cinematicPhase = "explore"; cinematicStarted = performance.now(); }
      const motion=immersiveMotion(secs,p.walking,p.speed??0,immersiveRef.current&&!overview,reduce);
      camera.position.y+=motion.rise;camera.rotation.z+=motion.bank;
      if (overview) {
        const fit = Math.max(1, 1.25 / camera.aspect);
        camera.fov = 35;
        camera.updateProjectionMatrix();
        camera.position.set(map.cols / 2 + 8 * fit, 22 * fit, map.rows / 2 + 20 * fit);
        camera.lookAt(map.cols / 2, 0, map.rows / 2);
        me.root.visible = !!getHomeAction?.();
        playerRing.visible = false;
        rings.forEach(ring => { ring.visible = false; });
      }
      playerRing.position.set(mx, 0.18 + stairLift(map, mx, mz), mz);
      playerRing.scale.setScalar(want ? 2.6 : 1);
      camera.updateMatrixWorld();
      const screen = projectedPoint.set(mx, want ? 2.3 : 1.5, mz).project(camera);
      const sx = (screen.x + 1) * viewportWidth / 2;
      const sy = (1 - screen.y) * viewportHeight / 2;
      playerLabel.style.left = `${Math.max(42, Math.min(viewportWidth - 42, sx))}px`;
      playerLabel.style.top = `${Math.max(120, Math.min(viewportHeight - 170, sy))}px`;
      playerLabel.style.transform = "translate(-50%, -100%)";
      updateNameplateSpeech(playerLabel, getChat?.());
      playerLabel.style.visibility = overview || getHomeAction?.() || CAMERA_VIEW.mode === "first" ? "hidden" : "visible"; // no floating name in your own eyes
      sun.position.set(focus.x + SUN_OFFSET[0], SUN_OFFSET[1], focus.z + SUN_OFFSET[2]);
      sun.target.position.copy(focus);

      // Other players.
      const seen = new Set<string>();
      for (const o of getOthers()) {
        seen.add(o.id);
        let b = others.get(o.id);
        const lookKey = JSON.stringify([o.avatar,o.badge,o.username,o.affiliation]);
        if (b && b.lookKey !== lookKey) { b.dispose(); b.label.remove(); others.delete(o.id); b = undefined; }
        if (!b) {
          const label = makeNameplate(o.username ?? "player", o.affiliation);
          el.appendChild(label);
          b = Object.assign(makeBody(o.avatar, o.badge ?? null), { x: o.x / TILE, z: o.y / TILE, lookKey, label });
          others.set(o.id, b);
          scene.add(b.root);
        }
        const tx = o.x / TILE;
        const tz = o.y / TILE;
        const ddx = tx - b.x;
        const ddz = tz - b.z;
        if (Math.hypot(ddx, ddz) > 0.01) b.root.rotation.y = Math.atan2(ddx, ddz);
        b.x += ddx * Math.min(1, dt * 10);
        b.z += ddz * Math.min(1, dt * 10);
        b.root.position.set(b.x, 0, b.z);
        b.root.visible = !o.car;
        const labelPoint = projectedPoint.set(b.x, 1.5, b.z).project(camera);
        const labelX = (labelPoint.x + 1) * viewportWidth / 2;
        const labelY = (1 - labelPoint.y) * viewportHeight / 2;
        b.label.style.left = `${labelX}px`; b.label.style.top = `${labelY}px`;
        updateNameplateSpeech(b.label, o.chat);
        b.label.style.visibility = labelPoint.z < 1 && labelX > 0 && labelX < viewportWidth && labelY > 0 && labelY < viewportHeight && !overview && !getHomeAction?.() ? "visible" : "hidden";
        let vehicle = otherCars.get(o.id);
        if (vehicle && vehicle.model !== o.car) {
          scene.remove(vehicle.root);
          otherCars.delete(o.id);
          vehicle = undefined;
        }
        if (o.car && !vehicle) {
          const root = new THREE.Group();
          vehicle = { model: o.car, root };
          otherCars.set(o.id, vehicle);
          scene.add(root);
          void placeCar(root, o.car === "cab" ? "taxi" : o.car).catch(() => {});
        }
        if (vehicle) {
          vehicle.root.position.set(b.x, 0.08, b.z);
          vehicle.root.rotation.y = -(o.heading ?? 0);
        }
        setWalking(b, o.walking || Math.hypot(ddx, ddz) > 0.05);
        { const d = (o as { doing?: { a: string; prop: string | null; from: number; until: number } }).doing, on = !!d && d.until > now && !b.walking; if (on) { b.char?.play(d!.a); (b as Body & { busy?: boolean }).busy = true; } else if ((b as Body & { busy?: boolean }).busy) { (b as Body & { busy?: boolean }).busy = false; b.char?.play(b.walking ? "walk" : "idle"); } hold(b, on ? d!.prop : null, on && /eat|drink/.test(d!.a) ? bites(d!.from, d!.until, now) : 1); }
      }
      for (const [id, b] of others)
        if (!seen.has(id)) {
          b.dispose();
          b.label.remove();
          const vehicle = otherCars.get(id);
          if (vehicle) scene.remove(vehicle.root);
          otherCars.delete(id);
          others.delete(id);
        }

      const pursuit = getPolice?.();
      const tased = pursuit?.stage === "tased";
      if (tased && !wasTased) me.char?.play("die");
      if (!tased && wasTased) me.char?.play("idle");
      wasTased = Boolean(tased);
      responseCar.visible = !!pursuit && policeHere;
      if (pursuit && policeHere) {
        const cx=pursuit.car.x/TILE, cz=pursuit.car.y/TILE;
        if(Math.hypot(cx-carLast.x,cz-carLast.z)>0.01)responseCar.rotation.y=Math.atan2(-(cz-carLast.z),cx-carLast.x);
        responseCar.position.set(cx,0.05,cz); carLast.set(cx,0,cz);
      }
      // Lights: patrol cars glow steady; responding cars (and arrests) flash.
      const flashing = !!pursuit || ARREST_SCENE.active;
      lightBars.forEach(([blue, red], i) => { const on = Math.floor(now / 160 + i) % 2 === 0; (blue.material as THREE.MeshBasicMaterial).color.set(flashing && !on ? "#14244a" : "#2b5fd9"); (red.material as THREE.MeshBasicMaterial).color.set(flashing && on ? "#4a1410" : "#e04a3f"); });
      if (ARREST_SCENE.active && policeHere) {
        // The arrest: the car pulls up, two officers get out, walk over and grab you,
        // then cuff you. You only go into cuffs once they've got hold of you.
        if (!arrestStart) { arrestStart = now; CAMERA_VIEW.yaw = Math.atan2(-1.6, 2.2); } // turn to face the car and the officers getting out
        const t = (now - arrestStart) / 1000, WALK = 1.6;
        responseCar.visible = true;
        responseCar.position.set(mx + 2.2, 0.05, mz - 1.6); responseCar.rotation.y = 0;
        const grabbed = t >= WALK;
        me.char?.play(grabbed ? "cuffed" : "idle");
        responders.forEach((body, i) => {
          body.root.visible = true;
          const side = i ? 1 : -1;
          const door = { x: mx + 2.2 + side * 0.4, z: mz - 0.9 }, spot = { x: mx + side * 0.62, z: mz + 0.12 };
          const k = Math.min(1, Math.max(0, (t - i * 0.15) / WALK)), e = k * k * (3 - 2 * k);
          const ox = door.x + (spot.x - door.x) * e, oz = door.z + (spot.z - door.z) * e;
          body.root.position.set(ox, 0, oz);
          body.root.rotation.y = k < 1 ? Math.atan2(spot.x - door.x, spot.z - door.z) : Math.atan2(mx - ox, mz - oz);
          setWalking(body, k < 1);
          if (k >= 1) body.char?.play(i ? "arrest" : "talk");
        });
        if (grabbed && t < WALK + 0.2) me.char?.react?.("bump");
      } else { arrestStart = 0; responders.forEach((body,i)=>{
        const officer=pursuit?.officers[i];
        body.root.visible=!!officer;
        if(officer){
          const ox=officer.x/TILE,oz=officer.y/TILE;
          body.root.rotation.y=Math.atan2(mx-ox,mz-oz);
          body.root.position.set(ox,0,oz);
          setWalking(body,pursuit?.stage === "chasing");
        }
      });
      }
      searchlights.forEach((l, i) => { l.rotation.y = reduce ? i : secs * 0.35 + i * 1.6; });
      const patrols=prisonGuardPositions(Date.now()/1000);
      guardBodies.forEach((body,i)=>{const p=patrols[i];body.root.position.set(p.x/TILE,0,p.y/TILE);body.root.rotation.y=p.angle;setWalking(body,!reduce);});

      // Traffic obeys the visible signal phase and queues behind cars and
      // crossing pedestrians. Accumulated distance prevents post-red jumps.
      const roadTime = Date.now();
      updateStreetSignals(signals, roadTime);
      const crossingWalkers = london ? crossingPedestrianPoses(roadTime) : [];
      const currentTraffic: TrafficVehicle[] = traffic.map((v, i) => {
        const q = trafficPose(v);
        return { id: `ambient-${i}`, x: q.x, y: q.z, heading: Math.atan2(q.dz, q.dx), length: v.obj.userData.coach ? COACH_LENGTH : v.obj.userData.label ? BUS_LENGTH : CAR_LENGTH, width: v.obj.userData.coach ? COACH_WIDTH : v.obj.userData.label ? BUS_WIDTH : CAR_WIDTH };
      });
      cyclists.forEach((c, i) => {
        const q = cyclistPose(c);
        currentTraffic.push({ id: `cyclist-${i}`, x: q.x, y: q.z, heading: Math.atan2(q.dz, q.dx), length: bicycleLength, width: bicycleWidth });
      });
      if (PLAYER_VEHICLE.active) currentTraffic.push({ id: "player", x: PLAYER_VEHICLE.x / TILE, y: PLAYER_VEHICLE.y / TILE, heading: PLAYER_VEHICLE.heading, speed: PLAYER_VEHICLE.speed / TILE });
      const pedestrians = [...NPC_SPOTS.map(p => ({ x: p.x / TILE, y: p.y / TILE })), ...crossingWalkers.map(p => ({ x: p.x, y: p.y }))];
      if (!PLAYER_VEHICLE.active) pedestrians.push({ x: PLAYER.x / TILE, y: PLAYER.y / TILE });
      let ti = 0;
      for (const [i, v] of traffic.entries()) {
        const commuter = v.commuter ? commuterPhase(reduce ? 0 : secs, v.commuter.offset) : null;
        const own = currentTraffic[i];
        const step = reduce || commuter?.out ? 0 : trafficMoveDistance(own, dt * v.speed, roadTime, currentTraffic, pedestrians);
        const advance=trafficAdvance(v.velocity??0,v.speed,dt,step);
        v.velocity=advance.speed;
        v.distance += advance.distance;
        const q = trafficPose(v), len = Math.hypot(q.dx, q.dz) || 1;
        v.obj.position.set(q.x, .02, q.z);
        own.x = q.x; own.y = q.z; own.heading = Math.atan2(q.dz, q.dx);
        if (v.commuter && commuter) {
          const driver = v.commuter.body;
          const kerb = .65 + commuter.stroll * .65;
          const x = q.x + q.dz / len * kerb, z = q.z - q.dx / len * kerb;
          driver.root.visible = commuter.out && !blocked(map, x * TILE, z * TILE);
          driver.root.position.set(x, .12, z);
          driver.root.rotation.y = Math.atan2(q.dz, -q.dx) + (commuter.stroll > 0 && !commuter.walking ? Math.PI / 2 : 0);
          setWalking(driver, commuter.walking && !reduce);
        }
        v.obj.rotation.y = Math.atan2(-q.dz, q.dx);
        const horiz = Math.abs(q.dx) > Math.abs(q.dz);
        const long = (v.obj.userData.coach ? COACH_LENGTH : v.obj.userData.label ? BUS_LENGTH : CAR_LENGTH) * TILE;
        const wide = (v.obj.userData.coach ? COACH_WIDTH : v.obj.userData.label ? BUS_WIDTH : CAR_WIDTH) * TILE;
        TRAFFIC_BOXES[ti++] = { x: q.x * TILE, y: q.z * TILE, hw: (horiz ? long : wide) / 2, hh: (horiz ? wide : long) / 2, dx: Math.sign(q.dx), dy: Math.sign(q.dz), speed: dt ? step * TILE / dt : 0 };
      }
      NPC_SPOTS.length = 0;
      const onlineCount = seen.size;
      if (crowd) {
        const held = (globalThis as { __kairosHeld?: number }).__kairosHeld ?? -1; crowd.hold(held);
        if (!reduce || crowd.time < 0.1) crowd.step(reduce ? 0.02 : dt, [me, ...others.values()].map((b) => ({ x: b.root.position.x, z: b.root.position.z })));
        const shown = Math.max(10, residentLimit - onlineCount); npcs.forEach((n, i) => {
          const p = crowd.people[i], b = n.body, on = i < shown && p.visible; b.root.visible = on; NPC_SPOTS.push(on ? { x: p.x * TILE, y: p.z * TILE } : { x: -9999, y: -9999 }); if (!on) { n.speech.visible = false; crowdPose[i] = ""; return; }
          b.root.position.set(p.x, p.seated ? 0.2 : 0, p.z); b.root.rotation.y = p.h; if (n.downUntil > now) { n.speech.visible = false; return; }
          const pose = p.moving ? "walk" : p.pose; if (pose !== crowdPose[i] && b.char) { crowdPose[i] = pose; b.walking = p.moving; b.char.play(pose); }
          hold(b, p.moving ? null : p.prop); const quiet = crowdSays.some((q) => q.id === i); n.speech.visible = p.speaking && !p.moving && !quiet; if (n.speech.visible) { n.speech.material.map = speechTextures?.[Math.floor(now / 300) % 3] ?? null; n.speech.position.y = 1.85 + Math.sin(secs * 5 + i) * 0.035; sizeSpeech(n.speech, camera); }
        });
        // The nearest few you could overhear speak in words; the rest just show that they are talking.
        const near = crowd.people.filter((p) => p.say && p.visible && p.id < shown && p.id !== held).map((p) => ({ p, d: Math.hypot(p.x - me.root.position.x, p.z - me.root.position.z) })).filter((q) => q.d < 7.5).sort((a, b) => a.d - b.d).slice(0, crowdSays.length);
        for (const slot of crowdSays) if (!near.some((q) => q.p.id === slot.id)) { slot.el?.remove(); slot.el = null; slot.id = -1; }
        for (const { p } of near) { let slot = crowdSays.find((q) => q.id === p.id); if (!slot) { slot = crowdSays.find((q) => q.id < 0); if (!slot) continue; slot.id = p.id; slot.el = makeNameplate(personaFor(p.id).name, null); el.appendChild(slot.el); } const at = projectedPoint.set(p.x, p.seated ? 1.45 : 1.62, p.z).project(camera), box = el.getBoundingClientRect(), x = (at.x + 1) * box.width / 2, y = (1 - at.y) * box.height / 2; slot.el!.style.left = `${x}px`; slot.el!.style.top = `${y}px`; slot.el!.style.visibility = at.z < 1 && x > 40 && x < box.width - 40 && y > 90 ? "visible" : "hidden"; updateNameplateSpeech(slot.el!, { text: p.say!.text, until: Date.now() + 500 }); }
      } else npcs.forEach((n, i) => {
        if (n.body.root.visible) NPC_SPOTS.push({ x: n.body.root.position.x * TILE, y: n.body.root.position.z * TILE });
        const pose = residentPose(n.path, reduce ? 0 : secs, n.offset);
        n.body.root.visible = i < Math.max(4, residentLimit - onlineCount);
        if (!n.body.root.visible) { n.speech.visible = false; return; }
        if (n.downUntil > now) return; // knocked down: they stay where they fell

        // Local crowd AI: greet a nearby player at a natural pause, face them,
        // and then return to the resident's route. It is deterministic and runs
        // in the existing frame loop, so it adds no network or model latency.
        if (n.greetUntil > now) {
          n.body.root.position.copy(n.greetingPoint);
          let target = me.root.position;
          let closest = n.body.root.position.distanceToSquared(target);
          for (const player of others.values()) {
            const distance = n.body.root.position.distanceToSquared(player.root.position);
            if (distance < closest) { closest = distance; target = player.root.position; }
          }
          n.body.root.rotation.y = Math.atan2(target.x - n.greetingPoint.x, target.z - n.greetingPoint.z);
          n.speech.visible = true;
          const frame = Math.floor(now / 300) % 3;
          n.speech.material.map = speechTextures?.[frame] ?? null;
          n.speech.position.y = 1.85 + Math.sin(secs * 5 + i) * 0.035; sizeSpeech(n.speech, camera);
          setWalking(n.body, false);
          if (!n.greeting) { n.greeting = true; n.body.char?.play("emote-yes"); }
          return;
        }
        if (n.greeting) {
          n.greeting = false;
          n.body.char?.play(townMove(i, secs));
        }
        n.speech.visible = false;
        n.body.root.position.set(pose.x, 0, pose.z);
        n.body.root.rotation.y = pose.angle;
        setWalking(n.body, pose.walking && !reduce);
        if (n.talkUntil > now) {
          n.body.root.position.copy(n.talkPoint);
          n.body.root.rotation.y = Math.atan2(n.talkTarget.x - n.talkPoint.x, n.talkTarget.z - n.talkPoint.z);
          n.speech.visible = true;
          const frame = Math.floor(now / 300) % 3;
          n.speech.material.map = speechTextures?.[frame] ?? null;
          n.speech.position.y = 1.85 + Math.sin(secs * 5 + i) * 0.035; sizeSpeech(n.speech, camera);
          setWalking(n.body, false);
          const gesture = Math.floor(now / 1150 + i) % 3 === 0;
          if (gesture !== n.talkingAnimation) {
            n.talkingAnimation = gesture;
            n.body.char?.play(gesture ? "emote-yes" : "idle");
          }
          return;
        } else if (n.talkingAnimation) {
          n.talkingAnimation = false;
          n.body.char?.play("idle");
        }
        if (!pose.walking && now >= n.nextConversation) {
          const partnerIndex = npcs.findIndex((other, otherIndex) => otherIndex > i && other.body.root.visible && other.talkUntil <= now && other.greetUntil <= now && other.body.root.position.distanceToSquared(n.body.root.position) < 5.2 * 5.2);
          if (partnerIndex >= 0) {
            const partner = npcs[partnerIndex];
            const duration = 3_200 + ((i * 337 + partnerIndex * 131) % 2_600);
            n.talkPoint.copy(n.body.root.position); n.talkTarget.copy(partner.body.root.position);
            partner.talkPoint.copy(partner.body.root.position); partner.talkTarget.copy(n.body.root.position);
            n.talkUntil = partner.talkUntil = now + duration;
            n.nextConversation = partner.nextConversation = now + 18_000 + ((i * 941 + partnerIndex * 283) % 16_000);
            n.body.root.position.copy(n.talkPoint); partner.body.root.position.copy(partner.talkPoint);
          } else n.nextConversation = now + 3_000 + ((i * 271) % 3_500);
        }
        if (!pose.walking && now >= n.nextGreeting) {
          let target = me.root.position;
          let closest = n.body.root.position.distanceToSquared(target);
          for (const player of others.values()) {
            const distance = n.body.root.position.distanceToSquared(player.root.position);
            if (distance < closest) { closest = distance; target = player.root.position; }
          }
          if (closest < 3.8 * 3.8) {
            n.greetingPoint.copy(n.body.root.position);
            n.greetUntil = now + 1_700;
            n.nextGreeting = now + 18_000 + ((i * 421) % 12_000);
            n.greeting = false;
          } else {
            n.nextGreeting = now + 4_000;
          }
        }
      });
      // A lucky block in the world: a wrapped box that bobs and turns; punch it to mine.
      {
        const L = (globalThis as { __kairosLucky?: { current: { url: string; colour?: string; x: number; z: number } | null } }).__kairosLucky?.current ?? null;
        if (L && (!luckyMesh || luckyMesh.userData.url !== L.url)) {
          if (luckyMesh) world.remove(luckyMesh);
          luckyMesh = prop(world, "blessing-box", L.x, L.z, { tint: L.colour ?? "#f2c230", ready: (o) => bendAll(o) });
          luckyMesh.userData.url = L.url;
        }
        if (!L && luckyMesh) { world.remove(luckyMesh); luckyMesh = null; }
        if (L && luckyMesh) {
          luckyMesh.position.set(L.x, 0.3 + Math.sin(secs * 2.2) * 0.12, L.z);
          luckyMesh.rotation.y = secs * 0.9;
          if (CAMERA_VIEW.punchAt !== lastPunch && Math.hypot(me.root.position.x - L.x, me.root.position.z - L.z) < 2.2) window.dispatchEvent(new Event("kairos-lucky-mine"));
        }
      }
      // Fighting: a punch (F) or a shove (G) lands on whoever is right in front of you.
      // They stagger or go down, and the world reacts (see world-app's assault handler).
      {
        const punched = CAMERA_VIEW.punchAt !== lastPunch, pushed = (CAMERA_VIEW.pushAt ?? 0) !== lastPush;
        if (punched || pushed) {
          lastPunch = CAMERA_VIEW.punchAt; lastPush = CAMERA_VIEW.pushAt ?? 0;
          const fx = Math.sin(me.root.rotation.y), fz = Math.cos(me.root.rotation.y);
          let target: typeof npcs[number] | null = null, best = 1.9;
          for (const n of npcs) {
            if (!n.body.root.visible) continue;
            const dx = n.body.root.position.x - me.root.position.x, dz = n.body.root.position.z - me.root.position.z, d = Math.hypot(dx, dz);
            if (d < best && (dx * fx + dz * fz) / Math.max(d, 1e-3) > 0.2) { best = d; target = n; }
          }
          if (target) {
            const power = punched ? 1.1 : 0.7;
            const at = target.body.root.position;
            const kx = fx * power, kz = fz * power;
            if (!blocked(map, (at.x + kx) * TILE, (at.z + kz) * TILE)) target.shove.set(kx * 0.35, 0, kz * 0.35);
            target.bumpedAt = now;
            target.body.root.rotation.y = Math.atan2(-fx, -fz);
            if (punched && Math.random() < 0.45) { target.downUntil = now + 2600; crowd?.fall(target.index, 2.6); if (crowd) crowdPose[target.index] = "die"; target.body.char?.play("die"); }
            else target.body.char?.react?.("bump");
            window.dispatchEvent(new CustomEvent("kairos-assault", { detail: { index: target.index, officer: target.officer, kind: punched ? "punch" : "push", down: target.downUntil > now } }));
          }
        }
        for (const n of npcs) if (n.downUntil && now > n.downUntil) { n.downUntil = 0; n.body.char?.play("idle"); }
      }
      // Body collisions: people don't pass through each other. A shoulder bump
      // pushes the resident aside (never into a wall), both bodies react, and the
      // push fades over a second or two as they settle back onto their route.
      {
        const R = 0.72, decay = Math.exp(-dt * 2.2);
        const near = npcs.filter((n) => n.body.root.visible && n.body.root.position.distanceToSquared(me.root.position) < 8 * 8);
        const tryPush = (n: typeof npcs[number], x: number, z: number) => {
          const at = n.body.root.position;
          if (blocked(map, (at.x + x) * TILE, (at.z + z) * TILE)) return;
          at.x += x; at.z += z; if (crowd) { crowd.nudge(n.index, x, z); return; } n.shove.x += x; n.shove.z += z;
        };
        for (const n of near) {
          if (crowd?.people[n.index].seated) continue;
          n.body.root.position.add(n.shove);
          n.shove.multiplyScalar(decay);
          for (const other of [me, ...others.values()]) {
            const dx = n.body.root.position.x - other.root.position.x, dz = n.body.root.position.z - other.root.position.z;
            const d = Math.hypot(dx, dz);
            if (d >= R || d < 1e-4) continue;
            tryPush(n, (dx / d) * (R - d), (dz / d) * (R - d));
            if (now - n.bumpedAt > 1_400) {
              n.bumpedAt = now;
              n.body.char?.react?.("bump");
              other.char?.react?.("bump");
              n.body.root.rotation.y = Math.atan2(-dx, -dz); // turn to see who bumped them
            }
          }
        }
        if (!crowd) for (let a = 0; a < near.length; a++) for (let b = a + 1; b < near.length; b++) {
          const A = near[a].body.root.position, B = near[b].body.root.position;
          const dx = B.x - A.x, dz = B.z - A.z, d = Math.hypot(dx, dz);
          if (d >= R * 0.85 || d < 1e-4) continue;
          const push = (R * 0.85 - d) / 2;
          tryPush(near[b], (dx / d) * push, (dz / d) * push);
          tryPush(near[a], (-dx / d) * push, (-dz / d) * push);
          if (now - near[a].bumpedAt > 4_000 && now - near[b].bumpedAt > 4_000) { near[a].bumpedAt = near[b].bumpedAt = now; near[a].body.char?.react?.("nod"); near[b].body.char?.react?.("nod"); }
        }
      }
      crossingNpcs.forEach((n, i) => {
        const pose = crossingWalkers[i];
        n.body.root.position.set(pose.x, .12, pose.y);
        n.body.root.rotation.y = Math.PI / 2 - pose.heading;
        setWalking(n.body, pose.walking && !reduce);
        NPC_SPOTS.push({ x: pose.x * TILE, y: pose.y * TILE });
      });
      for (const [i, c] of cyclists.entries()) {
        const own = currentTraffic[traffic.length + i];
        const step = reduce ? 0 : trafficMoveDistance(own, dt * 1.8, roadTime, currentTraffic, pedestrians);
        c.distance += step;
        c.moving = step > .0001;
        const q = cyclistPose(c);
        own.x = q.x; own.y = q.z; own.heading = Math.atan2(q.dz, q.dx);
        c.bike.position.set(q.x, .12, q.z);
        c.bike.rotation.y = Math.atan2(-q.dz, q.dx);
        c.body.root.position.set(q.x, .42, q.z);
        c.body.root.rotation.y = Math.atan2(q.dx, q.dz);
        const horizontal = Math.abs(q.dx) > Math.abs(q.dz);
        TRAFFIC_BOXES[ti++] = { x: q.x * TILE, y: q.z * TILE, hw: (horizontal ? bicycleLength : bicycleWidth) * TILE / 2, hh: (horizontal ? bicycleWidth : bicycleLength) * TILE / 2, dx: Math.sign(q.dx), dy: Math.sign(q.dz), speed: dt ? step * TILE / dt : 0 };
      }
      TRAFFIC_BOXES.length = ti;

      updateCrash(now);
      updateDelivery(now);
      storyScene?.update(secs, { x: me.root.position.x, z: me.root.position.z }, STORY_FOUND.found);
      for (const m of biomeMovers) m(secs);
      for (const g of portalGates) {
        (g.swirl.material as THREE.ShaderMaterial).uniforms.uTime.value = secs;
        (g.pool.material as THREE.MeshBasicMaterial).opacity = 0.22 + Math.sin(secs * 2.2) * 0.08;
        for (let i = 0; i < g.seed.length; i++) {
          // Motes drift out of the portal towards you and rise, then start again.
          g.pos[i * 3 + 2] += dt * (0.5 + g.seed[i] * 0.7); g.pos[i * 3 + 1] += dt * (0.25 + g.seed[i] * 0.3); g.pos[i * 3] += Math.sin(secs * 2 + g.seed[i] * 9) * dt * 0.2;
          if (g.pos[i * 3 + 2] > 2.6 || g.pos[i * 3 + 1] > 3.4) { g.pos[i * 3] = (Math.random() - 0.5) * 1.8; g.pos[i * 3 + 1] = 0.3 + Math.random() * 2.3; g.pos[i * 3 + 2] = 0.05; }
        }
        g.motes.geometry.attributes.position.needsUpdate = true;
      }
      if (Math.floor(secs * 2) !== Math.floor((secs - dt) * 2)) syncFamily();
      const meX = PLAYER.x / TILE, meZ = PLAYER.y / TILE;
      let nearest: FamilyBody | null = null, nearestD = 2.4;
      const nowMs = performance.now();
      // Every so often someone in your family comes over to talk.
      if (family.length && nowMs > nextFamilyApproach && !LIFE_WORLD.approach) {
        nextFamilyApproach = nowMs + 40000 + Math.random() * 40000;
        const f = family[Math.floor(Math.random() * family.length)];
        if (Math.hypot(f.b.root.position.x - meX, f.b.root.position.z - meZ) < 14) f.walkTo = { x: meX, z: meZ };
      }
      for (const f of family) {
        let nx: number, nz: number, moving: boolean;
        if (f.walkTo) {
          f.walkTo = { x: meX, z: meZ };
          const dx = meX - f.b.root.position.x, dz = meZ - f.b.root.position.z, d = Math.hypot(dx, dz);
          if (d < 1.3) { f.walkTo = null; LIFE_WORLD.approach = f.m; f.x = f.b.root.position.x; f.z = f.b.root.position.z; nx = f.x; nz = f.z; moving = false; f.b.root.rotation.y = Math.atan2(dx, dz); }
          else { nx = f.b.root.position.x + (dx / d) * dt * 1.6; nz = f.b.root.position.z + (dz / d) * dt * 1.6; moving = true; f.b.root.rotation.y = Math.atan2(dx, dz); }
        } else {
          // Outdoors they keep up with you: if you walk off, they follow and gather near you.
          if (familyOut) {
            const fx = meX - f.x, fz = meZ - f.z, fd = Math.hypot(fx, fz);
            if (fd > 6) { const k = Math.min(1, dt * 1.4 / fd * (fd - 3.5)); f.x += fx * k; f.z += fz * k; }
          }
          // Family pottering about: a few steps, a pause, a turn.
          const t = secs * 0.4 + f.phase, step = Math.sin(t) * 0.6;
          nx = f.x + step; nz = f.z + Math.cos(t * 0.7) * 0.3;
          moving = Math.abs(Math.cos(t)) > 0.35;
          const dMe = Math.hypot(meX - nx, meZ - nz);
          if (dMe < 2.4) { moving = false; nx = f.b.root.position.x; nz = f.b.root.position.z; f.b.root.rotation.y = Math.atan2(meX - nx, meZ - nz); }
          else if (moving) f.b.root.rotation.y = Math.atan2(nx - f.b.root.position.x, nz - f.b.root.position.z);
        }
        f.b.root.position.set(nx, 0, nz);
        setWalking(f.b, moving);
        const d = Math.hypot(meX - nx, meZ - nz);
        if (d < nearestD) { nearestD = d; nearest = f; }
        // They chat among themselves (and to you).
        if (nowMs > f.nextSay) {
          const rel = f.m.relation === "parent" ? (f.m.sex === "female" ? "mother" : "father") : f.m.relation;
          const pool = FAMILY_CHAT[rel] ?? ["Alright?"];
          f.bubble.textContent = pool[Math.floor(Math.random() * pool.length)];
          f.sayUntil = nowMs + 3200; f.nextSay = nowMs + 9000 + Math.random() * 12000;
          if (f.b.char && Math.random() < 0.6) f.b.char.play(["wave", "laugh", "love", "leap", "shrug"][Math.floor(Math.random() * 5)]);
        }
        const lp = projectedPoint.set(nx, 1.5, nz).project(camera);
        const lx = (lp.x + 1) * viewportWidth / 2, ly = (1 - lp.y) * viewportHeight / 2;
        const onScreen = lp.z < 1 && lx > 0 && lx < viewportWidth && ly > 0 && ly < viewportHeight && !overview;
        f.label.style.left = `${lx}px`; f.label.style.top = `${ly}px`;
        f.label.style.visibility = onScreen ? "visible" : "hidden";
        f.bubble.style.left = `${lx}px`; f.bubble.style.top = `${ly - 30}px`;
        f.bubble.style.visibility = onScreen && nowMs < f.sayUntil ? "visible" : "hidden";
      }
      LIFE_WORLD.near = nearest ? nearest.m : null;
      if (airliner) {
        // Every 70 s: wait at the gate, taxi to the runway, roll and climb away, then a new jet arrives.
        const t = (now / 1000) % 70;
        if (t < 40) { airliner.position.copy(airlinerHome); airliner.rotation.z = 0; }
        else { const r = t - 40, roll = r * r * 0.32; airliner.position.set(airlinerHome.x + roll, Math.max(0, (r - 14) * 1.6), airlinerHome.z); airliner.rotation.z = r > 14 ? Math.min(0.18, (r - 14) * 0.03) : 0; }
      }
      if (flyers.length) {
        for (const b of flyers) b.char?.play("sit");
        // Climb through the clouds after take-off and drop back through them to land.
        const alt = flightAltitude(Date.now());
        clouds.position.y = 5 - alt * 5;
        for (const c of clouds.children) { c.position.x += dt * (4 + alt * 8); if (c.position.x > 44) c.position.x -= 64; }
        camera.position.y += Math.sin(now / 90) * 0.01 * (1 - alt);
      }
      if (ferryBoat) { ferryBoat.position.y = -1.0 + Math.sin(now / 900) * 0.06; ferryBoat.rotation.z = Math.sin(now / 1300) * 0.02; }
      tickInmates(dt);
      if (trainingPad) { trainingPad.rotation.y += dt * 0.8; (trainingPad.material as THREE.MeshBasicMaterial).opacity = 0.35 + Math.sin(secs * 3) * 0.2; }
      if (congregation.length) {
        // Seated, with some praying and, during the service, hands raised in worship.
        congregation.forEach((b, i) => { const turn = (Math.floor(now / 7000) + i) % 11; b.char?.play(turn === 0 || (CHURCH_SCREEN.active && i % 5 === 0) ? "sit-worship" : turn === 4 ? "pray" : "sit"); });
        if (churchScreen && churchScreen.version !== CHURCH_SCREEN.version) drawChurchScreen();
        if (preacher?.char) preacher.char.play(CHURCH_SCREEN.active ? (["talk", "point", "talk", "worship", "talk", "wave"] as const)[Math.floor(now / 3200) % 6] : "idle");
      }
      if (trainRiders.length) {
        const tx = stationTrain!.position.x;
        for (const b of trainRiders) {
          const x = tx + b.root.position.x;
          b.root.visible = x > 1.8 && x < map.cols - 1.8;
          b.char?.play("sit");
        }
      }
      if (carriage) {
        carriage.update(now);
        const jolt = carriage.bump();
        for (const b of seated) { b.char?.play("sit"); b.root.position.y = 0.16 + jolt; }
        for (const b of standers) b.root.position.y = jolt;
        const lean = THREE.MathUtils.clamp(-carriage.accel() * 0.03, -0.09, 0.09);
        for (const b of standers) b.root.rotation.z += (lean - b.root.rotation.z) * 0.1;
      }
      for (const s of spinners) {
        if (s.userData.train) {
          const train = trainFrame(now - TRAIN_CALL.at, map.cols);
          s.position.x = train.x;
          s.visible = train.visible;
          for (const door of s.children.filter(child => child.userData.slidingDoor)) {
            door.position.x = door.userData.restX + door.userData.direction * train.doorOpen * 0.48;
          }
        } else if (typeof s.userData.update === "function") s.userData.update(reduce ? 0 : secs);
        else s.rotation.z += dt * 0.05;
      }
      const near = nearPortal();
      for (const r of rings) {
        const on = near?.id === r.userData.portal;
        r.scale.setScalar(on ? 1.5 + Math.sin(secs * 6) * 0.08 : 1 + Math.sin(secs * 2 + r.position.x) * 0.06);
      }
      water.position.y = -0.3 + Math.sin(secs * 0.8) * 0.02;
      if(!reduce) river.texture.offset.x=secs*0.002;
      // Animate nearby visible bodies only; distant residents still follow their routes.
      for (const body of bodies) {
        if (!body.char || !body.root.visible) continue;
        const seated = body.root.userData.seated;
        const at = seated ? body.root.getWorldPosition(riderAt) : body.root.position;
        if (body !== me && at.distanceToSquared(me.root.position) >= 28 * 28) continue;
        if (seated) body.char.play("drive");
        body.char.update(dt, reduce);
      }
      const seatRider = (body: Body, cycle: THREE.Group, heading: number, moving: boolean, phase: number) => {
        if (!body.char) return;
        body.char.play("drive");
        // Apply a gentle pedal motion over the seated driving pose after animation updates.
        for (const [name, side] of [["left_leg_upper", 1], ["right_leg_upper", -1]] as const) {
          const leg = body.char.object.getObjectByName(name);
          if (leg && moving) leg.rotateX(Math.sin(phase) * 0.22 * side);
        }
        body.root.rotation.y = heading;
        body.root.position.set(cycle.position.x - Math.sin(heading) * 0.19, 0, cycle.position.z - Math.cos(heading) * 0.19);
        body.root.updateMatrixWorld(true);
        const hip = body.char.object.getObjectByName("pelvis");
        if (hip) body.root.position.y += cycle.position.y + 0.66 - hip.getWorldPosition(new THREE.Vector3()).y;
        cycle.traverse(o => { if (o.userData.bikeWheel) o.rotation.z = moving ? -phase : o.rotation.z; });
      };
      if (rideBike && riding) seatRider(me, rideBike, me.root.rotation.y, p.walking, secs * 8);
      else if (me.char && !getHomeAction?.() && !p.walking && ((globalThis as { __kairosEmote?: { anim: string; until: number } }).__kairosEmote?.until ?? 0) > performance.now()) {
        // Sermon games: your character acts out the choice (pray, worship, read, walk…).
        const anim = (globalThis as { __kairosEmote?: { anim: string } }).__kairosEmote!.anim;
        me.char.play(anim === "walk" ? "walk" : anim === "eat" && SEAT.seat ? "sit-eat" : anim);
        if (SEAT.seat) { me.root.position.set(SEAT.seat.x, 0.18, SEAT.seat.z); me.root.rotation.set(0, SEAT.seat.yaw, 0); }
      }
      else if (me.char && SEAT.seat && !getHomeAction?.()) {
        // Seated in a pew: on the bench, facing the stage, hands as chosen (H).
        me.char.play(SEAT.seat.pose === "worship" ? "sit-worship" : SEAT.seat.pose);
        me.root.position.set(SEAT.seat.x, 0.18, SEAT.seat.z);
        me.root.rotation.set(0, SEAT.seat.yaw, 0);
      }
      else if (me.char && !getHomeAction?.()) me.char.play((p.jumpHeight ?? 0) > 0 ? "jump" : p.walking ? (p as { running?: boolean }).running ? "run" : "walk" : "idle");
      { const d = doing(), shown = d && !p.walking && me.root.visible; hold(me, shown ? d.prop ?? null : null, shown && d.bites ? bites(d.from, d.until, now) : 1); }
      driveCars(dt, reduce); smoke.update(dt, carRef.current && boarding.at < 0 ? carHolder : null, reduce);
      const homeAction = getHomeAction?.();
      playerRing.visible = !overview && !homeAction;
      for (const screen of homeScreens) {
        const watching = homeAction?.animation === "watch" || homeAction?.animation === "play";
        (screen.material as THREE.MeshLambertMaterial).color.set(watching ? ["#5d9ca9", "#92b870", "#bb9169", "#997ab7"][Math.floor(now / 1200) % 4] : "#609ca4");
      }
      homeProps.visible = !!homeAction;
      if (homeAction) {
        const a = homeAction;
        const time = reduce ? 0 : (now - a.started) / 1000;
        const seated = ["sit", "watch", "read", "play", "eat"].includes(a.animation);
        const sleeping = a.animation === "sleep";
        const washing = a.animation === "shower" || a.animation === "wash";
        const seat = a.seat;
        me.char?.play(a.animation === "eat" ? "sit-eat" : a.animation === "read" ? "read" : seated ? "sit" : a.animation === "wash" ? "stir" : "idle"); if (a.animation === "eat") hold(me, "bowl", 1);
        me.root.position.set(a.x + a.w / 2, sleeping ? 1.0 : seated ? 0.3 : 0, a.y + (sleeping ? a.h * 0.45 : washing ? a.h * 0.55 : a.h + 0.25));
        if (a.animation === "sit" || seat) {
          const s = seat ?? a;
          me.root.position.set(s.x + s.w / 2, 0.45, s.y + s.h * 0.65);
        }
        me.root.rotation.set(sleeping ? -Math.PI / 2 : 0, sleeping ? Math.PI / 2 : Math.PI, 0);
        homeProps.position.copy(me.root.position);
        homeProps.rotation.y = Math.PI;
        held.visible = ["read", "play", "water"].includes(a.animation);
        held.position.y = 0.9 + Math.sin(time * 4) * 0.12;
        for (const [i, drop] of droplets.entries()) {
          drop.visible = washing || sleeping || a.animation === "water";
          drop.position.set(Math.sin(i * 2.4) * 0.4, washing ? 2.1 - (time * 1.5 + i * 0.13) % 1.8 : 0.5 + (time * 0.3 + i * 0.1) % 0.8, Math.cos(i * 2.4) * 0.35);
        }
        if (me.char && ["water", "play"].includes(a.animation)) {
          for (const name of ["left_arm_upper", "right_arm_upper"]) {
            const arm = me.char.object.getObjectByName(name);
            if (arm) arm.rotation.x = -0.7 + Math.sin(time * 4) * 0.3;
          }
        }
      }
      for (const c of cyclists) seatRider(c.body, c.bike, c.body.root.rotation.y, c.moving, secs * 8 + c.at * 10);
      dressed(reduce ? 0 : secs, camera); scenery?.update(secs, reduce, { x: PLAYER.x / TILE, z: PLAYER.y / TILE }, crowd?.people.filter((p) => p.task === "door" || !p.visible || p.z < 6.4)); wildlife?.update(secs, { x: PLAYER.x / TILE, z: PLAYER.y / TILE }, reduce);
      presentation.render(dt * 1000);
      raf = requestAnimationFrame(frame);
    };
    // One bad frame must never freeze the game: note it, skip it, and draw the next.
    const frame = (now: number) => { try { oneFrame(now); } catch (error) { stumble("drawing", error); raf = requestAnimationFrame(frame); } };
    raf = requestAnimationFrame(frame);
    // Share repeated geometry instead of expanding every copy into vertex buffers.
    // Spatial batches retain useful frustum culling across the city.
    void Promise.allSettled(jobs).then(propsReady).then(async () => {
      if (disposed) return;
      // Two frames after everything has loaded, the new scene is ready to show.
      requestAnimationFrame(() => requestAnimationFrame(() => { if (!disposed) window.dispatchEvent(new Event(SCENE_READY)); }));
      if(london) disposeArchitecture=finishArchitecture(world,phase);
      // Greater London gets the low-poly black outline look on its buildings and vehicles.
      if (map.id === "greater-london") inkOutline(world);
      world.updateMatrixWorld(true);
      const groups = new Map<string, THREE.Mesh[]>();
      world.traverse((o) => {
        const m = o as THREE.Mesh;
        if(m.isMesh&&m.castShadow)m.customDepthMaterial=CURVED_DEPTH;
        if (!m.isMesh || m === water || m.userData.homeScreen || rings.includes(m) || (m as unknown as THREE.SkinnedMesh).isSkinnedMesh || Array.isArray(m.material)) return;
        let spin = false;
        for (let a: THREE.Object3D | null = m; a; a = a.parent) if (a.userData.spin || a.userData.train) spin = true;
        if (spin || m.name === "tail" || m.name === "head" || (m.name === "glow" && map.story) || (m.geometry.attributes.color && !m.userData.prop)) return;
        // These scenery meshes never move. Keep their baked world transforms
        // instead of rebuilding thousands of matrices on every render.
        m.updateMatrixWorld(true);
        m.matrixAutoUpdate = false;
        m.matrixWorldAutoUpdate = false;
        const position = new THREE.Vector3().setFromMatrixPosition(m.matrixWorld);
        const key = `${m.geometry.uuid}:${m.material.uuid}:${Math.floor(position.x / 16)}:${Math.floor(position.z / 16)}`;
        const list = groups.get(key) ?? [];
        list.push(m);
        groups.set(key, list);
      });
      let batchStart = performance.now();
      for (const meshes of groups.values()) {
        if (disposed) return;
        if (meshes.length > 1) {
          const mesh = new THREE.InstancedMesh(meshes[0].geometry, meshes[0].material, meshes.length);
          meshes.forEach((source, i) => {
            mesh.setMatrixAt(i, source.matrixWorld);
            source.parent?.remove(source);
          });
          mesh.castShadow=meshes[0].castShadow;mesh.receiveShadow=meshes[0].receiveShadow;mesh.customDepthMaterial=CURVED_DEPTH;
          mesh.computeBoundingSphere();
          mesh.matrixAutoUpdate = false;
          mesh.matrixWorldAutoUpdate = false;
          scene.add(mesh);
        }
        if (performance.now() - batchStart > 4) {
          await new Promise<void>((resolve) => setTimeout(resolve, 0));
          batchStart = performance.now();
        }
      }
    });

    return () => {
      cancelAnimationFrame(raf);
      host.current?.removeEventListener("pointerdown", dragDown); window.removeEventListener("pointermove", dragMove); window.removeEventListener("pointerup", dragUp); window.removeEventListener("pointercancel", dragUp);
      disposed = true; dressRef.current = null;
      for (const body of bodies) body.dispose();
      for (const f of family) { f.label.remove(); f.bubble.remove(); }
      LIFE_WORLD.near = null;
      carriage?.dispose();
      if (delivery) { delivery.group.removeFromParent(); delivery.driver.dispose(); }
      storyScene?.dispose();
      for (const vehicle of traffic) if (vehicle.obj.userData.coach) vehicle.obj.userData.dispose();
      TRAFFIC_BOXES.length = 0;
      NPC_SPOTS.length = 0;
      ro.disconnect();
      renderer.domElement.removeEventListener("click", onClick);
      renderer.domElement.removeEventListener("wheel", onWheel);
      renderer.domElement.removeEventListener("webglcontextlost",contextLost);
      crowdSays.forEach((q) => q.el?.remove()); presentation.dispose(); wildlife?.dispose(); scenery?.dispose(); smoke.dispose();
      if (VEIL.take === takeVeil) VEIL.take = null;
      motionPreference.removeEventListener("change",motionChanged);
      sun.shadow.map?.dispose();
      renderer.dispose(); renderer.forceContextLoss(); // Phones allow only a few pictures at once: hand this one back now.
      broadcastTexture.dispose(); broadcastMaterial.dispose();
      precipitationGeometry.dispose(); precipitationMaterial.dispose();
      river.dispose();
      disposeGroundStyle();
      disposeArchitecture();
      mountainMaterials.forEach(material => material.dispose());
      streetscape?.userData.dispose?.();
      for (const spinner of spinners) spinner.userData.dispose?.();
      renderer.forceContextLoss();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (o instanceof THREE.InstancedMesh) o.dispose();
        if (m.isMesh && m.geometry !== BOX) m.geometry.dispose();
      });
      playerLabel.remove();
      for (const other of others.values()) { other.label.remove(); other.dispose(); }
      el.removeChild(renderer.domElement);
    };
    // getMe/getOthers/getPolice/nearPortal/onGround are stable refs from the parent.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, overview, identityKey, quality]);

  // London screens play Kharis Church sermons and rotate church announcements.
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene || map.art !== "london") return;
    const boards = kharisBillboards(bendAll);
    scene.add(boards.group);
    boards.update();
    const timer = setInterval(() => boards.update(), 500);
    return () => {
      clearInterval(timer);
      scene.remove(boards.group);
      boards.dispose();
    };
  }, [map]);

  return <>
    <div ref={host} className="absolute inset-0" aria-label={`${map.name} in 3D`} role="img" />
    {map.story && storyError && <div role="status" className="pointer-events-none absolute inset-x-4 top-20 z-[100003] mx-auto w-fit rounded-xl bg-[#21172c]/95 px-5 py-3 text-sm font-bold text-[#ffdd80]">{storyError}</div>}
    {!overview && <Slot name="tools"><div data-hud="zoom" data-tone="ink" aria-label="Camera zoom" className="absolute right-3 top-[234px] z-[100001] flex items-center gap-1 rounded-full border border-white/20 bg-[#21152e]/95 p-1 text-xs font-black text-white shadow-lg">
      <button type="button" aria-label="Zoom out" disabled={zoom<=.75} onClick={()=>setZoom(value=>Math.max(.75,value-.15))} className="grid size-11 place-items-center rounded-full text-xl hover:bg-white/15 disabled:opacity-30">−</button>
      <button type="button" aria-label="Reset zoom to 165 percent" onClick={()=>setZoom(1.65)} className="min-h-11 min-w-14 rounded-full px-2 tabular-nums hover:bg-white/15">{Math.round(zoom*100)}%</button>
      <button type="button" aria-label="Zoom in" disabled={zoom>=2.4} onClick={()=>setZoom(value=>Math.min(2.4,value+.15))} className="grid size-11 place-items-center rounded-full text-xl hover:bg-white/15 disabled:opacity-30">+</button>
    </div></Slot>}
    {!overview && <Slot name="tools"><button type="button" data-hud="camera-view" aria-label={`Camera view: ${CAMERA_LABEL[view]}. Press V to change.`} onClick={(e) => { CAMERA_VIEW.mode = nextMode(CAMERA_VIEW.mode); window.dispatchEvent(new CustomEvent("kairos-camera-view", { detail: CAMERA_VIEW.mode })); e.currentTarget.blur(); }} className="absolute right-3 top-[290px] z-[100001] min-h-11 rounded-full border border-white/20 bg-[#21152e]/95 px-3 text-xs font-black text-white shadow-lg hover:bg-[#33204a]">View · {CAMERA_LABEL[view]} <span className="opacity-60">V</span></button></Slot>}
    {!overview && INPUT.mode !== "touch" && view === "first" && <p data-hud="camera-hint" className="pointer-events-none absolute bottom-[120px] left-1/2 z-[100001] -translate-x-1/2 rounded-full bg-black/45 px-3 py-1 text-xs font-bold text-white">W/S walk · A/D or drag to turn · F punch · V change view</p>}
    {!overview && map.art === "london" && <CityBroadcast {...news} />}
  </>;
}
