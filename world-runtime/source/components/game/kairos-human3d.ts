"use client";
/**
 * The Kairos human: every person in Kairos World.
 *
 * An original low-poly toy person with a big painted head, sculpted in code
 * (kairos-body.ts), painted in code (kairos-paint.ts), and drawn as one skinned mesh. The walk / run / idle
 * clips come from public/world3d/kairos-human.glb, retimed onto the longer
 * limbs; everything else is posed here.
 */
import { bodyForAge } from "@/game/core/kairos-life";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { type Avatar, look } from "@/game/core/cosmetics";
import { outfitColours } from "@/game/core/outfits";
import { normalizeAvatar } from "../../../../public/avatar.mjs";
import { BODY_HEIGHT, BONES, JOINT, buildSkeleton, sculptExpressions, sculptPerson, type PersonSpec } from "./kairos-body";
import { personTexture } from "./kairos-paint";
import { personFx } from "./person-fx3d";
import { EMITS, idle as idling, isMove, move as moving, spring, stride, type Motion } from "@/game/core/toy-motion";
import { PACK, personSpec, sampleSkin } from "./person-spec";

export interface Character3D {
  object: THREE.Group;
  /** A short full-body reaction layered over whatever the body is doing. */
  react?: (kind: "bump" | "land" | "nod") => void;
  /** Moves the mouth while a line is being spoken, whatever the body is doing. */
  speak?: (on: boolean) => void;
  mixer: THREE.AnimationMixer;
  play: (clip: string) => void;
  update: (dt: number, reducedMotion?: boolean) => void;
  dispose: () => void;
}

/** The clips were made for a rig with its hips at 0.5625; ours stand at 0.93. */
const CLIP_HIP = 0.5625;
function fitClip(clip: THREE.AnimationClip) {
  const known = new Set<string>(BONES), k = clip.name === "death" ? JOINT.pelvis[1] / CLIP_HIP : 1.15;
  const tracks = clip.tracks.filter((t) => { const [node, prop] = t.name.split("."); return known.has(node) && prop !== "scale" && (prop === "quaternion" || node === "pelvis"); }).map((t) => {
    if (!t.name.endsWith(".position")) return t;
    const c = t.clone(); for (let i = 0; i < c.values.length; i += 3) { c.values[i] *= k; c.values[i + 1] = JOINT.pelvis[1] + (c.values[i + 1] - CLIP_HIP) * k; c.values[i + 2] *= k; }
    return c;
  });
  return new THREE.AnimationClip(clip.name, clip.duration, tracks);
}
let asset: Promise<THREE.AnimationClip[]> | null = null;
const load = () =>
  asset ??
  (asset = new GLTFLoader()
    .loadAsync("/world3d/kairos-human.glb?v=blocky-1")
    .then((g) => g.animations.map(fitClip))
    .catch((error) => {
      asset = null;
      throw error;
    }));

import { skinLook, skinCanvas } from "./skin-look";
export { skinLook };

const CLIP: Record<string, string> = { die: "death", tased: "hit_take", idle: "idle", walk: "walk", run: "run", sprint: "run", cycle: "walk", jump: "jump", punch: "punch_basic", hit: "hit_take", death: "death", dead: "death" };

/** Work out how somebody should be sculpted from any avatar the game passes. */
export async function specFor(input: Avatar): Promise<{ spec: PersonSpec; body: ReturnType<typeof bodyForAge> }> {
  const s = skinLook(input);
  const lifeAge = (input as Avatar & { lifeAge?: number }).lifeAge;
  const body = bodyForAge(typeof lifeAge === "number" ? lifeAge : null);
  let sampled: Partial<PersonSpec> = {};
  if (s.skin64?.startsWith("data:")) {
    // A picture somebody uploaded: keep its colours, on a natural body.
    const c = await skinCanvas(s, 0), d = c.getContext("2d", { willReadFrequently: true })!.getImageData(0, 0, 64, 64).data;
    sampled = sampleSkin((x, y) => { const i = (y * 64 + x) * 4; return [d[i], d[i + 1], d[i + 2], d[i + 3]]; });
  }
  return { spec: personSpec(s, body.grey, sampled), body };
}

export async function buildCharacter(input: Avatar, height = 1.15, _logo: string | null = null, style: "avatar" | "felt" = "avatar", costume?: Partial<PersonSpec>): Promise<Character3D> {
  const [animations, made] = await Promise.all([load(), specFor(input)]);
  const ageBody = made.body, spec: PersonSpec = costume ? { ...made.spec, ...costume } : made.spec;
  const geometry = sculptPerson(spec, style === "felt" ? 0 : 1);
  const painted = personTexture(spec, style === "felt" ? 256 : height > 1.5 ? 512 : 384);
  const base = new THREE.MeshStandardMaterial({ map: painted.texture, flatShading: true, vertexColors: true, roughness: 0.88, metalness: 0, side: THREE.DoubleSide });

  const bones = buildSkeleton();
  const model = new THREE.Group(); model.name = "Kairos body"; model.add(bones[0]);
  const mesh = new THREE.SkinnedMesh(geometry, base); mesh.name = "person"; model.add(mesh);
  mesh.castShadow = mesh.receiveShadow = true;
  model.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones); mesh.bind(skeleton);
  // A fixed, generous bound: poses never leave it, so nobody is culled mid-wave.
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.5);
  mesh.boundingBox = new THREE.Box3(new THREE.Vector3(-0.8, -0.2, -0.8), new THREE.Vector3(0.8, 2.2, 0.8));

  // The rig faces -Z; the game faces +Z. Scale to the requested height and age.
  const holder = new THREE.Group();
  holder.name = "Kairos human"; holder.userData.characterModel = "kairos-human";
  const pivot = new THREE.Group(); pivot.rotation.y = Math.PI; pivot.add(model); holder.add(pivot);
  const k = (height / BODY_HEIGHT) * ageBody.height * (spec.frame === "fem" ? 0.97 : 1);
  model.scale.setScalar(k);
  const node = (n: string) => bones[BONES.indexOf(n as (typeof BONES)[number])] ?? null;
  const head = node("head"), chest = node("chest"), neck = node("neck");
  if (head) head.scale.setScalar(ageBody.head * (spec.build === "giant" ? 0.8 : 1));

  // Eyelids for blinking and a mouth for talking, on the head; drawn only when needed.
  const face = sculptExpressions(spec);
  const lids = new THREE.Mesh(face.lids, base), mouth = new THREE.Mesh(face.mouth, base);
  lids.name = "eyelids"; mouth.name = "mouth"; lids.visible = mouth.visible = false; head!.add(lids, mouth);

  const mixer = new THREE.AnimationMixer(model);
  const actions = new Map(animations.map((c) => [c.name, mixer.clipAction(c)]));
  for (const a of ["punch_basic", "hit_take", "death", "jump"]) { const act = actions.get(a); if (act) { act.setLoop(a === "death" ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); act.clampWhenFinished = a === "death"; } }
  const fx = personFx(holder, height * ageBody.height, style === "felt" ? 5 : 12);
  // What the body did last frame: how fast it travels and turns decides the lean, the dust and the stride.
  const seedOf = [...(spec.skin + spec.top + spec.hair)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 997, 3) / 97, was = new THREE.Vector3(), now3 = new THREE.Vector3(); let speed = 0, turnRate = 0, heading = NaN, since = 0, stepAt = 0, floatAt = 0;
  let speaking = false;
  let mode = "idle", current: THREE.AnimationAction | null = null, time = 0, dead = false;
  let reaction = { kind: "", at: -10 };
  const fade = (name: string, d = 0.22) => {
    const next = actions.get(name) ?? actions.get("idle")!;
    if (next === current) return;
    next.reset().setEffectiveWeight(1).fadeIn(d).play();
    current?.fadeOut(d);
    current = next;
  };
  fade("idle", 0); let hadFrame = false;

  // Procedural poses layered on the clips for things the rig has no clip for.
  const arm = { r: node("right_arm_upper"), l: node("left_arm_upper"), rl: node("right_arm_lower"), ll: node("left_arm_lower") };
  const leg = { r: node("right_leg_upper"), l: node("left_leg_upper"), rl: node("right_leg_lower"), ll: node("left_leg_lower") };
  const q = new THREE.Quaternion(), e = new THREE.Euler();
  // Clips don't key every joint, so each frame starts from the rest pose:
  // otherwise the layered poses would add up frame after frame (a spinning head).
  const feet = [node("right_foot"), node("left_foot")];
  const posed = [head, neck, chest, ...feet, arm.r, arm.l, arm.rl, arm.ll, leg.r, leg.l, leg.rl, leg.ll].filter((o): o is THREE.Object3D => !!o);
  const rest = new Map(posed.map((o) => [o, o.quaternion.clone()]));
  // Poses are written as if facing you (+Z): negative x swings a limb forward. The rig faces -Z, so x flips here.
  const turn = (o: THREE.Object3D | null, x: number, y = 0, z = 0) => { if (!o) return; q.setFromEuler(e.set(-x, y, z)); o.quaternion.multiply(q); };

  const still = new THREE.Quaternion(), aim = new THREE.Vector3(); let hold = 0, ease = 0, last: Motion = idling(0, 0);
  let nextBlink = 1 + Math.random() * 3, sink = 0;
  /** Sitting: thighs forward, shins down, feet flat. */
  const seatLegs = () => { turn(leg.r, -1.45); turn(leg.l, -1.45); turn(leg.rl, 1.48); turn(leg.ll, 1.48); };
  // Seats, saddles and car floors across the game expect the hips at this height.
  const hipDrop = JOINT.left_leg_upper[1] * k - 0.2687 * height * ageBody.height;

  return {
    object: holder,
    mixer,
    play(name) {
      if (name === mode) return;
      if (mode === "jump" && name !== "jump") { reaction = { kind: "land", at: time }; if (hadFrame) fx.land(); }
      mode = name; since = 0; floatAt = 0.15; if (hadFrame && name === "spin") fx.burst("star", 5);
      fade(CLIP[name] ?? "idle");
    },
    speak(on) { speaking = on; },
    react(kind) {
      if (time - reaction.at < 0.4 && reaction.kind === kind) return;
      reaction = { kind, at: time };
      if (kind === "bump") { fx.burst("star", 4); const hit = actions.get("hit_take"); if (hit) { hit.reset().setLoop(THREE.LoopOnce, 1).setEffectiveWeight(1).fadeIn(0.08).play(); setTimeout(() => hit.fadeOut(0.25), 450); } }
    },
    update(dt, reduced = false) {
      if (dead) return;
      dt = Math.min(0.1, Math.max(0, dt));
      time += dt;
      for (const [o, r] of rest) o.quaternion.copy(r);
      mixer.update(reduced ? 0 : dt);
      // Layer the poses the clips don't cover, easing the limbs off the idle clip first.
      const own = /wave|cheer|celebrate|dance|clap|spin|bow|love|laugh|point|salute|shrug|sway|shuffle|leap|sling|throw|give|cry|angry|sad|phone|eat|hug|shove|stagger|roar|carry|topple|reach|type|taunt|dread|topple|drink|open|pickup|highfive|fish|stir|strum|paint|plant|fix|lift|jog|swim|yawn|sweep|think|read|pray|worship|^sit|drive|cuffed/.test(mode);
      hold = reduced ? (own ? 1 : 0) : hold + ((own ? 1 : 0) - hold) * (1 - Math.exp(-dt * 14));
      if (hold > 0.01) for (const o of [arm.r, arm.l, arm.rl, arm.ll, leg.r, leg.l, leg.rl, leg.ll]) o?.quaternion.slerp(still, hold);
      since += dt;
      const seatedDo = /^sit-(eat|drink|phone|type|strum)$/.test(mode), base = seatedDo ? mode.slice(4) : mode, moved: Motion | null = isMove(base) ? moving(base === "celebrate" ? "cheer" : base, reduced ? 0.6 : since) : null; if (seatedDo) seatLegs();
      if (moved) { /* applied below with everything else */ }
      else if (/emote-yes|talk|greet/.test(mode)) { turn(arm.r, -0.5 + Math.sin(time * 4) * 0.2); turn(arm.rl, -0.8); if (head) turn(head, Math.sin(time * 5) * 0.08); }
      else if (mode === "think") { turn(arm.r, -0.75, 0, -0.32); turn(arm.rl, -2.05); turn(arm.l, 0, 0, -0.05); if (head) turn(head, 0.08, 0, 0.08); }
      else if (mode === "read") { turn(arm.r, -0.6, 0, -0.1); turn(arm.l, -0.6, 0, 0.1); turn(arm.rl, -1.35, 0, -0.3); turn(arm.ll, -1.35, 0, 0.3); if (head) turn(head, 0.28); }
      else if (mode === "pray") { turn(leg.r, 0.02); turn(leg.l, 0.02); turn(leg.rl, 1.5); turn(leg.ll, 1.5); for (const f of feet) turn(f, 0.9); turn(arm.r, -0.5, 0, -0.16); turn(arm.l, -0.5, 0, 0.16); turn(arm.rl, -1.7, 0, -0.5); turn(arm.ll, -1.7, 0, 0.5); if (head) turn(head, 0.35); }
      else if (mode === "worship" || mode === "sit-worship") { if (mode === "sit-worship") { seatLegs(); } const sway = reduced ? 0 : Math.sin(time * 1.6) * 0.08; turn(arm.r, -0.35, 0, 2.5 + sway); turn(arm.l, -0.35, 0, -2.5 + sway); turn(arm.rl, 0, 0, 0.3); turn(arm.ll, 0, 0, -0.3); if (head) turn(head, -0.2); }
      else if (mode === "sit") { seatLegs(); turn(arm.r, -0.42, 0, 0.04); turn(arm.l, -0.42, 0, -0.04); turn(arm.rl, -0.75, 0, -0.3); turn(arm.ll, -0.75, 0, 0.3); }
      else if (mode === "drive") { seatLegs(); turn(arm.r, -0.75, 0, -0.02); turn(arm.l, -0.75, 0, 0.02); turn(arm.rl, -0.45); turn(arm.ll, -0.45); }
      else if (mode === "sleep") { turn(arm.r, 0, 0, -0.1); }
      else if (mode === "cuffed") { turn(arm.r, 0.5, 0, -0.42); turn(arm.l, 0.5, 0, 0.42); turn(arm.rl, 0, 0, -0.6); turn(arm.ll, 0, 0, 0.6); if (head) turn(head, 0.25); }
      else if (mode === "arrest") { turn(arm.r, -1.2); turn(arm.rl, -0.4); }
      // Short arms swing out from the body, so there is always daylight under them.
      else if (!/jump|die|dead|death/.test(mode)) { turn(arm.r, spec.prop ? -0.12 : 0, 0, spec.prop ? -0.16 : 0.3); turn(arm.l, 0, 0, -0.3); }
      const low = /^(sit(-.*)?|drive|pray)$/.test(mode) ? hipDrop : 0;
      sink = reduced || sink === 0 && time < 0.2 ? low : sink + (low - sink) * (1 - Math.exp(-dt * 12));
      // Travel, turn and lean, measured from where the body really went.
      holder.getWorldPosition(now3); holder.getWorldDirection(aim); const face = Math.atan2(aim.x, aim.z);
      if (dt > 0 && hadFrame) { const v = Math.hypot(now3.x - was.x, now3.z - was.z) / dt; if (v < 14) speed += (v - speed) * Math.min(1, dt * 9); let d = face - heading; d = Math.atan2(Math.sin(d), Math.cos(d)); turnRate += (d / dt - turnRate) * Math.min(1, dt * 7); }
      was.copy(now3); heading = face; hadFrame = true;
      const walks = /^(walk|run|sprint)$/.test(mode), runs = mode === "run" || mode === "sprint", phase = current ? (current.time / current.getClip().duration) * Math.PI * 2 : 0;
      const live: Motion | null = reduced ? moved : moved ?? (walks ? stride(phase, runs, turnRate) : mode === "idle" ? idling(time, seedOf) : null);
      const bounce = reduced ? 0 : reaction.kind === "land" ? spring(time - reaction.at) : reaction.kind === "bump" ? spring(time - reaction.at, 0.09) : mode === "jump" ? 0.07 : 0;
      ease += (((live ? 1 : 0)) - ease) * (1 - Math.exp(-dt * 12)); if (live) last = live;
      const e1 = reduced ? (live ? 1 : 0) : ease, u = 1 + (last.stretch - 1) * e1 + bounce, w = 1 / Math.sqrt(Math.max(0.6, u));
      model.scale.set(k * w, k * u, k * w); model.rotation.set(-last.lean * e1, last.twist * (mode === "spin" || Math.abs(last.twist) < 1 ? e1 : 0), last.roll * e1);
      if (live) { turn(head, ...live.head); turn(arm.r, ...live.armR); turn(arm.l, ...live.armL); turn(arm.rl, live.elbowR); turn(arm.ll, live.elbowL); turn(leg.r, live.legR); turn(leg.l, live.legL); }
      model.position.y = -sink + last.y * e1 * BODY_HEIGHT * k;
      if (!reduced) {
        if (runs || walks && speed > 3.4) { const beat = Math.floor(phase / Math.PI); if (beat !== stepAt) { stepAt = beat; fx.dust(beat % 2 ? 1 : -1, -0.25); } }
        const out = EMITS[mode]; if (out && (floatAt -= dt) <= 0) { floatAt = 1 / out.rate; fx.float(out.shape); }
      }
      fx.update(dt);
      if (chest && ageBody.stoop) turn(chest, ageBody.stoop);
      mouth.visible = !reduced && (/talk|greet|roar|angry|taunt/.test(mode) || speaking);
      if (!reduced && mode === "dance") mouth.visible = true;
      if (mouth.visible) mouth.scale.y = 0.45 + 0.75 * Math.abs(Math.sin(time * 9) * Math.sin(time * 3.7 + 1));
      if (reaction.kind === "nod" && time - reaction.at < 0.6 && head) turn(head, Math.sin((time - reaction.at) * 14) * 0.25);
      lids.visible = mode === "sleep" || mode === "pray" || /worship|die|dead|cry|topple/.test(mode) || (!reduced && time > nextBlink);
      if (time > nextBlink + 0.12) nextBlink = time + 2.4 + Math.random() * 3.5;
    },
    dispose() {
      dead = true;
      mixer.stopAllAction();
      holder.removeFromParent();
      geometry.dispose(); face.lids.dispose(); face.mouth.dispose(); skeleton.dispose(); base.dispose(); painted.release();
    },
  };
}

/** Police officers: uniform shirt, duty belt and peaked cap. */
export function officerLook(i: number): Avatar {
  const base = npcLook(i) as Avatar & { graceAppearance: Record<string, unknown> };
  return { ...base, skinUrl: "/skins/police-officer.png", lifeAge: 28 + (i % 25), graceAppearance: normalizeAvatar({ ...base.graceAppearance, outfit: "uniform", hat: "police", top: "#2f4a73", legs: "#1d2638", shoe: "#151515", scarf: false, backpack: false, glasses: false }) } as Avatar;
}

/** Residents: a mixed city of every age, frame and job. */
/** The Kairos skin pack (public/skins): residents wear these as well as painted outfits. */
export const SKIN_PACK = ["police-officer","firefighter","paramedic","nurse","doctor","surgeon","chef","builder","pilot","barista","teacher","scientist","postie","bus-driver","judge","businessman","businesswoman","wedding-suit","wedding-dress","sunday-best","gold-dress","plum-dress","pastor","choir","usher","worship-leader","youth-worker","shepherd","king","queen","fisherman","roman-soldier","prophet","footballer-red","footballer-blue","footballer-green","basketball","runner","gym","cyclist","swimmer","hoodie-purple","hoodie-black","camo","checked-shirt","stripy-tee","denim","varsity","raincoat","puffer","summer","gamer","artist","student","graduate","abaya","kente","sari","farmer","astronaut","ninja","detective","prisoner","pyjamas","kp2-host","camera-operator","drummer","gospel-singer","kids-teacher","church-elder","church-mother","tube-driver","market-trader","electrician","gardener","librarian","photographer","skater","dancer","boxer","ankara-dress","agbada","turban-smart","hijab-student","tartan-skirt","tech-founder","carol-singer","winter-walker","mary","joseph","angel","wise-man-gold","wise-man-myrrh","shepherd-girl","young-david","esther"];
const EVERYDAY = SKIN_PACK.filter((id) => !["judge","wedding-dress","wedding-suit","king","queen","shepherd","prophet","roman-soldier","astronaut","ninja","prisoner","pyjamas","choir","graduate","police-officer","firefighter","gospel-singer","mary","joseph","angel","wise-man-gold","wise-man-myrrh","shepherd-girl","young-david","esther","boxer"].includes(id));
export function npcLook(i: number): Avatar {
  const base = npcLookPainted(i), n = Math.abs(i);
  // Two in three residents wear a skin from the pack; the rest keep painted outfits.
  if (n % 3 === 2) return base;
  const id = EVERYDAY[(n * 7 + 3) % EVERYDAY.length], fem = PACK[id]?.frame === "fem", own = (base as Avatar & { graceAppearance: Record<string, unknown> }).graceAppearance;
  // Dresses and the like go to women; everything else suits anyone.
  const who = fem && own.frame !== "fem" ? normalizeAvatar({ ...own, frame: "fem", face: "soft", hair: ["long", "bob", "braids", "puffs", "curly"][n % 5] }) : own;
  return { ...base, graceAppearance: who, skinUrl: `/skins/${id}.png` } as Avatar;
}
function npcLookPainted(i: number): Avatar {
  const n = Math.abs(i),
    skins = ["#d9a778", "#6e4630", "#8a5a3c", "#f2c7a5", "#482e25", "#a6734d", "#e9c09a", "#c08b62"],
    hair = ["curly", "braids", "swoop", "long", "afro", "bob", "crop", "puffs", "bald"],
    tops = ["#6b3fa0", "#367c73", "#e0ab3c", "#d97554", "#334963", "#a44760", "#6fa8c8", "#9fd3a5", "#c0504d", "#4f6236"],
    legs = ["#22263a", "#38495e", "#3b3b44", "#5a4632", "#2b4a6b", "#1d1d22"],
    outfits = ["hoodie", "tshirt", "jacket", "polo", "tshirt", "suit", "stripes", "overalls", "tunic", "scrubs", "hivis", "labcoat", "dress", "skirt", "tracksuit"];
  const outfit = outfits[(n * 7) % outfits.length];
  const fem = n % 2 === 1;
  return {
    ...look({}),
    graceAppearance: normalizeAvatar({
      skin: skins[n % skins.length],
      hair: fem ? ["long", "bob", "braids", "puffs", "curly"][n % 5] : ["crop", "swoop", "curly", "afro", "bald", "crop"][n % 6],
      hairColor: n % 7 === 0 ? "#d8d5cb" : ["#241a18", "#4e3025", "#8c512e", "#241a18", "#d7b771"][n % 5],
      top: tops[n % tops.length],
      legs: legs[n % legs.length],
      outfit: !fem && ["dress", "skirt"].includes(outfit) ? "tshirt" : outfit,
      hat: outfit === "hivis" && n % 2 === 0 ? "hardhat" : outfit === "scrubs" && n % 3 === 0 ? "scrubcap" : n % 13 === 3 ? "cap" : n % 17 === 5 && fem ? "hijab" : "none",
      trousers: n % 3 === 0 ? "cargo" : n % 5 === 2 ? "chinos" : "jeans",
      glasses: n % 5 === 0,
      backpack: n % 6 === 0,
      scarf: n % 9 === 0,
      build: n % 4 === 0 ? "broad" : n % 5 === 1 ? "slim" : "standard",
      frame: fem ? "fem" : "masc",
      face: !fem && n % 3 === 0 ? "beard" : n % 11 === 5 ? "freckles" : "soft",
      eyes: ["round", "almond", "relaxed"][n % 3],
    }),
    lifeAge: n % 9 === 4 ? 6 + (n % 5) : n % 9 === 7 ? 14 + (n % 3) : n % 7 === 0 ? 68 + (n % 15) : 22 + (n % 35),
  } as Avatar;
}
export { outfitColours as avatarColours };
