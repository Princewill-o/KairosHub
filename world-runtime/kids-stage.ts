/**
 * The 3D stage for the kids' Bible walk. A child walks a winding path from
 * scene to scene; at each stop the people of the story act it out.
 * Driven by the page around it (public/kids-portal.mjs) over postMessage.
 */
import * as THREE from "three";
import { buildCharacter, type Character3D } from "./source/components/game/char3d";
import { buildFigure } from "./source/components/game/biblical-figure3d";
import { DEFAULT_AVATAR } from "./source/game/core/cosmetics";
import { worldAppearance } from "../public/grace-avatar.mjs";
import { STORIES } from "../public/kids-bible.mjs";
import { castMember } from "./kids-cast";
import { freeProp, makeProp, mat, tree, type Prop } from "./kids-props";

type Scene = { text: string; who: { cast: string; pose: string }[]; props: string[] };
type Look = { sky: string; low: string; ground: string; path: string; dot: string; green?: boolean };
const LOOKS: Record<string, Look> = {
  garden: { sky: "#8fc3df", low: "#f6e3bd", ground: "#8fab5c", path: "#dcc592", dot: "#6f9148", green: true }, field: { sky: "#9ac4dc", low: "#f8dfae", ground: "#b3a95c", path: "#dcc08a", dot: "#93904a", green: true }, farm: { sky: "#9ac4dc", low: "#f8dfae", ground: "#a3a95c", path: "#dcc08a", dot: "#83904a", green: true },
  desert: { sky: "#a9bfd2", low: "#f7d3a0", ground: "#d8b880", path: "#ead3a4", dot: "#c49f68" }, road: { sky: "#a9bfd2", low: "#f7d3a0", ground: "#d3b27c", path: "#ead3a4", dot: "#bd985f" }, egypt: { sky: "#9fc0d2", low: "#f9d7a0", ground: "#dcbb7f", path: "#efdaae", dot: "#c79f60" },
  mountain: { sky: "#93acc9", low: "#f0cfae", ground: "#a99a70", path: "#d9c199", dot: "#8b8059" }, hill: { sky: "#8f9ebc", low: "#edc3a0", ground: "#a19463", path: "#d3bb8e", dot: "#857a4e" }, tomb: { sky: "#a3b7d6", low: "#fbd3b0", ground: "#93a062", path: "#dcc89c", dot: "#768749", green: true },
  river: { sky: "#92c1d6", low: "#f4e0b8", ground: "#93a662", path: "#d9c594", dot: "#74894a", green: true }, water: { sky: "#93bcd2", low: "#efdcb8", ground: "#93a662", path: "#d9c594", dot: "#74894a", green: true }, sea: { sky: "#8fb6cd", low: "#f0d9b4", ground: "#d6bf8f", path: "#ead7ab", dot: "#bda36d" }, lake: { sky: "#a7b2d2", low: "#f7d6b0", ground: "#a5a566", path: "#dfca9a", dot: "#828a4c", green: true },
  city: { sky: "#9dbfd6", low: "#f7d9aa", ground: "#cbb083", path: "#e8d4aa", dot: "#b2966a" }, town: { sky: "#9dbfd6", low: "#f7d9aa", ground: "#c4ad7c", path: "#e8d4aa", dot: "#a7925f" }, bethlehem: { sky: "#7f93bb", low: "#efc79c", ground: "#b7a673", path: "#dfc99b", dot: "#968a58" },
  temple: { sky: "#a6bfd6", low: "#f9dfb6", ground: "#d3bd92", path: "#eedfbd", dot: "#bda478" }, palace: { sky: "#a4b6d2", low: "#f6d3a8", ground: "#cdb287", path: "#ecd9b2", dot: "#b5986c" }, den: { sky: "#8b8fae", low: "#dcb693", ground: "#a5926f", path: "#cdb78f", dot: "#8b7855" }, prison: { sky: "#7d8096", low: "#c9a98b", ground: "#968a77", path: "#bfae92", dot: "#7f7462" },
  heaven: { sky: "#a9d3ea", low: "#fff0c8", ground: "#9fc07a", path: "#f6e2a4", dot: "#83a85e", green: true },
};
const GAP = 25, reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const host = document.getElementById("stage")!, small = Math.min(innerWidth, innerHeight) < 560;
const say = (m: Record<string, unknown>) => parent.postMessage({ ...m, type: "kairos-kids:" + m.type }, location.origin);
const rnd = (n: number) => { const s = Math.sin(n * 57.3 + 4.7) * 43758.5; return s - Math.floor(s); };

try {
  const renderer = new THREE.WebGLRenderer({ antialias: !small, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.25 : 1.6));
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.append(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, 0.1, 140);
  scene.fog = new THREE.Fog("#f6e3bd", 18, 62);
  const hemi = new THREE.HemisphereLight("#fff2dc", "#a08a72", 1.55), sun = new THREE.DirectionalLight("#ffdba6", 2.7);
  sun.castShadow = true; sun.shadow.mapSize.setScalar(small ? 1024 : 2048); sun.shadow.normalBias = 0.03; sun.shadow.bias = -0.0005; Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 12, bottom: -9, near: 1, far: 50 });
  scene.add(hemi, sun, sun.target);
  // Sky: a big dome shaded from a warm horizon up to blue, recoloured per place and mood.
  const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: new THREE.Color("#8fc3df") }, low: { value: new THREE.Color("#f6e3bd") } }, vertexShader: "varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "uniform vec3 top;uniform vec3 low;varying vec3 p;void main(){float h=smoothstep(-.02,.2,p.y);gl_FragColor=vec4(mix(low,top,h),1.);\n#include <colorspace_fragment>\n}" });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(110, 24, 14), skyMat); scene.add(sky);

  const set = new THREE.Group(); scene.add(set);
  let props: Prop[][] = [], people: { ch: Character3D; walk: boolean; x: number; z: number; pose: string; stop: number }[] = [], scenery: THREE.Object3D[] = [];
  let hero: Character3D | null = null, heroRoot = new THREE.Group(); scene.add(heroRoot);
  let look = LOOKS.garden, scenes: Scene[] = [], ticket = 0, at = 0, moving = false, along = 0, held = false, near = -1;
  let path: THREE.CatmullRomCurve3[] = [];
  const stop = (i: number) => new THREE.Vector3(0, 0, -i * GAP);
  const heroSpot = (i: number) => stop(i).add(new THREE.Vector3(host.clientWidth < host.clientHeight * 0.85 ? -1.05 : host.clientWidth < host.clientHeight * 1.5 ? -1.12 : -1.5, 0, host.clientWidth < host.clientHeight * 0.85 ? 1.75 : 1.35));

  const coverMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true, side: THREE.DoubleSide }), cloudMat = new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#ffffff", emissiveIntensity: 0.25, flatShading: true, fog: false, roughness: 1 });
  function clear() { props.flat().forEach(freeProp); people.forEach((p) => p.ch.dispose()); scenery.forEach((o) => { (o as THREE.Mesh).geometry?.dispose(); o.traverse((c) => (c as THREE.Mesh).geometry?.dispose()); o.removeFromParent(); }); props = []; people = []; scenery = []; }
  function land() {
    const n = scenes.length, len = n * GAP + 60, g = new THREE.PlaneGeometry(90, len, 44, Math.round(len / 2.2)); g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute, col: number[] = [], A = new THREE.Color(look.ground), D = new THREE.Color(look.dot), S = new THREE.Color(look.path), c = new THREE.Color(), pts = path.flatMap((p) => p.getPoints(26));
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i) - len / 2 + 25; let d = 99; for (const q of pts) { const e = Math.hypot(q.x - x, q.z - z); if (e < d) d = e; }
      const stopD = Math.min(...scenes.map((_, k) => Math.hypot(x, z + k * GAP + 1)));
      const flat = Math.min(1, Math.max(0, (Math.min(d - 1.6, stopD - 9)) / 7));
      pos.setY(i, flat * (Math.sin(x * 0.23 + 1) * 0.9 + Math.cos(z * 0.19) * 0.8 + 0.9 + Math.max(0, Math.abs(x) - 15) * 0.16));
      c.copy(A).lerp(D, rnd(i) * 0.55); if (d < 1.9) c.lerp(S, Math.min(1, (1.9 - d) * 1.5)); col.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); const flatG = g.toNonIndexed(); g.dispose(); flatG.computeVertexNormals();
    const m = new THREE.Mesh(flatG, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true })); m.position.z = -len / 2 + 25; m.receiveShadow = true; set.add(m); scenery.push(m);
    // Stones that mark the path, and planting between the stops.
    const k = { g: new THREE.Group(), add(geo: THREE.BufferGeometry, mm: THREE.Material | string, p: [number, number, number], r: [number, number, number] = [0, 0, 0], s: number | [number, number, number] = 1) { const o = new THREE.Mesh(geo, typeof mm === "string" ? mat(mm) : mm); o.position.set(...p); o.rotation.set(...r); typeof s === "number" ? o.scale.setScalar(s) : o.scale.set(...s); o.castShadow = o.receiveShadow = true; this.g.add(o); return o; }, cyl(mm: string, p: [number, number, number], a: number, b: number, h: number, seg = 8) { return this.add(new THREE.CylinderGeometry(a, b, h, seg), mm, p); }, rock(mm: string, p: [number, number, number], s: number | [number, number, number], q = 1) { return this.add(new THREE.DodecahedronGeometry(1, 0), mm, p, [rnd(q) * 3, rnd(q + 1) * 3, 0], s); } };
    path.forEach((p, j) => { for (let i = 1; i < 11; i++) { const q = p.getPoint(i / 11), t = p.getTangent(i / 11), s = i % 2 ? 1 : -1; k.rock("#cbb996", [q.x + t.z * s * 1.75, 0.06, q.z - t.x * s * 1.75], 0.13 + rnd(i + j * 9) * 0.13, i); } for (let i = 0; i < (look.green ? 5 : 2); i++) { const z = -(j + 0.38 + rnd(i + j * 5) * 0.25) * GAP, x = i % 2 ? -(11.5 + rnd(i * 3 + j) * 5) : 7 + rnd(i * 3 + j) * 7; look.green ? tree(k as never, x, z, 1.4 + rnd(i * 7) * 0.9, ["#6f9148", "#7f9f55", "#5f8444"][i % 3], i + j * 11) : k.rock(look.dot, [x, 0.5, z], [1 + rnd(i), 0.8 + rnd(i * 5) * 1.3, 1], i + j); } });
    set.add(k.g); scenery.push(k.g); cover(pts); clouds();
  }

  /** Grass, flowers and pebbles beside the path and round each stop, as one mesh. */
  function cover(pts: THREE.Vector3[]) {
    const pos: number[] = [], col: number[] = [], c = new THREE.Color(), green = look.green, blades = green ? ["#6f9f4a", "#86b356", "#5c8a40"] : ["#b79a55", "#c9ad66", "#8f9450"], petals = ["#e8657c", "#f3cb4c", "#fbf5e6", "#9a7ad8"];
    const tri = (a: number[], b: number[], d: number[], hex: string) => { pos.push(...a, ...b, ...d); c.set(hex); for (let i = 0; i < 3; i++) col.push(c.r, c.g, c.b); };
    const each = small ? 46 : 80;
    scenes.forEach((_, j) => { for (let i = 0; i < each; i++) {
      const s = j * 97 + i, a = rnd(s) * Math.PI * 2, far = 2.6 + rnd(s + 0.3) * 5.4, x = Math.cos(a) * far, z = -j * GAP - 0.8 + Math.sin(a) * far * 0.8; if (z > -j * GAP + 3.4 || Math.abs(x) < 1.6 && z > -j * GAP - 2.4) continue; let on = false; for (let q = 0; q < pts.length; q += 3) if (Math.hypot(pts[q].x - x, pts[q].z - z) < 1.7) { on = true; break; } if (on) continue;
      if (!green && i % 3) { if (i % 3 === 1) { const r = 0.05 + rnd(s + 5) * 0.07; for (let k2 = 0; k2 < 5; k2++) { const u = k2 / 5 * Math.PI * 2, w = (k2 + 1) / 5 * Math.PI * 2; tri([x + Math.cos(w) * r, 0, z + Math.sin(w) * r], [x + Math.cos(u) * r, 0, z + Math.sin(u) * r], [x, r * 0.9, z], k2 % 2 ? "#c9ab7c" : "#b8996b"); } } continue; }
      for (let b = 0; b < 5; b++) { const t2 = b * 1.26 + s, h = 0.12 + rnd(s + b) * 0.16, ox = Math.cos(t2) * 0.05, oz = Math.sin(t2) * 0.05; tri([x + ox - 0.022, 0, z + oz], [x + ox + 0.022, 0, z + oz], [x + ox * 2.6, h, z + oz * 2.6], blades[b % 3]); }
      if (green && i % 4 === 0) { const y = 0.24, p = petals[Math.floor(rnd(j * 3 + Math.floor(a * 2)) * 4)]; for (let k2 = 0; k2 < 5; k2++) { const u = k2 / 5 * Math.PI * 2, w = u + 0.9; tri([x, y - 0.01, z], [x + Math.cos(u) * 0.075, y + 0.025, z + Math.sin(u) * 0.075], [x + Math.cos(w) * 0.075, y + 0.025, z + Math.sin(w) * 0.075], p); } tri([x - 0.008, 0, z], [x + 0.008, 0, z], [x, y, z], "#5c8a40"); }
    } });
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, coverMat); m.receiveShadow = true; set.add(m); scenery.push(m);
  }
  function clouds() { const g = new THREE.Group(), geo = new THREE.IcosahedronGeometry(1, 1); for (let i = 0; i < 9 + scenes.length * 3; i++) for (let j = 0; j < 4; j++) { const o = new THREE.Mesh(geo, cloudMat), r = 1.5 + rnd(i * 3 + j) * 1.2; o.position.set((rnd(i) - 0.5) * 70 + (j - 1.5) * 1.9, 13 + rnd(i * 5) * 9, 8 - i * 9 - 22); o.scale.set(r * 1.2, r * 0.5, r); g.add(o); } set.add(g); scenery.push(g); }

  async function open(index: number, first: number, appearance: unknown) {
    const mine = ++ticket, story = STORIES[index]; if (!story) return;
    clear(); scenes = story.scenes as Scene[]; look = LOOKS[story.place] ?? LOOKS.garden; at = Math.min(first, scenes.length - 1); moving = false; near = -1;
    path = scenes.slice(0, -1).map((_, i) => { const a = heroSpot(i), b = heroSpot(i + 1); return new THREE.CatmullRomCurve3([a, new THREE.Vector3(-6, 0, a.z - 1.6), new THREE.Vector3(-8.7, 0, a.z - 7), new THREE.Vector3(-8.3, 0, a.z - 13), new THREE.Vector3(-4.6, 0, b.z + 6), b]); });
    land();
    scenes.forEach((s, i) => { const made = s.props.flatMap(makeProp); if (s.props.includes("altar") && s.props.includes("fire")) { const f = made[s.props.indexOf("fire") + (s.props.indexOf("sheep") >= 0 && s.props.indexOf("sheep") < s.props.indexOf("fire") ? 1 : 0)]; f.object.position.set(0, 0.86, -1.5); } made.forEach((p) => { const g = new THREE.Group(); g.position.copy(stop(i)); g.add(p.object); set.add(g); }); props.push(made); });
    const child = await buildCharacter({ ...DEFAULT_AVATAR, ...worldAppearance(appearance), lifeAge: 8 } as never, 1.15);
    if (mine !== ticket) { child.dispose(); return; }
    hero?.dispose(); hero = child; child.object.traverse((o) => { o.castShadow = true; }); heroRoot.add(child.object); heroRoot.position.copy(heroSpot(at)); face(at, true); aim(true);
    say({ type: "ready", scene: at });
    for (let i = at, seen = 0; seen < scenes.length; seen++, i = (i + 1) % scenes.length) {
      const who = scenes[i].who, n = who.length;
      for (let q = 0; q < n; q++) {
        const m = castMember(who[q].cast); if (!m) continue;
        const ch = await buildFigure(m.costume, m.height ?? 1.15, small ? "felt" : "avatar"); if (mine !== ticket) { ch.dispose(); return; }
        const spread = n === 1 ? 0 : q / (n - 1) - 0.5, table = scenes[i].props.includes("supper"), x = spread * (n === 2 ? 1.9 : 0.95 * n), z = table ? -0.05 : -0.35 + Math.abs(spread) * 0.7;
        ch.object.position.copy(stop(i)).add(new THREE.Vector3(x, 0, z)); ch.object.rotation.y = -spread * 1.15 - 0.12; set.add(ch.object); ch.play(who[q].pose);
        const deck = scenes[i].props.includes("aboard") ? 0.3 : 0; ch.object.position.y = deck; if (deck) ch.object.position.z -= 0.15;
        // Up a tree, or lying down.
        if (who[q].pose === "perch") { ch.play("sit"); ch.object.position.copy(stop(i)).add(new THREE.Vector3(0.75, 1.62, -1.15)); ch.object.rotation.y = -0.35; }
        if (who[q].pose === "lie") { ch.play("sleep"); ch.object.rotation.order = "YXZ"; ch.object.rotation.set(-Math.PI / 2, Math.PI / 2 - 0.1, 0); ch.object.position.x += 0.5; ch.object.position.y = deck ? 0.76 : 0.13; if (deck) ch.object.position.z += 0.3; }
        people.push({ ch, walk: /^(walk|run)$/.test(who[q].pose), x, z, pose: who[q].pose, stop: i });
      }
      if (i === at) arrive();
      await new Promise((r) => setTimeout(r, 30));
    }
  }
  const names = (i: number) => [...new Set(scenes[i].who.map((w) => castMember(w.cast)?.name ?? ""))].filter(Boolean);
  const arrive = () => { moving = false; held = false; hero?.play("idle"); say({ type: "arrived", scene: at, last: at === scenes.length - 1, people: names(at) }); };
  function face(i: number, snap = false) { const s = stop(i), d = Math.atan2(s.x - heroRoot.position.x, s.z - 0.4 - heroRoot.position.z); if (snap) heroRoot.rotation.y = d; else heroRoot.rotation.y += Math.atan2(Math.sin(d - heroRoot.rotation.y), Math.cos(d - heroRoot.rotation.y)) * 0.1; }
  function go(next: number) {
    if (moving || next < 0 || next >= scenes.length) return;
    if (next !== at + 1 || reduced) { at = next; heroRoot.position.copy(heroSpot(at)); face(at, true); aim(true); arrive(); return; }
    moving = true; along = 0; hero?.play("walk"); say({ type: "walking", scene: next });
  }

  const eye = new THREE.Vector3(0, 3, 9), focus = new THREE.Vector3(), wantEye = new THREE.Vector3(), wantFocus = new THREE.Vector3();
  let sway = 0;
  function aim(snap = false, dt = 0.016) {
    const tall = camera.aspect < 0.85;
    if (moving) { const p = heroRoot.position, a = heroRoot.rotation.y; wantEye.set(p.x - Math.sin(a) * 4.4 + 0.5, 2.5, p.z - Math.cos(a) * 4.4); wantFocus.set(p.x + Math.sin(a) * 2.2, 0.8, p.z + Math.cos(a) * 2.2); }
    else { const s = stop(at), back = tall ? 8.2 : 4.9; wantEye.set(s.x + 0.35 + sway * 0.5, tall ? 2.7 : 1.75, s.z + back); wantFocus.set(s.x - 0.08, tall ? -0.05 : 0.78, s.z - 1); }
    const k = snap ? 1 : 1 - Math.exp(-dt * (moving ? 3.2 : 2.4)); eye.lerp(wantEye, k); focus.lerp(wantFocus, k); camera.position.copy(eye); camera.lookAt(focus);
  }
  const top = new THREE.Color(), low = new THREE.Color();
  function mood(i: number, k: number) {
    const night = props[i]?.some((p) => p.night), dark = props[i]?.some((p) => p.dark), glow = props[i]?.some((p) => p.glow);
    top.set(look.sky); low.set(look.low).lerp(top, 0.34); if (night) { top.set("#1f2a52"); low.set(glow ? "#a78f94" : "#5b5a86"); } else if (dark) { top.set("#434a63"); low.set("#a98a80"); } else if (glow) { low.lerp(new THREE.Color("#fff1cd"), 0.6); }
    skyMat.uniforms.top.value.lerp(top, k); skyMat.uniforms.low.value.lerp(low, k); (scene.fog as THREE.Fog).color.copy(skyMat.uniforms.low.value);
    cloudMat.color.copy(low).lerp(new THREE.Color("#ffffff"), night ? 0.05 : dark ? 0.2 : 0.75); cloudMat.emissive.copy(cloudMat.color); sun.intensity += ((night ? 0.75 : dark ? 1.25 : 2.7) - sun.intensity) * k; hemi.intensity += ((night ? 0.95 : dark ? 1.1 : 1.55) - hemi.intensity) * k; sun.color.lerp(top.set(night ? "#a9baff" : "#ffdba6"), k);
  }
  function size() { const w = host.clientWidth || 1, h = host.clientHeight || 1; renderer.setSize(w, h); camera.aspect = w / h; camera.fov = w / h < 0.85 ? 46 : 40; camera.updateProjectionMatrix(); aim(true); }
  new ResizeObserver(size).observe(host); size();

  let t = 0, last = performance.now(), hidden = false;
  document.addEventListener("visibilitychange", () => { hidden = document.hidden; last = performance.now(); });
  function step(dt: number) {
    t += dt;
    if (moving && hero && path[at]) {
      const c = path[at]; along = Math.min(1, along + (dt * (held ? 5.2 : 3.6)) / c.getLength()); const p = c.getPointAt(along), d = c.getTangentAt(along); heroRoot.position.set(p.x, 0, p.z);
      const a = Math.atan2(d.x, d.z); heroRoot.rotation.y += Math.atan2(Math.sin(a - heroRoot.rotation.y), Math.cos(a - heroRoot.rotation.y)) * Math.min(1, dt * 7);
      if (along >= 1) { at++; arrive(); }
    } else if (hero && near !== at) face(at);
    hero?.update(dt, reduced);
    const focusStop = moving && along > 0.45 ? at + 1 : at;
    for (const p of people) {
      p.ch.object.visible = Math.abs(p.stop - focusStop) <= 1; if (p.stop !== focusStop && p.stop !== at) continue;
      if (p.walk && !reduced) { const q = (t * (p.pose === "run" ? 0.16 : 0.07) + p.x) % 1, u = q < 0.5 ? q * 2 : 2 - q * 2, s = stop(p.stop); p.ch.object.position.x = s.x + p.x + (u - 0.5) * 1.5; p.ch.object.rotation.y = q < 0.5 ? 1.35 : -1.35; }
      p.ch.update(dt, reduced);
    }
    if (!reduced) { props[at]?.forEach((p) => p.update?.(t)); if (moving) props[at + 1]?.forEach((p) => p.update?.(t)); }
    props.forEach((list, i) => list.forEach((p) => { p.object.visible = Math.abs(i - focusStop) <= 1; }));
    mood(focusStop, reduced ? 1 : Math.min(1, dt * 1.8)); aim(reduced, dt);
    sun.position.set(eye.x * 0.3 + 7, 11, heroRoot.position.z + 6); sun.target.position.set(0, 0, heroRoot.position.z - 3); sky.position.copy(camera.position);
  }
  const frame = (now: number) => { const dt = Math.min(0.06, (now - last) / 1000); last = now; if (!hidden && !(window as unknown as { __kidsHold?: boolean }).__kidsHold) { step(dt); renderer.render(scene, camera); } requestAnimationFrame(frame); };
  requestAnimationFrame(frame);
  // For tests: advance the clock by hand and draw one frame.
  (window as unknown as { __kidsStep: (s: number, n?: number) => void }).__kidsStep = (s, n = 1) => { for (let i = 0; i < n; i++) step(s); renderer.render(scene, camera); };

  let drag: number | null = null;
  host.addEventListener("pointerdown", (e) => { drag = e.clientX; held = moving; }); addEventListener("pointermove", (e) => { if (drag !== null) { sway = Math.max(-3.4, Math.min(3.4, sway - (e.clientX - drag) * 0.012)); drag = e.clientX; } }); addEventListener("pointerup", () => { drag = null; held = false; });
  addEventListener("keydown", (e) => { if (e.key === "ArrowUp" || e.key.toLowerCase() === "w" || e.key === " ") { e.preventDefault(); if (!e.repeat) say({ type: "forward" }); held = true; } if (e.key === "ArrowLeft") sway = Math.max(-3.4, sway - 0.4); if (e.key === "ArrowRight") sway = Math.min(3.4, sway + 0.4); if (e.key === "Escape") say({ type: "exit" }); }); addEventListener("keyup", () => { held = false; });
  addEventListener("message", (e) => {
    if (e.origin !== location.origin || e.source !== parent) return; const d = e.data ?? {};
    if (d.type === "kairos-kids:open") void open(d.index, d.scene ?? 0, d.appearance).catch((x) => { console.error(x); say({ type: "failed" }); });
    if (d.type === "kairos-kids:go") { sway = 0; go(d.scene); }
  });
  say({ type: "loaded" });
} catch (error) { console.error(error); say({ type: "failed" }); }
