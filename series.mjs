import { illustrated } from "./story.mjs";
import {
  portraitNames,
  suggestedRoles,
  supportFor,
  topicHost,
} from "./cast.mjs";
export { casts } from "./cast.mjs";
export const series = [
  "Market Wrap",
  "The Real Story",
  "Terminal365 Hacks",
  "Market Mysteries",
  "What Nobody Noticed",
];
export const readings = [
  "Auto",
  "Explain",
  "Question",
  "Numbers",
  "Reveal",
  "Aside",
];
export const genders = ["Female", "Male"];
// The speed here is native synthesis speed. Leave time for syllables and breaths.
export const delivery = [
  {
    Female: ["F2", 1.0],
    Male: ["M1", 0.98],
    pause: 0.13,
    tone: "Report the change with energy. Slow down for the key figure and explain who feels it. A playful aside can clear up a common mix-up.",
    sample: "मान लो, गैस का खर्च दस परसेंट बढ़ गया। अब ये बोझ किस पर आएगा?",
  },
  {
    Female: ["F3", 1.01],
    Male: ["M5", 1.06],
    pause: 0.22,
    tone: "Warm, like talking to a close friend. Pause before a hard choice.",
    sample: "आज तो एक क्लिक में शेयर खरीद लेते हैं। तब एक फ़ोन करना पड़ता था।",
  },
  {
    Female: ["F5", 1.01],
    Male: ["M4", 0.99],
    pause: 0.16,
    tone: "Friendly and patient. Give one step at a time, like guiding a friend.",
    sample: "ऊपर वाली घंटी दिख रही है? उस पर टैप करो, फिर अपना भाव डालो।",
  },
  {
    Female: ["inaya", 1],
    Male: ["M3", 0.96],
    pause: 0.19,
    tone: "Curious and playful. Leave a beat for the listener to guess.",
    sample: "शेयर का भाव आधा हो गया। तो क्या तुम्हारे पैसे भी आधे हो गए?",
  },
  {
    Female: ["F1", 1.04],
    Male: ["M2", 1.01],
    pause: 0.18,
    tone: "Warm and curious. Ask a simple question, pause, then explain the surprise like a friend.",
    sample: "बिक्री तो बढ़ गई। फिर भी मुनाफ़ा कम कैसे हो गया?",
  },
];
export const modern = [
  ...new Set(delivery.flatMap((d) => genders.map((g) => d[g][0]))),
];
export const genderOf = (v) =>
  v === "Male" || /^(M[1-5]|hm_)/.test(v) ? "Male" : "Female";
export function profile(p) {
  const d = delivery[p.series ?? 0];
  return genders.includes(p.voice) ? d[p.voice] : [p.voice, 1.07];
}
export const disclosure = "Narration is AI-generated.";
export const outroDisclosure = "The Bull’s closing voice is AI-generated.";
export function postCaption(p, text) {
  const credit = p.audio
    ? p.output?.logoStart != null && p.output.bull !== false
      ? outroDisclosure
      : null
    : disclosure;
  return !credit || text.includes(credit)
    ? text
    : text.trimEnd() + "\n\n" + credit;
}
export const rates = { Relaxed: 0.95, Conversational: 1, Brisk: 1.06 };
export const voices = [
  ...genders,
  ...modern,
  "hf_beta",
  "hf_alpha",
  "hm_omega",
  "hm_psi",
];
export const defaults = {
  provider: "Codex",
  style: "Auto",
  format: "Auto",
  characters: "Auto",
  supporting: "Auto",
  castVoices: false,
  voice: "Female",
  pace: "Conversational",
  color: "#2563EB",
  music: false,
  draft: false,
  dictionary: {},
};
export const weights = {
  Facts: 25,
  Story: 20,
  Visuals: 20,
  Voice: 15,
  Originality: 10,
  Clarity: 5,
  Brand: 5,
};

export const formats = ["Auto", "Dialogue", "Narrator"];
export const dialogue = (p) =>
  !p.audio &&
  !illustrated(p) &&
  (p.characters === "Off" || supportFor(p) !== "Off") &&
  genders.includes(p.voice) &&
  (p.format === "Dialogue" ||
    ((p.format ?? "Auto") === "Auto" && p.series === 3));
export const guestLine = (p, s) =>
  dialogue(p) &&
  (s.speaker === "Guest" ||
    ((!s.speaker || s.speaker === "Auto") && /[?？]$/.test(s.speech.trim())));

// Use the same role resolution for scene controls, speech and rendering.
export function castPair(p) {
  const [primary, fallback] = suggestedRoles(p);
  if (illustrated(p)) return [null, null];
  if (!primary || p.characters === "Bull & Bear") return [primary, fallback];
  const support = supportFor(p);
  const scenes = p.plan?.scenes ?? [];
  const named = (s) => portraitNames.includes(s.character);
  const assigned = scenes.find(
    (s) =>
      named(s) &&
      s.speaker !== "Guest" &&
      !guestLine(p, s) &&
      (!Array.isArray(support) || !support.includes(s.character)),
  );
  const host =
    [0, 2, 4].includes(p.series) || portraitNames.includes(p.characters)
      ? primary
      : (assigned?.character ?? primary);
  if (support === "Off" || !fallback) return [host, null];
  const allowed = (name) =>
    name !== host && (support === "Auto" || support.includes(name));
  const guest = scenes.find(
    (s) =>
      named(s) &&
      allowed(s.character) &&
      (s.speaker === "Guest" || guestLine(p, s)),
  );
  return [host, guest?.character ?? (allowed(fallback) ? fallback : primary)];
}

export function sceneChoices(p) {
  const support = supportFor(p);
  if (support === "Auto") return portraitNames;
  const [host] = castPair(p);
  return host ? [host, ...(Array.isArray(support) ? support : [])] : [];
}

export function actorFor(p, s) {
  if (illustrated(p) || p.characters === "Off") return null;
  const [host, guest] = castPair(p);
  if (
    s.speaker === "Host" &&
    ([0, 2, 4].includes(p.series) || portraitNames.includes(p.characters))
  )
    return host;
  const support = supportFor(p);
  const permitted = (name) =>
    name === host ||
    support === "Auto" ||
    (Array.isArray(support) && support.includes(name));
  if (portraitNames.includes(s.character) && permitted(s.character))
    return s.character;
  if (!guest || !(guestLine(p, s) || s.speaker === "Guest")) return host;
  if (p.series === 3) return guest;
  const specialist =
    ![1, 2].includes(p.series) &&
    topicHost([s.title, s.caption, s.speech].join(" "));
  return specialist && specialist !== host && permitted(specialist)
    ? specialist
    : guest;
}
// The visual cast is independent from the number of voices.
export function castFor(p, s, i) {
  if (s.kind !== "dial" || p.characters === "Off" || s.character === "Hide")
    return null;
  if (portraitNames.includes(s.character)) return actorFor(p, s);
  if (p.characters === "Bull & Bear") return p.characters;
  if (portraitNames.includes(p.characters)) return actorFor(p, s);
  const end = i === p.plan.scenes.length - 1;
  const reaction = /[?？!]$/.test(s.speech.trim());
  if (
    s.character !== "Show" &&
    i !== 0 &&
    !end &&
    !reaction &&
    s.reading !== "Reveal"
  )
    return null;
  return actorFor(p, s);
}
export const showCast = (p, s, i) => Boolean(castFor(p, s, i));
