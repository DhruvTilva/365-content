export const series = [
  "Market in 60 Seconds",
  "The Hidden Story",
  "Terminal365 Hacks",
  "Market Mysteries",
  "What Nobody Noticed",
];
export const modern = ["inaya", "M4", "F5"];
export const voiceNames = {
  inaya: "Inaya · Conversational",
  M4: "M4 · Warm male",
  F5: "F5 · Soft female",
};
export const rates = { Relaxed: 0.95, Conversational: 1, Brisk: 1.06 };
export const voices = [...modern, "hf_beta", "hf_alpha", "hm_omega", "hm_psi"];
export const defaults = {
  duration: 60,
  provider: "Codex",
  style: "Auto",
  voice: voices[0],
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
