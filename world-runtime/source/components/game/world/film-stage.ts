/** Puts a film on screen: its set, its people and animals, the camera, and what happens in each step. */
import * as THREE from "three";
import type { Act, Film, Fx, Role, Step, V3 } from "@/game/core/film";
import type { Avatar } from "@/game/core/cosmetics";
import { personOf } from "../../../../walk-cast";
import { buildCharacter, type Character3D } from "../kairos-human3d";
import { skinLook } from "../skin-look";
import { buildFigure } from "../biblical-figure3d";
import { animal, type Animal, type AnimalKind } from "../animals3d";
import { propsReady } from "./props3d";
import { buildCrowd, buildFilmSet, filmCar, handProp, lookFor, type Crowd } from "./film-sets";

interface Player { o: THREE.Object3D; c?: Character3D; a?: Animal; role: Role; pose: string; to: THREE.Vector3 | null; speed: number; then: string; yaw: number; held: THREE.Object3D | null; car?: boolean }
export interface Stage { ready: Promise<void>; begin: (i: number, seconds: number, talking: boolean) => void; hush: () => void; frame: (dt: number, draw?: boolean) => void; size: (w: number, h: number) => void; dispose: () => void; canvas: HTMLCanvasElement }
const LIGHT = { day: ["#ffffff", "#cdb69a", 1.75, "#fff0d0", 2.3], warm: ["#fff3df", "#d8a98a", 1.7, "#ffd9a0", 2.5], gold: ["#ffeccb", "#c98f6b", 1.6, "#ffc27a", 2.9], cold: ["#e4ecff", "#8f93b8", 1.6, "#e2ecff", 1.7], night: ["#a9b4ff", "#4b3f78", 1.35, "#c9d2ff", 1.35] } as const;
/** Moves that should start again each time they are asked for. */
const TALKABLE = /^(idle|think|sit|read|sad)$/;

export function createStage(film: Film, avatar: Avatar, reduced: boolean): Stage {
  const coarse = matchMedia("(pointer: coarse)").matches, renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance", preserveDrawingBuffer: location.search.includes("filmfreeze") });
  renderer.setPixelRatio(Math.min(coarse ? 1.6 : 2, devicePixelRatio)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.1, 160), L = LIGHT[film.mood ?? "day"], land = film.place === "land" || film.place === "walk", middle = land ? new THREE.Vector3(15, 0, 10) : new THREE.Vector3(0, 0, 0);
  scene.add(new THREE.HemisphereLight(L[0], L[1], L[2])); const sun = new THREE.DirectionalLight(L[3], L[4]), reach = land ? 15 : 7.5; sun.position.set(middle.x + 6, 12, middle.z + 8); sun.target.position.copy(middle); sun.castShadow = true; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.035; sun.shadow.mapSize.set(coarse ? 1024 : 2048, coarse ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 50 }); scene.add(sun, sun.target);
  const set = buildFilmSet(film, reduced); scene.add(set.object); scene.background = new THREE.Color(set.sky); if (land || ["street", "park", "playground"].includes(film.place)) scene.fog = new THREE.Fog(set.sky, land ? 26 : 16, land ? 70 : 44);
  const cast = new Map<string, Player>(), crowds = new Map<string, Crowd>(); let alive = true, time = 0, stepAt = 0, stepLen = 4, step: Step = film.steps[0], pending: { at: number; run: () => void }[] = [], shake = 0, speaker: Player | null = null;
  const effects: { until: number; run: (t: number, dt: number) => void; end: () => void }[] = [];
  const spot = (f: Role["face"], from: THREE.Vector3) => { if (!f) return null; const p = typeof f === "string" ? cast.get(f)?.o.position : new THREE.Vector3(f[0], 0, f[1]); return p ? Math.atan2(p.x - from.x, p.z - from.z) : null; };
  const pose = (p: Player, m: string) => { p.pose = m; p.c?.play(m); p.a?.play(/walk|run|eat|roar|sit|fly/.test(m) ? (m as "walk") : "idle"); };
  const hold = (p: Player, kind: string | null | undefined) => { p.held?.removeFromParent(); p.held = null; const hand = p.c?.object.getObjectByName("right_hand"); if (!kind || !hand) return; const h = handProp(kind); h.position.set(0, -0.05, -0.06); h.rotation.y = Math.PI; hand.add(h); p.held = h; };
  const enter = async (r: Role) => {
    let o: THREE.Object3D, c: Character3D | undefined, a: Animal | undefined, car = false; const [kind, id] = r.who.split(":");
    if (kind === "animal") { a = animal(id as AnimalKind); o = a.object; o.scale.setScalar(r.h ?? 1); } else if (kind === "car") { o = filmCar(id || "#c8664a"); car = true; }
    else { c = r.who === "you" ? await buildCharacter(avatar, r.h ?? 1.6) : personOf(r.who) ? await buildFigure(personOf(r.who)!.costume, r.h ?? personOf(r.who)!.height ?? 1.15) : await buildCharacter(lookFor(r.who), r.h ?? 1.6, null, "avatar", r.kin ? { skin: skinLook(avatar).skin } : undefined); o = c.object; }
    if (!alive) { c?.dispose(); a?.dispose(); return; }
    o.position.set(r.at[0], r.y ?? 0, r.at[1]); scene.add(o); const p: Player = { o, c, a, role: r, pose: "idle", to: null, speed: 1.5, then: "idle", yaw: 0, held: null, car }; cast.set(r.id, p); pose(p, r.pose ?? "idle"); hold(p, r.prop);
  };
  const act = (x: Act) => {
    const crowd = crowds.get(x.who); if (crowd) { if (x.play) crowd.play(x.play); return; }
    const p = cast.get(x.who); if (!p) return; if (x.prop !== undefined) hold(p, x.prop); if (x.y !== undefined) p.o.position.y = x.y;
    if (x.to) { p.to = new THREE.Vector3(x.to[0], p.o.position.y, x.to[1]); p.speed = (x.run ? 3.4 : 1.35) * (p.car ? 3 : 1) * Math.max(0.8, (p.role.h ?? personOf(p.role.who)?.height ?? 1.3) / 1.4); p.then = x.then ?? x.play ?? "idle"; pose(p, x.run ? "run" : "walk"); if (reduced) { p.o.position.copy(p.to); p.to = null; pose(p, p.then); } }
    else if (x.play) pose(p, x.play);
    const f = spot(x.face, x.to ? new THREE.Vector3(x.to[0], 0, x.to[1]) : p.o.position); if (f !== null) { if (x.to) p.role = { ...p.role, face: x.face }; p.yaw = f; }
  };
  const bits = (n: number, color: string, size: number, glow = false) => { const m = new THREE.InstancedMesh(new THREE.OctahedronGeometry(size), glow ? new THREE.MeshBasicMaterial({ color, toneMapped: false }) : new THREE.MeshStandardMaterial({ color, flatShading: true, transparent: true, opacity: 0.85 }), n); m.frustumCulled = false; scene.add(m); return m; }, d = new THREE.Object3D();
  const play = (f: Fx) => {
    const t0 = time, over = (until: number, run: (t: number, dt: number) => void, end: () => void) => effects.push({ until, run: (t, dt) => run(t - t0, dt), end });
    if (f.kind === "shake") { shake = reduced ? 0 : 0.16; return; }
    if (f.kind === "flash") { if (reduced) return; const l = new THREE.PointLight("#ffffff", 60, 30); l.position.copy(camera.position); scene.add(l); over(time + 0.4, (t) => { l.intensity = 60 * (1 - t / 0.4); }, () => l.removeFromParent()); return; }
    if (f.kind === "stone") { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.075, 0), new THREE.MeshStandardMaterial({ color: "#cfc6b6", flatShading: true })), a = new THREE.Vector3(...f.from), b = new THREE.Vector3(...f.to), len = Math.max(0.35, a.distanceTo(b) / 15); scene.add(m); over(time + len, (t) => { const k = Math.min(1, t / len); m.position.lerpVectors(a, b, k); m.position.y += Math.sin(k * Math.PI) * 0.35; m.rotation.set(t * 20, t * 14, 0); }, () => { m.geometry.dispose(); (m.material as THREE.Material).dispose(); m.removeFromParent(); }); return; }
    if (f.kind === "light") { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.9, 9, 16, 1, true), new THREE.MeshBasicMaterial({ color: "#ffe9a8", transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); m.position.set(f.at[0], 4.4, f.at[2]); scene.add(m); over(time + 30, (t) => { (m.material as THREE.MeshBasicMaterial).opacity = Math.min(0.1, t * 0.07); m.rotation.y = t * 0.15; }, () => { m.geometry.dispose(); (m.material as THREE.Material).dispose(); m.removeFromParent(); }); return; }
    const at = (f as { at: V3 }).at, n = f.kind === "dust" ? (f.n ?? 14) : f.kind === "rain" ? 110 : 14, m = bits(n, f.kind === "dust" ? "#dcc6a0" : f.kind === "rain" ? "#cfe3ff" : f.kind === "hearts" ? "#ff7fa3" : "#ffe08a", f.kind === "dust" ? 0.17 : f.kind === "rain" ? 0.035 : 0.055, f.kind !== "dust"), life = f.kind === "dust" ? 1.4 : f.kind === "rain" ? 60 : 3;
    over(time + life, (t) => { for (let i = 0; i < n; i++) { const a = i * 2.4, k = t / life; if (f.kind === "dust") { d.position.set(at[0] + Math.cos(a) * k * (1.2 + (i % 3) * 0.5), at[1] + 0.1 + Math.sin(k * Math.PI) * (0.35 + (i % 4) * 0.14), at[2] + Math.sin(a) * k * (1.2 + (i % 3) * 0.5)); d.scale.setScalar((1 - k) * (1 + (i % 3) * 0.5)); } else if (f.kind === "rain") { const fall = (t * 7 + i * 1.37) % 6; d.position.set(at[0] + ((i * 0.73) % 10) - 5, 6 - fall, at[2] + ((i * 1.91) % 8) - 4); d.scale.set(0.5, 4, 0.5); } else { d.position.set(at[0] + Math.cos(a + t) * (0.3 + (i % 4) * 0.13), at[1] + ((t * 0.5 + i / n) % 1) * 1.3, at[2] + Math.sin(a + t) * 0.35); d.scale.setScalar(Math.sin(Math.min(1, k * 4) * 1.57) * (1 - Math.max(0, k - 0.7) / 0.3)); } d.rotation.set(t * 2 + i, i, 0); d.updateMatrix(); m.setMatrixAt(i, d.matrix); } m.instanceMatrix.needsUpdate = true; }, () => { m.geometry.dispose(); (m.material as THREE.Material).dispose(); m.dispose(); m.removeFromParent(); });
  };
  const ready = (async () => {
    await Promise.all([set.ready, ...film.cast.map(enter)]); if (!alive) return;
    for (const p of cast.values()) { const f = spot(p.role.face, p.o.position); p.yaw = f ?? 0; p.o.rotation.y = p.yaw; }
    await Promise.all((film.ranks ?? []).map(async (r) => { const poses = new Set([r.pose ?? "idle", ...film.steps.flatMap((s) => (s.acts ?? []).filter((x) => x.who === r.id && x.play).map((x) => x.play!))]); const c = await buildCrowd(scene, r, [...poses], () => alive); if (c) crowds.set(r.id, c); }));
    await Promise.race([propsReady(), new Promise((ok) => setTimeout(ok, 6000))]);
  })();
  const from = new THREE.Vector3(), aim = new THREE.Vector3(), v = new THREE.Vector3(), lerp = (out: THREE.Vector3, a: V3, b: V3, k: number) => out.set(...a).lerp(v.set(...b), k);
  /** Who a close shot is of: the speaker, or whoever stands nearest the point it looks at. */
  let subject: Player | null = null; const eye = { yaw: 0, set: false };
  const look = () => {
    if (step.front && subject) { const [side, d, h] = step.front, o = subject.o, turn = o.rotation.y; if (!eye.set || reduced) { eye.yaw = turn; eye.set = true; } else eye.yaw += Math.atan2(Math.sin(turn - eye.yaw), Math.cos(turn - eye.yaw)) * 0.05; const k = Math.min(1, (time - stepAt) / Math.max(1, stepLen)), back = Math.atan2(Math.sin(-eye.yaw), Math.cos(-eye.yaw)), swing = Math.max(-0.72, Math.min(0.72, back)), /* Swing round towards the front of the stage, so the set is behind them and nobody blocks the view. */ a = eye.yaw + (Math.abs(back) < 0.35 ? side * 0.36 : swing) - (reduced ? 0 : k * 0.1 * Math.sign(back || side)), far = d * (1.08 - (reduced ? 0 : k * 0.1)); camera.position.set(o.position.x + Math.sin(a) * far, h + 0.28 + (o.position.y > 0 ? o.position.y : 0) + (Math.random() - 0.5) * shake, o.position.z + Math.cos(a) * far); const aside = step.recall && camera.aspect > 1.2 ? 0.62 : 0; /* Leaves room for the message card. */ camera.lookAt(o.position.x + Math.cos(a) * aside, h - 0.06 + (o.position.y > 0 ? o.position.y : 0), o.position.z - Math.sin(a) * aside); shake *= 0.9; return; } const k0 = Math.min(1, (time - stepAt) / Math.max(1, stepLen)), k = reduced ? 0 : k0 * k0 * (3 - 2 * k0), a = step.cam, b = step.to; if (b) { lerp(from, a[0], b[0], k); lerp(aim, a[1], b[1], k); } else { from.set(...a[0]); aim.set(...a[1]); if (!reduced) from.lerp(aim, k0 * 0.06); }
    const sway = reduced ? 0 : 0.014; camera.position.set(from.x + Math.sin(time * 0.9) * sway + (Math.random() - 0.5) * shake, from.y + Math.sin(time * 1.3) * sway + (Math.random() - 0.5) * shake, from.z); camera.lookAt(aim.x, aim.y, aim.z); shake *= 0.9; if (shake < 0.004) shake = 0; };
  const stage: Stage = {
    ready, canvas: renderer.domElement,
    begin(i, seconds, talking) { pending.forEach((p) => p.run()); step = film.steps[i]; stepAt = time; stepLen = seconds; eye.set = false; subject = null; if (step.front) { const me = step.say && cast.get(step.say[0]); if (me?.c && me.o.position.z < 40) subject = me; else { let best = 2.6; for (const p of cast.values()) { const g = (step.acts ?? []).find((x) => x.who === p.role.id && x.to)?.to ?? [p.o.position.x, p.o.position.z], far = Math.hypot(g[0] - step.cam[1][0], g[1] - step.cam[1][2]); if (far < best && p.c) { best = far; subject = p; } } } } pending = [...(step.acts ?? []).map((x) => ({ at: time + (x.wait ?? 0), run: () => act(x) })), ...(step.fx ?? []).map((x) => ({ at: time + ((x as { wait?: number }).wait ?? 0), run: () => play(x) }))]; stage.hush(); if (talking && step.say) { speaker = cast.get(step.say[0]) ?? null; speaker?.c?.speak?.(true); if (speaker && TALKABLE.test(speaker.pose) && speaker.pose !== "sit" && !(step.acts ?? []).some((x) => x.who === step.say![0] && (x.play || x.to))) pose(speaker, "talk"); } },
    hush() { if (!speaker) return; speaker.c?.speak?.(false); if (speaker.pose === "talk") pose(speaker, speaker.role.pose && speaker.role.pose !== "talk" ? speaker.role.pose : "idle"); speaker = null; },
    frame(dt, draw = true) {
      time += dt; const due = pending.filter((p) => time >= p.at); pending = pending.filter((p) => time < p.at); due.forEach((p) => p.run()); set.update(reduced ? 0 : time);
      for (const p of cast.values()) {
        if (p.to) { v.copy(p.to).sub(p.o.position); const far = v.length(), go = p.speed * dt; if (far <= go) { p.o.position.copy(p.to); p.to = null; pose(p, p.then); const f = spot(p.role.face, p.o.position); if (f !== null) p.yaw = f; } else { p.yaw = Math.atan2(v.x, v.z); p.o.position.addScaledVector(v, go / far); } }
        const turn = Math.atan2(Math.sin(p.yaw - p.o.rotation.y), Math.cos(p.yaw - p.o.rotation.y)); p.o.rotation.y += turn * Math.min(1, dt * 7); p.c?.update(dt, reduced); p.a?.update(reduced ? 1 : time);
      }
      crowds.forEach((c) => c.update(time, reduced)); for (let i = effects.length - 1; i >= 0; i--) { const e = effects[i]; if (time >= e.until) { e.end(); effects.splice(i, 1); } else e.run(time, dt); }
      look(); if (draw) renderer.render(scene, camera);
    },
    size(w, h) { const aspect = w / Math.max(1, h); camera.aspect = aspect; camera.fov = (2 * Math.atan(Math.tan((18 * Math.PI) / 180) * Math.max(1, Math.min(1.95, 1.45 / aspect))) * 180) / Math.PI; camera.updateProjectionMatrix(); renderer.setSize(w, h); },
    dispose() { alive = false; effects.forEach((e) => e.end()); crowds.forEach((c) => c.dispose()); cast.forEach((p) => { p.c?.dispose(); p.a?.dispose(); }); scene.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || m.userData.prop) return; m.geometry.dispose(); (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x.dispose()); }); renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove(); },
  };
  return stage;
}
