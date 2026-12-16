export const series = [
  "Market in 60 Seconds",
  "The Hidden Story",
  "Terminal365 Hacks",
  "Market Mysteries",
  "What Nobody Noticed",
];
export const genders = ["Female", "Male"];
// The speed here is native synthesis speed. Leave time for syllables and breaths.
export const delivery = [
  {
    Female: ["F2", 1.0],
    Male: ["M1", 1.04],
    pause: 0.13,
    tone: "Clear and direct. Lead with the move, then give the numbers room.",
    sample: "बाज़ार बंद होने तक क्या बदला? चलो, पहले निफ़्टी को देखते हैं।",
  },
  {
    Female: ["F3", 1.05],
    Male: ["M5", 1.02],
    pause: 0.22,
    tone: "Warm and reflective. Pause before the turning point.",
    sample: "ज़रा पीछे चलते हैं। ये बात है उस दौर की, जब ट्रेडिंग स्क्रीन पर आई थी।",
  },
  {
    Female: ["F5", 1.01],
    Male: ["M4", 0.99],
    pause: 0.16,
    tone: "Friendly and patient. Give one step at a time, like guiding a friend.",
    sample: "अपने डैशबोर्ड पर दाईं तरफ़ देखो। दिख रहा है मार्केट ओवरव्यू?",
  },
  {
    Female: ["inaya", 1],
    Male: ["M3", 0.89],
    pause: 0.19,
    tone: "Curious and playful. Leave a beat for the listener to guess.",
    sample: "एक बात बताओ, शेयर का भाव आधा हो गया। तो क्या तुम्हारे पैसे भी आधे हो गए?",
  },
  {
    Female: ["F1", 1.04],
    Male: ["M2", 1.01],
    pause: 0.18,
    tone: "Quiet and precise. Let the comparison reveal the surprise.",
    sample: "एक छोटी सी बात रह गई। दोनों की शुरुआत अलग लेवल से हुई थी।",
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
export function postCaption(p, text) {
  return p.audio || text.includes(disclosure)
    ? text
    : text.trimEnd() + "\n\n" + disclosure;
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
  duration: 60,
  provider: "Codex",
  style: "Auto",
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
