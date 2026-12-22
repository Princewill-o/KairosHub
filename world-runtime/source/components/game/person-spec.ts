/** What each person wears, as a sculpting spec: avatar choices, the Kairos wardrobe pack, or an uploaded skin's colours. */
import type { PersonSpec, Outfit, Hat } from "./kairos-body";
import type { SkinLook } from "./skin-look";

type Pack = Partial<PersonSpec> & { outfit: Outfit; top: string };
const K = "#241a18", NAVY = "#1c223e", DARK = "#202438", JEAN = "#37475c", BLACK = "#1c1c21", SHOE = "#33313a";
/** The 64 looks of the Kairos wardrobe. Skin tone and hair come from the wearer, or from the look's own model. */
export const PACK: Record<string, Pack> = {
  "police-officer": { skin: "#f1c6a4", hair: "crop", hairColor: K, outfit: "uniform", top: "#1b2540", legs: "#161c2c", hat: "police", hatColor: "#141b30" },
  firefighter: { skin: "#e6be98", hair: "crop", hairColor: "#4a2d23", outfit: "hivis", top: "#33312f", legs: "#2c2c2c", hat: "fire", hatColor: "#bb372a" },
  paramedic: { skin: "#d4a375", hair: "swoop", hairColor: "#844c2b", outfit: "hivis", top: "#347d53", legs: "#2b5f44" },
  nurse: { skin: "#bd8860", hair: "bob", hairColor: "#8c512e", frame: "fem", outfit: "scrubs", top: "#428ed9", legs: "#418dd9", shoe: "#ece7dc", accent: "#ffffff" },
  doctor: { skin: "#a2704b", hair: "swoop", hairColor: K, outfit: "labcoat", top: "#f1eee6", under: "#3a85d0", legs: "#314660", glasses: true },
  surgeon: { skin: "#8c5d40", hair: "crop", hairColor: K, outfit: "scrubs", top: "#2ea288", legs: "#2fa288", hat: "scrubcap", hatColor: "#2ea288" },
  chef: { skin: "#6d4630", hair: "crop", hairColor: K, outfit: "chef", top: "#f4f4f1", legs: "#2c2c2c", hat: "chef", hatColor: "#f6f5f1" },
  builder: { skin: "#4c3228", hair: "crop", hairColor: K, beard: "short", outfit: "hivis", top: "#f0a63c", legs: "#405c81", shoe: "#7d5734", hat: "hardhat", hatColor: "#f3c41a" },
  pilot: { skin: "#f2c7a6", hair: "swoop", hairColor: "#4a2d23", outfit: "suit", top: NAVY, accent: "#e0ab3c", legs: NAVY, shoe: "#1b1b1b", hat: "police", hatColor: NAVY },
  barista: { skin: "#e6be98", hair: "bob", hairColor: "#8f5634", frame: "fem", outfit: "apron", top: "#5a3a22", under: "#e8dec6", legs: "#2c2c2c" },
  teacher: { skin: "#d4a375", hair: "swoop", hairColor: "#a5602f", outfit: "shirt", top: "#a34760", legs: "#314760", shoe: "#7a4a2a", glasses: true },
  scientist: { skin: "#c18d65", hair: "long", hairColor: "#c9a45e", frame: "fem", outfit: "labcoat", top: "#f4f4f4", under: "#9fb6e8", legs: "#36475b", glasses: true },
  postie: { skin: "#a3714b", hair: "crop", hairColor: "#d8d5cb", outfit: "polo", top: "#bb372a", legs: NAVY, shorts: true, hat: "cap", hatColor: "#bc372a", backpack: true },
  "bus-driver": { skin: "#87583a", hair: "crop", hairColor: K, outfit: "uniform", top: "#2b5ed6", accent: "#f5c518", legs: "#212538" },
  judge: { skin: "#6e4731", hair: "bob", hairColor: "#d8d5cc", outfit: "gown", top: "#1c1c21", accent: "#8f2434", legs: BLACK, shoe: "#1d1d22" },
  businessman: { skin: "#4c322a", hair: "crop", hairColor: K, outfit: "suit", top: "#1f2745", accent: "#a44760", legs: "#1c223e", shoe: "#1b1b1b" },
  businesswoman: { skin: "#f1c6a4", hair: "bob", hairColor: "#8e5533", frame: "fem", outfit: "suit", top: "#59626e", legs: "#4d5662" },
  "wedding-suit": { skin: "#e7bf99", hair: "swoop", hairColor: "#a5602f", outfit: "suit", top: "#e8dec6", under: "#ffffff", accent: "#c79a3c", legs: "#e1d7c0", shoe: "#8a5a3c" },
  "wedding-dress": { skin: "#d6a476", hair: "long", hairColor: "#a37b45", frame: "fem", outfit: "gown", top: "#fbf7ef", under: "#f1e8da", legs: "#f9f5ec", shoe: "#f8f5ec", hat: "veil", hatColor: "#ffffff" },
  "sunday-best": { skin: "#bd8960", hair: "crop", hairColor: "#d8d5cb", outfit: "suit", top: "#683d9b", accent: "#f5c518", legs: "#202438" },
  "gold-dress": { skin: "#a3714b", hair: "afro", hairColor: K, frame: "fem", outfit: "dress", top: "#e0ac40", legs: "#e0ac41", shoe: "#c08a2c" },
  "plum-dress": { skin: "#87583a", hair: "braids", hairColor: K, frame: "fem", outfit: "dress", top: "#6d42a1", accent: "#e0ab3c", legs: "#673c9b", shoe: "#4a2a72" },
  pastor: { skin: "#6d4530", hair: "crop", hairColor: K, beard: "short", outfit: "polo", top: "#f4c51b", legs: DARK },
  choir: { skin: "#4a3128", hair: "puffs", hairColor: K, frame: "fem", outfit: "gown", top: "#6e243e", under: "#f4f1ea", accent: "#e0ab3c", legs: "#681e38", shoe: "#2b1a20" },
  usher: { skin: "#f1c6a5", hair: "swoop", hairColor: "#a5602f", outfit: "suit", top: "#212127", accent: "#f5c518", legs: BLACK },
  "worship-leader": { skin: "#e8bf9a", hair: "swoop", hairColor: "#b8964e", outfit: "tshirt", top: "#f7f5f0", accent: "#2b5fd9", cross: true, legs: DARK },
  "youth-worker": { skin: "#8a5a3c", hair: "puffs", hairColor: K, frame: "fem", outfit: "tshirt", top: "#2ea289", accent: "#ffffff", cross: true, legs: JEAN, shoe: "#ece7dc" },
  shepherd: { skin: "#c08d65", hair: "curly", hairColor: K, beard: "full", outfit: "robe", top: "#b08e59", sash: "#6a4527", legs: "#b18f5b", shoe: "#7a5232", hat: "wrap", hatColor: "#e4dbc4", sandals: true, prop: "staff" },
  king: { skin: "#a4724c", hair: "curly", hairColor: K, beard: "full", outfit: "robe", top: "#e6d8b8", mantle: "#7a2340", trim: "#e2b13a", sash: "#c9962e", legs: "#681d38", shoe: "#7a5232", hat: "crown", sandals: true },
  queen: { skin: "#85573a", hair: "long", hairColor: "#2e1d18", frame: "fem", outfit: "robe", top: "#e9e2f0", mantle: "#2b5ed6", trim: "#e2b13a", sash: "#e2b13a", legs: "#2b5ed6", shoe: "#7a5232", hat: "crown", sandals: true },
  fisherman: { skin: "#7c5138", hair: "curly", hairColor: "#4e3025", beard: "short", outfit: "tunic", top: "#cab28d", legs: "#886843", shoe: "#5a3a22", sandals: true },
  "roman-soldier": { skin: "#c08b62", hair: "crop", hairColor: K, outfit: "armour", top: "#a6322c", accent: "#a99556", legs: "#a4312b", shoe: "#5a3a22", hat: "roman", sandals: true, prop: "spear" },
  prophet: { skin: "#b98660", hair: "long", hairColor: "#d8d5cb", beard: "full", outfit: "robe", top: "#d9ccb0", mantle: "#7c6c5a", sash: "#5a4632", legs: "#7b6b5a", shoe: "#6a4a30", sandals: true, prop: "staff" },
  "footballer-red": { skin: "#e6bd98", hair: "crop", hairColor: "#8c512e", outfit: "jersey", top: "#bb372a", legs: "#fcfcfc", shorts: true, shoe: "#1b1b1b" },
  "footballer-blue": { skin: "#d9a778", hair: "swoop", hairColor: K, outfit: "jersey", top: "#2b5ed5", legs: "#fbfbfb", shorts: true, shoe: "#1a1a1a" },
  "footballer-green": { skin: "#8a5a3c", hair: "curly", hairColor: K, outfit: "stripes", top: "#357d54", under: "#f7f5f0", legs: "#1e1e1e", shorts: true },
  basketball: { skin: "#7a4e34", hair: "crop", hairColor: K, outfit: "vest", top: "#e3861e", accent: "#f7f0df", legs: "#e4871e", shorts: true, hat: "band", hatColor: "#f7f0df", shoe: "#ece7dc" },
  runner: { skin: "#8a5b3d", hair: "braids", hairColor: "#3a231b", frame: "fem", outfit: "vest", top: "#f96887", accent: "#ffffff", legs: "#1b1b1b", shoe: "#fcfcfc" },
  gym: { skin: "#6e4731", hair: "crop", hairColor: K, build: "broad", outfit: "tshirt", top: "#222226", legs: "#5d6673", shoe: "#fcfcfc" },
  cyclist: { skin: "#5a3c2f", hair: "crop", hairColor: K, outfit: "jersey", top: "#f4c51c", under: "#1b1b1b", legs: "#1d1d1d", shorts: true, hat: "helmet", hatColor: "#22232a" },
  swimmer: { skin: "#f1c6a4", hair: "crop", hairColor: "#b8964e", outfit: "tshirt", top: "#bc372a", legs: "#f4c41a", shorts: true, sandals: true, shoe: "#2b5ed6" },
  "hoodie-purple": { skin: "#e7bf99", hair: "curly", hairColor: K, outfit: "hoodie", top: "#683d9c", legs: DARK, shoe: "#ece7dc" },
  "hoodie-black": { skin: "#d9a779", hair: "crop", hairColor: K, outfit: "hoodie", top: "#26262b", legs: "#37485c", hat: "beanie", hatColor: "#5e6774" },
  camo: { skin: "#bd8860", hair: "crop", hairColor: "#4b2e23", outfit: "jacket", top: "#546a4b", under: "#2f3a2a", legs: "#404048", shoe: "#5a4632" },
  "checked-shirt": { skin: "#a2704b", hair: "swoop", hairColor: "#5d3521", beard: "short", outfit: "check", top: "#bb372a", accent: "#5a1a14", legs: "#2a4969", shoe: "#7d5734" },
  "stripy-tee": { skin: "#87583a", hair: "puffs", hairColor: K, frame: "fem", outfit: "stripes", top: "#2b5fd9", under: "#f1eee5", legs: "#2b496a", shoe: "#ece7dc" },
  denim: { skin: "#6e4631", hair: "afro", hairColor: K, outfit: "jacket", top: "#4a7db4", under: "#f1eee5", legs: "#1d1d1d", shoe: "#ece7dc" },
  varsity: { skin: "#5a3c2f", hair: "crop", hairColor: K, outfit: "varsity", top: "#2a3566", under: "#f2efe6", legs: DARK, shoe: "#ece7dc" },
  raincoat: { skin: "#edc3a1", hair: "bob", hairColor: K, frame: "fem", outfit: "raincoat", top: "#f4c41b", legs: JEAN, shoe: "#2e794e" },
  puffer: { skin: "#e8bf99", hair: "crop", hairColor: K, outfit: "puffer", top: "#b5382c", legs: "#1c1c1c", hat: "beanie", hatColor: "#2a2a30", shoe: "#ece7dc" },
  summer: { skin: "#d5a375", hair: "long", hairColor: "#4a2e23", frame: "fem", outfit: "tshirt", top: "#9cd0a2", legs: "#d8c399", shorts: true, shoe: "#ac6743", sandals: true },
  gamer: { skin: "#bf8a61", hair: "swoop", hairColor: "#844c2b", outfit: "hoodie", top: "#26272e", legs: "#212538", hat: "headset", hatColor: "#46d9f0" },
  artist: { skin: "#a3714b", hair: "curly", hairColor: "#8c512e", frame: "fem", outfit: "overalls", top: "#ebe8df", under: "#f1d9d0", legs: "#e2556b", shoe: "#ece7dc" },
  student: { skin: "#86573a", hair: "braids", hairColor: "#3a231b", frame: "fem", outfit: "varsity", top: "#a2465f", under: "#f2efe6", legs: "#37475c", backpack: true, shoe: "#ece7dc" },
  graduate: { skin: "#6e4630", hair: "crop", hairColor: K, outfit: "gown", top: "#1d1d22", accent: "#6d42a1", legs: "#1e1e22", shoe: "#1b1b20", hat: "mortar", hatColor: "#1c1c21" },
  abaya: { skin: "#a6734d", hair: "long", hairColor: K, frame: "fem", outfit: "abaya", top: "#2a2a31", legs: "#1d1d22", shoe: "#1c1c21", hat: "hijab", hatColor: "#5e6774" },
  kente: { skin: "#482e25", hair: "crop", hairColor: K, outfit: "check", top: "#e0ac40", accent: "#2f7a4f", legs: "#1e1e23" },
  sari: { skin: "#b98660", hair: "long", hairColor: K, frame: "fem", outfit: "robe", top: "#e0566c", mantle: "#c93f5a", trim: "#e2b13a", sash: "#e2b13a", legs: "#df556a", shoe: "#a83c50", sandals: true },
  farmer: { skin: "#d9a779", hair: "crop", hairColor: "#8f5735", beard: "short", outfit: "overalls", top: "#bc372a", under: "#bc372a", legs: "#3f77ad", shoe: "#593921", hat: "cap", hatColor: "#347d53" },
  astronaut: { skin: "#be8961", hair: "crop", hairColor: "#5d3521", outfit: "spacesuit", top: "#f1eee6", accent: "#c0392b", legs: "#f1eee6", shoe: "#99a2ac" },
  ninja: { skin: "#a4714c", hair: "crop", hairColor: K, outfit: "tunic", top: "#25262c", accent: "#8f2434", legs: "#1d1d20", shoe: "#1b1b1f", hat: "mask", hatColor: "#222329" },
  detective: { skin: "#87583b", hair: "crop", hairColor: "#d8d5cc", beard: "short", outfit: "coat", top: "#97754b", under: "#f1eee5", accent: "#5a4632", legs: "#383841", shoe: "#3a2a20", hat: "fedora", hatColor: "#5a4733" },
  prisoner: { skin: "#6e4630", hair: "crop", hairColor: K, outfit: "jumpsuit", top: "#e4871e", legs: "#e4871e", shoe: "#d6d3ca" },
  pyjamas: { skin: "#5a3c2f", hair: "puffs", hairColor: K, outfit: "stripes", top: "#a1b7ff", under: "#ffffff", legs: "#a1b7ff", shoe: "#fcfcfc" },
  // ── December 2026: church life, city jobs, culture and the Christmas story ──
  "kp2-host": { skin: "#6e4631", hair: "locs", hairColor: K, frame: "fem", outfit: "tshirt", top: "#1d1d22", accent: "#ffd45c", cross: true, legs: JEAN, shoe: "#ece7dc" },
  "camera-operator": { skin: "#8a5b3d", hair: "flattop", hairColor: K, outfit: "polo", top: "#26262b", legs: "#1d1d20", hat: "headset", hatColor: "#ff9b3d" },
  drummer: { skin: "#5a3c2f", hair: "cornrows", hairColor: K, outfit: "check", top: "#367c73", accent: "#f0d9a0", legs: BLACK, shoe: "#ece7dc" },
  "gospel-singer": { skin: "#482e25", hair: "bun", hairColor: K, frame: "fem", outfit: "gown", top: "#5b2f96", accent: "#ffd45c", under: "#f4f1ea", legs: "#4a2680", shoe: "#2b1a40" },
  "kids-teacher": { skin: "#c08b62", hair: "ponytail", hairColor: "#4e3025", frame: "fem", outfit: "overalls", top: "#ffd45c", under: "#ffd45c", legs: "#3f8fb0", shoe: "#ece7dc" },
  "church-elder": { skin: "#6e4630", hair: "crop", hairColor: "#d8d5cb", beard: "full", outfit: "coat", top: "#3b3f55", under: "#f4f1ea", accent: "#8a3440", legs: "#2a2d3c", glasses: true },
  "church-mother": { skin: "#4a3128", hair: "crop", hairColor: "#d8d5cb", frame: "fem", build: "broad", outfit: "dress", top: "#2f7fa0", accent: "#ffd45c", legs: "#2f7fa0", shoe: "#f0ead8", hat: "turban", hatColor: "#2f7fa0" },
  "tube-driver": { skin: "#d4a375", hair: "crop", hairColor: "#4b2e23", outfit: "uniform", top: "#2b3f73", accent: "#d63b3b", legs: "#1c2340", hat: "cap", hatColor: "#22305c" },
  "market-trader": { skin: "#e6be98", hair: "swoop", hairColor: "#8c512e", beard: "short", outfit: "apron", top: "#2f7a4f", under: "#e7e0d0", legs: "#3b3b44", hat: "beanie", hatColor: "#c4553d" },
  electrician: { skin: "#87583a", hair: "locs", hairColor: K, outfit: "hivis", top: "#ff8a2a", legs: "#2c3550", hat: "hardhat", hatColor: "#ffffff", shoe: "#7d5734" },
  gardener: { skin: "#f1c6a4", hair: "ponytail", hairColor: "#b8964e", frame: "fem", outfit: "overalls", top: "#7fb069", under: "#f4ead2", legs: "#4a6b4f", shoe: "#5a3a22", hat: "straw", hatColor: "#e6c98a" },
  librarian: { skin: "#a3714b", hair: "bun", hairColor: "#3a231b", frame: "fem", outfit: "check", top: "#8a5a3c", accent: "#e8d7b0", legs: "#3a3444", shoe: "#5a3a2a", glasses: true },
  photographer: { skin: "#c18d65", hair: "curly", hairColor: "#4e3025", outfit: "jacket", top: "#a8794a", under: "#22232a", legs: "#38495e", backpack: true },
  skater: { skin: "#e8bf9a", hair: "long", hairColor: "#b8964e", outfit: "stripes", top: "#e2556b", under: "#ffffff", legs: "#3b3b44", shoe: "#f4f1ea", hat: "helmet", hatColor: "#3f8fd0" },
  dancer: { skin: "#7a4e34", hair: "puffs", hairColor: K, frame: "fem", build: "slim", outfit: "vest", top: "#58c7bd", accent: "#ffffff", legs: "#2a2440", shoe: "#ff8fa8" },
  boxer: { skin: "#4c322a", hair: "flattop", hairColor: K, build: "broad", outfit: "vest", top: "#c0392b", accent: "#ffd45c", legs: "#ffd45c", shorts: true, hat: "band", hatColor: "#c0392b" },
  "ankara-dress": { skin: "#5a3c2f", hair: "bun", hairColor: K, frame: "fem", outfit: "dress", top: "#e2722e", accent: "#2f6fb0", legs: "#e2722e", shoe: "#5a3a22" },
  agbada: { skin: "#482e25", hair: "crop", hairColor: K, outfit: "robe", top: "#f4efe2", trim: "#d2a03c", mantle: "#e9dfc6", sash: "#d2a03c", legs: "#f4efe2", shoe: "#5a3a22", hat: "scrubcap", hatColor: "#d2a03c" },
  "turban-smart": { skin: "#b98660", hair: "bald", hairColor: K, beard: "full", outfit: "suit", top: "#3a4a66", accent: "#e2822e", legs: "#2c3a52", hat: "turban", hatColor: "#e2822e" },
  "hijab-student": { skin: "#d9a778", hair: "long", hairColor: K, frame: "fem", outfit: "varsity", top: "#2ea289", under: "#f2efe6", legs: "#33405a", shoe: "#ece7dc", hat: "hijab", hatColor: "#f0e6d2", backpack: true },
  "tartan-skirt": { skin: "#f2c7a6", hair: "braids", hairColor: "#bf5a30", frame: "fem", outfit: "skirt", top: "#2f5f4a", legs: "#a4312b", shoe: "#22222a" },
  "tech-founder": { skin: "#a6734d", hair: "locs", hairColor: K, outfit: "hoodie", top: "#5d6b7a", legs: "#262a36", shoe: "#ffffff", glasses: true },
  "carol-singer": { skin: "#edc3a1", hair: "bob", hairColor: "#5d3521", frame: "fem", outfit: "coat", top: "#a02c38", under: "#f4efe2", accent: "#2f6a4a", legs: "#33303a", shoe: "#4a3226", hat: "beanie", hatColor: "#f4efe2", scarf: true },
  "winter-walker": { skin: "#8a5a3c", hair: "afro", hairColor: K, outfit: "puffer", top: "#2f7fd0", legs: "#2a2d3c", shoe: "#b0763c", scarf: true },
  mary: { skin: "#b98660", hair: "long", hairColor: "#3a231b", frame: "fem", outfit: "robe", top: "#e9e2d2", mantle: "#3f6fb5", trim: "#c9d8ee", sash: "#3f6fb5", legs: "#e9e2d2", shoe: "#7a5232", hat: "veil", hatColor: "#3f6fb5", sandals: true },
  joseph: { skin: "#a4724c", hair: "curly", hairColor: "#3a231b", beard: "short", outfit: "robe", top: "#8f6a45", mantle: "#5f7a55", sash: "#5a3f28", legs: "#8f6a45", shoe: "#6a4a30", sandals: true, prop: "staff" },
  angel: { skin: "#8a5a3c", hair: "curly", hairColor: "#4e3025", frame: "fem", outfit: "gown", top: "#fdf9ee", under: "#fff3c9", accent: "#f0c04a", legs: "#fdf9ee", shoe: "#f0c04a", hat: "halo" },
  "wise-man-gold": { skin: "#6e4630", hair: "curly", hairColor: K, beard: "full", outfit: "robe", top: "#e0ab3c", mantle: "#7a2340", trim: "#ffe08a", sash: "#7a2340", legs: "#e0ab3c", shoe: "#5a3a22", hat: "crown", prop: "jar" },
  "wise-man-myrrh": { skin: "#c08d65", hair: "long", hairColor: "#d8d5cb", beard: "full", outfit: "robe", top: "#2f6f78", mantle: "#c9a24a", trim: "#ffe08a", sash: "#c9a24a", legs: "#2f6f78", shoe: "#5a3a22", hat: "turban", hatColor: "#f0e6d2", prop: "jar" },
  "shepherd-girl": { skin: "#d6a476", hair: "braids", hairColor: "#4e3025", frame: "fem", outfit: "tunic", top: "#c98d5a", accent: "#7a4a2a", legs: "#8a6a4a", shoe: "#7a5232", sandals: true, prop: "staff" },
  "young-david": { skin: "#a4724c", hair: "curly", hairColor: "#6a3d24", build: "slim", outfit: "tunic", top: "#d8c08a", accent: "#8a4a2a", legs: "#a07a4a", shoe: "#6a4a30", sandals: true, prop: "sling" },
  esther: { skin: "#b98660", hair: "long", hairColor: K, frame: "fem", outfit: "robe", top: "#a83c78", mantle: "#5b2f96", trim: "#ffd45c", sash: "#ffd45c", legs: "#a83c78", shoe: "#7a5232", hat: "veil-crown", hatColor: "#e9d8f4", sandals: true },
};

/** Avatar outfit names to sculpted garments. */
const GARMENT: Record<string, Outfit> = { hoodie: "hoodie", jacket: "jacket", tunic: "tunic", tshirt: "tshirt", overalls: "overalls", suit: "suit", scrubs: "scrubs", hivis: "hivis", uniform: "uniform", labcoat: "labcoat", dress: "dress", skirt: "skirt", abaya: "abaya", stripes: "stripes", tracksuit: "tracksuit", polo: "polo", jumpsuit: "jumpsuit", varsity: "varsity", puffer: "puffer", raincoat: "raincoat", coat: "coat", jersey: "jersey", check: "check", vest: "vest", shirt: "shirt", robe: "robe" };
const HATS: Record<string, Hat> = { cap: "cap", beanie: "beanie", hijab: "hijab", hardhat: "hardhat", scrubcap: "scrubcap", police: "police", fedora: "fedora", headset: "headset", helmet: "helmet", band: "band", turban: "turban", straw: "straw" };
const HAT_COLOUR: Record<string, string> = { hardhat: "#f2c62b", police: "#1b2540", fedora: "#5a4733", headset: "#46d9f0", helmet: "#2f7fd0", straw: "#e6c98a", band: "#f7f0df" };
const UNDER: Record<string, string> = { varsity: "#f2efe6", stripes: "#f1eee5", coat: "#f1eee5", jersey: "#ffffff", jacket: "#f1eee5" };

const greyed = (hex: string, t: number) => { if (t <= 0) return hex; const p = (h: string) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }; const a = p(hex), b = p("#d8d5cb"); return "#" + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, "0")).join(""); };

/** `sampled` carries the colours read from a person's own uploaded skin picture. */
export function personSpec(s: SkinLook, grey = 0, sampled: Partial<PersonSpec> = {}): PersonSpec {
  const a = s as SkinLook & Record<string, string | boolean | undefined>;
  const outfit = GARMENT[String(a.outfit)] ?? "tshirt", hat = HATS[String(a.hat)] ?? "none";
  const base: PersonSpec = {
    skin: String(a.skin), hair: String(a.hair), hairColor: String(a.hairColor), eyes: String(a.eyes ?? "round"), beard: a.face === "beard" ? "short" : a.face === "fullbeard" ? "full" : "none", head: a.head && a.head !== "auto" ? a.head as PersonSpec["head"] : undefined, freckles: a.face === "freckles", jaw: a.face === "angular", pants: a.trousers === "cargo" || a.trousers === "chinos" ? a.trousers : undefined,
    outfit, top: String(a.top), legs: String(a.legs), shoe: String(a.shoe), shorts: a.trousers === "shorts" && !["dress", "skirt", "abaya", "jumpsuit"].includes(outfit),
    hat, hatColor: a.hatColor ? String(a.hatColor) : HAT_COLOUR[hat] ?? (hat === "hijab" ? (outfit === "abaya" ? "#4b4f5e" : "#e9dfc7") : String(a.top)),
    glasses: !!a.glasses, scarf: !!a.scarf, backpack: !!a.backpack, frame: a.frame === "fem" ? "fem" : "masc", build: (a.build as PersonSpec["build"]) ?? "standard",
    accent: a.print && a.print !== "none" ? "#f4f1ea" : outfit === "suit" ? "#a44760" : undefined, cross: !!a.print && a.print !== "none", under: outfit === "overalls" ? String(a.top) : UNDER[outfit],
  };
  const id = /^\/skins\/([a-z0-9-]+)\.png$/.exec(s.skin64 ?? "")?.[1];
  const pack = id ? PACK[id] : undefined;
  // Clothes from the wardrobe go on the person wearing them; their face, hair and build stay their own.
  const own = pack && !s.model ? { head: base.head, skin: base.skin, hair: base.hair, hairColor: base.hairColor, eyes: base.eyes, beard: base.beard, freckles: base.freckles, frame: base.frame, build: base.build, glasses: base.glasses } : {};
  const spec: PersonSpec = pack ? { ...base, beard: "none", freckles: false, glasses: false, scarf: false, backpack: false, hat: "none", hatColor: undefined, accent: undefined, under: undefined, shorts: false, frame: "masc", shoe: SHOE, ...pack, ...own } as PersonSpec : { ...base, ...sampled };
  return { ...spec, hairColor: greyed(spec.hairColor, grey) };
}

/** Read clothes colours out of an uploaded 64×64 picture: the look keeps its colours, on a real body. */
export function sampleSkin(px: (x: number, y: number) => [number, number, number, number]): Partial<PersonSpec> {
  const pick = (x0: number, y0: number, w: number, h: number) => {
    const seen = new Map<string, { n: number; c: number[] }>();
    for (let x = x0; x < x0 + w; x++) for (let y = y0; y < y0 + h; y++) { const [r, g, b, a] = px(x, y); if (a < 20) continue; const k = `${r >> 4},${g >> 4},${b >> 4}`, e = seen.get(k) ?? { n: 0, c: [0, 0, 0] }; e.n++; e.c[0] += r; e.c[1] += g; e.c[2] += b; seen.set(k, e); }
    const best = [...seen.values()].sort((p, q) => q.n - p.n)[0];
    return best ? "#" + best.c.map((v) => Math.round(v / best.n).toString(16).padStart(2, "0")).join("") : undefined;
  };
  const out: Partial<PersonSpec> = { skin: pick(9, 13, 6, 2), hairColor: pick(8, 0, 8, 8), top: pick(20, 20, 8, 12), legs: pick(4, 20, 4, 8), shoe: pick(4, 30, 4, 2) };
  const arm = pick(44, 27, 4, 4); out.outfit = arm && arm === out.skin ? "tshirt" : "shirt"; out.hat = "none"; out.scarf = false;
  return Object.fromEntries(Object.entries(out).filter(([, v]) => v !== undefined)) as Partial<PersonSpec>;
}
