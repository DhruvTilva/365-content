import fs from "node:fs";
import { locationFor } from "./story.mjs";

// Original mono underscore and Foley. Keep only one second in memory.
export function storyBed(file, scenes, counts, signal, series = 1) {
  const fd = fs.openSync(file, "w"),
    chunk = Buffer.alloc(48000);
  let seed = 27,
    low = 0,
    offset = 0;
  const tone = (hz, t) => Math.sin(2 * Math.PI * hz * t);
  try {
    for (const [i, s] of scenes.entries()) {
      const mystery = series === 3;
      const place = s.kind === "illustration" ? locationFor(s) : "";
      const n = counts[i] * 800,
        photo =
          place === "Beach" && /photo|tasveer|फोटो/i.test(s.caption + s.speech);
      const notes =
        s.intent === "Concern" ? [110, 164.81, 261.63] : [146.83, 220, 369.99];
      for (let j = 0; j < n; j++) {
        if (j % 24000 === 0) signal.throwIfAborted();
        const t = j / 24000,
          at = (j + offset) / 24000;
        const fade = Math.min(1, j / 5100, (n - j) / 5100);
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
        const noise = seed / 2147483648 - 1;
        low += 0.14 * (noise - low);
        let sample =
          0.011 *
          (tone(notes[0], at) + tone(notes[1], at) + tone(notes[2], at) * 0.6) *
          (0.68 + 0.3 * tone(0.21, at));
        if (mystery) {
          // Subtle pulse during the question, then a short resolving chord.
          const hit = at % 0.72;
          sample =
            0.011 * tone(98, at) * (0.55 + 0.35 * tone(0.25, at)) +
            0.023 * tone(147, hit) * Math.exp(-7 * hit);
          if (s.kind === "clue") {
            if (s.reading === "Reveal") {
              const elapsed = t - (0.28 * n) / 24000;
              sample =
                elapsed < 0
                  ? 0
                  : 0.024 *
                    (tone(392, elapsed) +
                      tone(493.88, elapsed) +
                      tone(587.33, elapsed)) *
                    Math.exp(-3.5 * elapsed);
            } else sample += 0.04 * noise * Math.exp(-68 * (t % 0.72));
          }
        }
        if (place === "Beach")
          sample += 0.041 * low * (0.7 + 0.3 * tone(0.32, t));
        if (photo && j / n > 0.72)
          sample += noise * 0.11 * Math.exp((-45 * (j / n - 0.72) * n) / 24000);
        if (place === "Train" || place === "Highway")
          sample +=
            0.014 * tone(57, t) + 0.047 * low * Math.exp(-21 * (t % 0.34));
        if (place === "Savings" && t > 0.24)
          sample +=
            0.026 * (tone(1046, t) + tone(1568, t)) * Math.exp(-6 * (t - 0.24));
        if (place === "Calendar") sample += 0.025 * low * (1 + tone(6, t));
        chunk.writeInt16LE(Math.round(sample * fade * 32767), 2 * (j % 24000));
        if (j % 24000 === 23999 || j === n - 1)
          fs.writeSync(fd, chunk, 0, 2 * (1 + (j % 24000)));
      }
      offset += n;
    }
  } finally {
    fs.closeSync(fd);
  }
}
