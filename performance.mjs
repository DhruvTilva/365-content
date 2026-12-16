export const intentions = [
  "Auto",
  "Relaxed",
  "Explain",
  "Question",
  "Concern",
  "Reveal",
  "Playful",
  "Encourage",
];
// Keep existing storyboards usable without restoring hand or prop poses.
export function direction(value) {
  if (value === "Point") return "Explain";
  if (value === "Signature") return "Relaxed";
  return value;
}
export function intentFor(s) {
  const intent = direction(s.intent);
  if (intent && intent !== "Auto") return intent;
  const text = s.speech.trim();
  if (
    /नुकसान|जोखिम|गिरावट|घोटाला|सावधान|दिवालिया|धोखा|खतरा|fraud|loss|risk/i.test(
      text,
    )
  )
    return "Concern";
  if (s.reading === "Aside") return "Playful";
  if (s.reading === "Reveal") return "Reveal";
  if (
    /यहाँ देख|यहां देख|इस आँकड़े|इस आंकड़े|इस नंबर|इस चार्ट|ध्यान दो|look here|this (chart|number)/i.test(
      text,
    )
  )
    return "Explain";
  if (/गुणा|जोड़ो|भाग दो|मान लो|उदाहरण|multiply|suppose/i.test(text))
    return "Explain";
  if (s.reading === "Question" || /[?？]$/.test(text)) return "Question";
  if (/शाबाश|बिल्कुल सही|well done|you got it/i.test(text)) return "Encourage";
  if (s.reading === "Numbers" || s.reading === "Explain") return "Explain";
  return "Relaxed";
}
export function emphasisFrame(levels, intent) {
  // Pick one voiced beat, biased toward the end of questions and reveals.
  const target = ["Question", "Reveal", "Encourage"].includes(intent)
    ? 0.68
    : 0.4;
  let best = -1,
    score = 0;
  for (let i = 0; i < levels.length; i++) {
    const t = (i + 0.5) / levels.length;
    const value =
      levels[i] * (1 - Math.abs(t - target)) * Math.min(1, t * 6, (1 - t) * 6);
    if (value > score) {
      best = i;
      score = value;
    }
  }
  return best;
}
export function expressionAmount(t, seconds, peak) {
  if (peak === -1 || t <= 0 || t >= 1) return 0;
  const distance =
    peak == null
      ? Math.abs(t - 0.46) * 2.7
      : Math.max(0, Math.abs(seconds - peak / 30) - 0.16) / 0.62;
  const u = Math.min(1, Math.max(0, 1 - distance), t * 6, (1 - t) * 6);
  return u * u * (3 - 2 * u);
}
