/** Who is who on the kids' Bible walk, and what they wear. Falls back to the LTBS story cast. */
import { CHARACTERS, type Costume } from "./source/game/core/story-cast";

type Member = { name: string; costume: Costume; height?: number };
const GREY = "#d8d5cb", INK = "#241a18", BROWN = "#4e3025";
const SKINS = ["#a6734d", "#8a5a3c", "#c08b62", "#6e4630", "#b98660"];
let n = 0;
const man = (name: string, robe: string, more: Partial<Costume> = {}, height?: number): Member => ({ name, height, costume: { skin: SKINS[n++ % SKINS.length], hair: "curly", hairColor: INK, beard: "short", robe, sash: "#6a4527", ...more } });
const woman = (name: string, robe: string, veil = "#eadfc6", more: Partial<Costume> = {}): Member => ({ name, height: 1.1, costume: { skin: SKINS[n++ % SKINS.length], hair: "long", hairColor: INK, robe, sash: "#b8893c", head: "veil", veil, ...more } });
const child = (name: string, robe: string, more: Partial<Costume> = {}): Member => ({ name, height: 0.82, costume: { skin: SKINS[n++ % SKINS.length], hair: "curly", hairColor: INK, robe, sash: "#8a5a3c", ...more } });

export const KIDS_CAST: Record<string, Member> = {
  adam: man("Adam", "#8a6a45", { beard: "short", hairColor: BROWN, sash: "#5a4024" }), eve: woman("Eve", "#7d7048", undefined, { head: undefined, sash: "#5a4024" }),
  cain: man("Cain", "#7a4a35"), abel: man("Abel", "#a98a62", { beard: undefined, prop: "staff" }),
  noah: man("Noah", "#7a6a52", { hair: "long", hairColor: GREY, beard: "full", mantle: "#5b6f7c" }), "noah-wife": woman("Noah's wife", "#6d7f63"),
  "babel-builder": man("A builder", "#a9683f"), "babel-woman": woman("A neighbour", "#4f7f86"),
  abraham: man("Abraham", "#d8c8a6", { hairColor: GREY, beard: "full", mantle: "#8c4b32", head: "wrap", veil: "#efe6d2", prop: "staff" }), sarah: woman("Sarah", "#a85f4a", "#f0e4cc"),
  isaac: child("Isaac", "#c9a06a"), esau: man("Esau", "#7a3f2a", { hairColor: "#7a3a1e", beard: "full", build: "broad" }), jacob: man("Jacob", "#5f7a5a", { mantle: "#c2a56e" }),
  "jacob-old": man("Jacob", "#5f7a5a", { hairColor: GREY, beard: "full", mantle: "#c2a56e", prop: "staff" }), angel: man("An angel", "#fbf6e6", { beard: undefined, hair: "long", hairColor: "#caa765", trim: "#e8c55a", sash: "#e8c55a" }, 1.28),
  joseph: man("Joseph", "#d08a2e", { beard: undefined, mantle: "#3f7f8c", trim: "#c0392b", sash: "#7a3f8a" }), "joseph-egypt": man("Joseph", "#f4ecd8", { beard: undefined, hair: "bob", trim: "#2f6f9e", sash: "#e2b13a" }), judah: man("Joseph's brother", "#6b5a44"),
  pharaoh: man("Pharaoh", "#f6eedb", { beard: undefined, hair: "bald", head: "tall-hat", veil: "#2f5f9e", trim: "#e2b13a", sash: "#e2b13a", mantle: "#2f6f9e" }, 1.22), slave: man("An Israelite", "#9a835f"),
  jochebed: woman("Moses' mother", "#7c5a78"), princess: woman("Pharaoh's daughter", "#f4ecd8", "#e8cf7a", { head: "veil-crown", trim: "#e2b13a" }), miriam: { ...woman("Miriam", "#c0603f"), height: 0.96 },
  moses: man("Moses", "#b0533a", { hairColor: GREY, beard: "full", mantle: "#d9c9a4", prop: "staff" }), aaron: man("Aaron", "#4f6f8f", { hairColor: GREY, beard: "full", trim: "#e2b13a", head: "turban" }),
  joshua: man("Joshua", "#7a5a3a", { armour: true, prop: "spear" }), rahab: woman("Rahab", "#b03a3a", "#d8b45a"), priest: man("A priest", "#f1ead8", { beard: "full", head: "turban", trim: "#2f6f9e", sash: "#2f6f9e" }), "soldier-israel": man("A soldier of Israel", "#6a5a45", { armour: true, prop: "spear" }),
  gideon: man("Gideon", "#8a7a45"), hannah: woman("Hannah", "#5f6f9a"), samuel: child("Samuel", "#f1ead8", { trim: "#2f6f9e", sash: "#2f6f9e" }), eli: man("Eli", "#e6dcc4", { hairColor: GREY, beard: "full", build: "broad", head: "turban", trim: "#2f6f9e" }), "samuel-old": man("Samuel", "#e6dcc4", { hair: "long", hairColor: GREY, beard: "full", mantle: "#4f6f8f", prop: "staff" }),
  solomon: man("King Solomon", "#efe4c8", { mantle: "#6b3fa0", trim: "#e2b13a", sash: "#e2b13a", head: "crown" }), "queen-sheba": woman("The queen of Sheba", "#b5452f", "#f0d48a", { skin: "#5a3a2a", head: "veil-crown", trim: "#e2b13a", mantle: "#d99a2e" }),
  elijah: man("Elijah", "#8b7355", { hair: "long", hairColor: GREY, beard: "full", mantle: "#5a4632", prop: "staff" }), ahab: man("King Ahab", "#5a2d4a", { beard: "full", mantle: "#8f2434", trim: "#e2b13a", head: "crown" }),
  jonah: man("Jonah", "#5d8a86", { beard: "full" }), sailor: man("A sailor", "#8a6a4a", { head: "wrap", veil: "#c0563b" }), ninevite: man("A man from far away", "#8f4a6a", { head: "turban", veil: "#e0b04a", beard: "full" }),
  shadrach: man("Shadrach", "#3f6f9e", { beard: undefined }), meshach: man("Meshach", "#b5702f", { beard: undefined }), abednego: man("Abednego", "#4f8a5b", { beard: undefined }),
  "king-persia": man("The king of Persia", "#7a2a4a", { beard: "full", mantle: "#d9a13a", trim: "#e2b13a", head: "crown" }), nehemiah: man("Nehemiah", "#4a6a8a", { mantle: "#b98a4a" }), "builder-woman": woman("A builder", "#8a6f3f"), "builder-man": man("A builder", "#6f8a63"), ezra: man("Ezra", "#f1ead8", { hairColor: GREY, beard: "full", mantle: "#5a6f4a", prop: "scroll" }),
  mary: woman("Mary", "#e8ddc6", "#4a78b0", { mantle: "#4a78b0", trim: "#e8ddc6" }), "joseph-nazareth": man("Joseph", "#8a6a4a", { mantle: "#4f6a45", prop: "staff" }), shepherd: man("A shepherd", "#a98a62", { head: "wrap", veil: "#d9cba9", prop: "staff" }),
  magus: man("A wise man", "#6b3fa0", { beard: "full", hairColor: GREY, mantle: "#d9a13a", trim: "#e2b13a", head: "crown", prop: "jar" }), magus2: man("A wise man", "#1f6f6a", { skin: "#5a3a2a", mantle: "#b5452f", trim: "#e2b13a", head: "turban", prop: "jar" }), herod: man("King Herod", "#5a1f2f", { beard: "full", mantle: "#2a2a35", trim: "#e2b13a", head: "crown" }),
  "jesus-boy": child("Jesus", "#f3ecdc", { skin: "#a6734d", hairColor: BROWN, sash: "#b8893c" }), jesus: man("Jesus", "#f3ecdc", { skin: "#a6734d", hair: "long", hairColor: BROWN, beard: "short", mantle: "#b5562f", trim: "#e6c98a", sash: "#b8893c" }, 1.2),
  teacher: man("A teacher", "#3f4f6a", { hairColor: GREY, beard: "full", head: "wrap", prop: "scroll" }), "john-baptist": man("John the Baptist", "#8a6238", { hair: "long", beard: "full", sash: "#4a2f1a" }), disciple: man("A follower", "#7f8f63"),
  peter: man("Peter", "#4f7f9c", { skin: "#a6734d", beard: "full", build: "broad", mantle: "#c9b07a" }), andrew: man("Andrew", "#8a9b58"), philip: man("Philip", "#a8693f"), "john-disciple": man("John", "#6b8f7a", { beard: undefined }), thomas: man("Thomas", "#7a5a7a"), "crowd-woman": woman("A woman in the crowd", "#b9803a", "#f0e4cc"), boy: child("The boy", "#c98a4a"),
  "hurt-man": man("The hurt man", "#a08a6a", { sash: undefined }), samaritan: man("The good Samaritan", "#2f7f7a", { mantle: "#d9b45a", head: "wrap", veil: "#e2d6bd" }), innkeeper: man("The innkeeper", "#8a5a3c", { build: "broad", beard: "full" }),
  "lost-son": man("The younger son", "#9a8262", { beard: undefined }), father: man("The father", "#7a4a6a", { hairColor: GREY, beard: "full", mantle: "#d8c39a" }), "older-son": man("The older son", "#4f6a45"),
  zacchaeus: man("Zacchaeus", "#7f3f8a", { build: "broad", trim: "#e2b13a", head: "turban", veil: "#e2b13a" }, 0.96), martha: woman("Martha", "#a85f4a"), "mary-bethany": woman("Mary of Bethany", "#5f8a7a"), lazarus: man("Lazarus", "#f1ece0", { beard: "short", head: "wrap", veil: "#f1ece0", sash: "#e2dac6" }),
  "mary-magdalene": woman("Mary Magdalene", "#8f3f4a", "#e6c9a0"), "saul-tarsus": man("Saul", "#5a3a3a", { beard: "full", mantle: "#8a2f2f" }), paul: man("Paul", "#c7b48c", { beard: "full", mantle: "#5a7f5a", prop: "scroll" }), ananias: man("Ananias", "#6f8fa8", { hairColor: GREY }), lydia: woman("Lydia", "#7a2f8a", "#d9b0e0"), silas: man("Silas", "#b9803a"), jailer: man("The jailer", "#7a2a24", { armour: true }), "john-old": man("John", "#e6dcc4", { hair: "long", hairColor: GREY, beard: "full", mantle: "#6f8a9a" }),
};
/** Anyone not listed here is already in the LTBS cast (David, Ruth, Esther, Daniel and friends). */
export function castMember(id: string): Member | undefined { return KIDS_CAST[id] ?? (CHARACTERS as Record<string, Member>)[id]; }
