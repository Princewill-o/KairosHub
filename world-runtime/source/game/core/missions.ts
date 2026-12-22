/**
 * Missions: each one takes a Kharis message out of the study and into the week. Four steps,
 * always starting with the message itself. The wording is ours, from the Bible passage;
 * it is not the preacher's words. Progress stays with the character who earned it.
 */
import { MESSAGES } from "../../../../public/kharis-messages.mjs";

export type Deed = "study" | "pray" | "read" | "talk" | "follow" | "story" | "game" | "church" | "live" | "worship" | "serve";
export interface MissionStep { do: Deed; n: number; say: string; /** Read only while this book or chapter is open. */ ref?: string }
export interface Mission { id: string; title: string; call: string; grace: number; badge: string; steps: MissionStep[] }
/** How to do each kind of step, and where to go for it. */
export const HOW: Record<Deed, { hint: string; tag: string; place: string }> = {
  study: { hint: "Open the message and finish its study.", tag: "Message", place: "" }, pray: { hint: "Phone, then Prayer. Take your time.", tag: "Prayer", place: "" }, read: { hint: "Open your Bible and read the chapter.", tag: "Bible", place: "" },
  talk: { hint: "Walk up to somebody and talk with them.", tag: "Outreach", place: "outreach conversation" }, follow: { hint: "Go back to somebody you met, or message them.", tag: "Outreach", place: "outreach conversation" }, story: { hint: "Finish a Bible story chapter in LTBS World.", tag: "Story", place: "LTBS Bible story" },
  game: { hint: "Play a Scripture game.", tag: "Games", place: "" }, church: { hint: "Go to a service at Kharis Church.", tag: "Explore", place: "Visit Kharis Church" }, live: { hint: "Live it out in a Kairos Life decision, or answer well in a sermon game.", tag: "Life", place: "" }, worship: { hint: "Go to church and choose Worship from your moves.", tag: "Explore", place: "Visit Kharis Church" }, serve: { hint: "Take a serving challenge in the Kharis hub.", tag: "Serve", place: "Visit Kharis Church" },
};
const s = (d: Deed, n: number, say: string, ref?: string): MissionStep => ({ do: d, n, say, ...(ref ? { ref } : {}) });
const m = (id: string, title: string, call: string, badge: string, grace: number, ...rest: MissionStep[]): Mission => ({ id, title, call, badge, grace, steps: [s("study", 1, "Study the message"), ...rest] });
export const MISSIONS: Mission[] = [
  m("christmas-right", "Bring someone home", "God came all the way down to bring you into his family. Go and find somebody who feels outside it.", "Homebringer", 120, s("read", 1, "Read Galatians 4", "GAL 4"), s("talk", 2, "Talk with two people about why Jesus came"), s("church", 1, "Go to a service")),
  m("little-things", "Faithful in little", "Small things, done well, when nobody is keeping score.", "Faithful", 100, s("read", 1, "Read Luke 16", "LUK 16"), s("follow", 1, "Follow up one person you already met"), s("serve", 1, "Finish one serving challenge")),
  m("instruction", "Teachable", "One instruction, taken seriously, can save you years.", "Teachable", 100, s("read", 1, "Read Proverbs 8", "PRO 8"), s("live", 1, "Make one decision that lives out what you know"), s("pray", 1, "Pray for wisdom")),
  m("spirit-and-truth", "True worship", "God is looking for worship that is alive and true.", "True worshipper", 110, s("read", 1, "Read John 4", "JHN 4"), s("worship", 1, "Worship at church"), s("pray", 2, "Pray twice")),
  m("three-days", "Point to the Lamb", "John's whole job was to point away from himself.", "Signpost", 120, s("read", 1, "Read John 1", "JHN 1"), s("talk", 3, "Talk with three people"), s("follow", 1, "Follow up with one of them")),
  m("post-tenebras-lux", "Light after darkness", "Somebody near you thinks the dark is the ending. It isn't.", "Lightbearer", 120, s("read", 1, "Read Isaiah 60", "ISA 60"), s("pray", 1, "Pray for somebody in a hard season"), s("talk", 2, "Encourage two people")),
  m("let-the-bible-live", "Let it read you", "The word of God is alive. Give it room.", "Living word", 110, s("read", 3, "Read three chapters"), s("game", 1, "Play a Scripture game"), s("live", 1, "Make one decision with it")),
  m("portraits-1", "Go deeper", "A moment with God is good. A life with God is better.", "Deep roots", 100, s("read", 1, "Read Colossians 2", "COL 2"), s("pray", 2, "Pray twice"), s("church", 1, "Go to a service")),
  m("portraits-2", "Who do you say he is?", "Everybody has an opinion about Jesus. Say yours out loud.", "Confessor", 110, s("read", 1, "Read Matthew 16", "MAT 16"), s("talk", 2, "Tell two people who Jesus is to you"), s("live", 1, "Make one decision that shows it")),
  m("portraits-3", "Look for him on every page", "You can hear the Bible every week and still miss Jesus.", "Watchful", 110, s("read", 1, "Read Acts 13", "ACT 13"), s("story", 1, "Finish a Bible story chapter"), s("game", 1, "Play a Scripture game")),
  m("portraits-4", "One family", "Christ makes one family out of strangers.", "Family maker", 120, s("read", 1, "Read Philippians 3", "PHP 3"), s("talk", 3, "Get to know three strangers"), s("serve", 1, "Finish one serving challenge")),
  m("portraits-5", "Keep looking", "You become like what you look at.", "Changed", 120, s("read", 1, "Read 2 Corinthians 3", "2CO 3"), s("worship", 1, "Worship at church"), s("live", 1, "Make one decision that looks like Jesus")),
  m("eternally-blessed", "Stand on what happened", "Faith stands on what God did in history. You're allowed to think about it.", "Steadfast", 110, s("read", 1, "Read 1 Timothy 3", "1TI 3"), s("game", 2, "Play two Scripture games"), s("talk", 1, "Answer somebody's honest question")),
  m("deity-of-christ", "Honour the Son", "Jesus claimed to be equal with the Father, and called witnesses. Be one.", "Witness", 120, s("read", 1, "Read John 5", "JHN 5"), s("talk", 2, "Be a witness to two people"), s("church", 1, "Go to a service")),
];
export interface MissionSave { active: string | null; got: Record<string, number[]>; done: Record<string, string> }
export const MISSIONS_KEY = "kairos-missions-v1", MISSION_EVENT = "kairos-missions";
const blank = (): MissionSave => ({ active: null, got: {}, done: {} });
export const missionById = (id: string | null | undefined) => MISSIONS.find((x) => x.id === id) ?? null;
export function readMissions(storage: Pick<Storage, "getItem"> = localStorage): MissionSave { try { const v = JSON.parse(storage.getItem(MISSIONS_KEY) ?? "null"); return v && typeof v === "object" ? { active: missionById(v.active) ? v.active : null, got: v.got && typeof v.got === "object" ? v.got : {}, done: v.done && typeof v.done === "object" ? v.done : {} } : blank(); } catch { return blank(); } }
export const writeMissions = (v: MissionSave, storage: Pick<Storage, "setItem"> = localStorage) => { try { storage.setItem(MISSIONS_KEY, JSON.stringify(v)); } catch { /* This visit only. */ } };
export const countsFor = (v: MissionSave, x: Mission) => x.steps.map((_, i) => v.got[x.id]?.[i] ?? 0);
export const stepNow = (v: MissionSave, x: Mission) => { const got = countsFor(v, x), i = x.steps.findIndex((st, k) => got[k] < st.n); return i < 0 ? null : i; };
/** Takes on a mission. A study you have already finished counts. */
export function startMission(v: MissionSave, id: string, studied = false): MissionSave { const x = missionById(id); if (!x || v.done[id]) return v; const got = countsFor(v, x); if (studied) got[0] = Math.max(got[0], x.steps[0].n); return { ...v, active: id, got: { ...v.got, [id]: got } }; }
/** Something happened in the game. Steps can be done in any order; only the mission you are on moves. */
export function deed(v: MissionSave, what: Deed, about = "", today = new Date().toISOString().slice(0, 10)): { save: MissionSave; step: MissionStep | null; finished: Mission | null } {
  const x = missionById(v.active); if (!x) return { save: v, step: null, finished: null };
  const got = countsFor(v, x), i = x.steps.findIndex((st, k) => st.do === what && got[k] < st.n && (what !== "study" || about === x.id) && (!st.ref || st.ref === about)); if (i < 0) return { save: v, step: null, finished: null };
  got[i]++; const all = x.steps.every((st, k) => got[k] >= st.n);
  return { save: { active: all ? null : v.active, got: { ...v.got, [x.id]: got }, done: all ? { ...v.done, [x.id]: today } : v.done }, step: x.steps[i], finished: all ? x : null };
}
/** What to suggest next: the newest message with a mission not yet finished. */
export const nextMission = (v: MissionSave) => missionById(MESSAGES.map((x: { id: string }) => x.id).find((id: string) => missionById(id) && !v.done[id]));
/** Called from wherever the deed happens. The missions panel and the goal on screen listen for the event. */
export function did(what: Deed, about = "") { const r = deed(readMissions(), what, about); if (!r.step) return; writeMissions(r.save); window.dispatchEvent(new CustomEvent(MISSION_EVENT, { detail: r })); }
