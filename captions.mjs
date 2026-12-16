import fs from "node:fs";
// Short reading groups, keeping numbers, units and punctuation together.
export function phrases(text) {
  const words = text.trim().split(/\s+/);
  if (words.length < 5 && text.length <= 25) return [text];
  const out = [];
  for (let i = 0; i < words.length;) {
    let j = i + 1;
    while (j < words.length && j - i < 5) {
      const next = words.slice(i, j + 1).join(" ");
      if (j - i >= 2 && words.length - j > 1 && /[?!.…,]$/.test(words[j - 1]))
        break;
      if (next.length > 23 && j - i > 1 && words.length - j > 1) break;
      if (words.length - j === 2 && j - i >= 3) break;
      j++;
    }
    if (
      words.length - j === 1 ||
      (/\d$/.test(words[j - 1]) &&
        /^(shares?|points?|rupaye|crore|lakh|percent)\b/i.test(words[j]))
    )
      j++;
    if (words.length - j === 1) j++;
    out.push(words.slice(i, j).join(" "));
    i = j;
  }
  return out;
}
// Generated speech is mono PCM16. Snap estimated phrase cuts to low energy
// windows without sending the recording to a transcription service.
export function captionCues(text, count, audio, spokenFrames = count) {
  const parts = phrases(text);
  if (!audio || count < parts.length * 13 || parts.length < 2)
    return [{ frame: 0, text }];
  const data = fs.readFileSync(audio);
  const offset = data.indexOf("data", 12) + 8;
  const samples = (data.length - offset) >> 1;
  const energy = (f) => {
    const center = Math.floor((samples * f) / spokenFrames);
    const radius = Math.ceil((samples / spokenFrames) * 0.55);
    let sum = 0;
    for (
      let i = Math.max(0, center - radius);
      i < Math.min(samples, center + radius);
      i += 4
    )
      sum += Math.abs(data.readInt16LE(offset + i * 2));
    return sum / radius;
  };
  const weights = parts.map((s) => s.replace(/[,.?!]/g, "").length + 2);
  const total = weights.reduce((a, b) => a + b, 0);
  let prev = 0,
    acc = 0;
  return parts.map((text, i) => {
    const ideal = Math.round((spokenFrames * acc) / total);
    acc += weights[i];
    if (!i) return { text, frame: 0 };
    const lo = prev + 13,
      hi = count - (parts.length - i) * 13;
    let frame = Math.max(lo, Math.min(ideal, hi)),
      score = Infinity;
    for (let f = Math.max(lo, ideal - 8); f <= Math.min(hi, ideal + 8); f++) {
      const cost = Math.log(25 + energy(f)) + 0.045 * (f - ideal) ** 2;
      if (cost < score) {
        score = cost;
        frame = f;
      }
    }
    prev = frame;
    return { text, frame };
  });
}
