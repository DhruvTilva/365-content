import { acting } from "./cast.mjs";
import { storySeconds, StoryTooLong } from "./runtime.mjs";
import fs from "node:fs";
import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import {
  actorFor,
  rates,
  modern,
  delivery,
  profile,
  genders,
  guestLine,
  dialogue,
} from "./series.mjs";

const cache = "data/voice-cache";
const version = createHash("sha256")
  .update(fs.readFileSync("tools/narrate.py"))
  .update(fs.readFileSync("tools/speak.py"))
  .digest("hex");
import { pronunciation } from "./pronunciation.mjs";
export { pronunciation };
function readingFor(s) {
  if (s.reading && s.reading !== "Auto") return s.reading;
  if (/[?？]$/.test(s.speech.trim())) return "Question";
  if (/₹|%|रुपय|करोड़|लाख|परसेंट|प्रतिशत|दशमलव/.test(s.speech)) return "Numbers";
  return "Explain";
}
export function lineFor(p, s) {
  const actor =
    p.castVoices && genders.includes(p.voice) && !p.audio
      ? acting[actorFor(p, s)]
      : null;
  const mix = actor?.secondary ? [actor.secondary, actor.blend] : null;
  const [voice, base] = actor
      ? [actor.voice, actor.speed]
      : guestLine(p, s)
        ? p.voice === "Male"
          ? ["inaya", 1]
          : ["M4", 1.01]
        : profile(p),
    speed =
      !actor && genders.includes(p.voice) && !dialogue(p) && voice !== "inaya"
        ? base * (rates[p.pace] ?? 1)
        : base,
    text = pronunciation(
      s.speech,
      voice === "inaya"
        ? { बाज़ार: "बाजार", क्लोज़: "क्लोज", ...p.dictionary }
        : p.dictionary,
    );
  const reading = readingFor(s);
  const beat = actor?.beat ?? delivery[p.series ?? 0].pause;
  const take = modern.includes(voice) ? s.take || 0 : 0;
  const key = createHash("sha256")
    .update(
      JSON.stringify([text, voice, take, speed, reading, beat, mix, version]),
    )
    .digest("hex");
  return {
    text,
    voice,
    mix,
    speed,
    take,
    reading,
    beat,
    file: cache + "/" + key + ".wav",
  };
}
export async function record(p, scenes, signal, progress = () => {}) {
  fs.mkdirSync(cache, { recursive: true });
  const audio = scenes.map((s) => lineFor(p, s));
  const missing = [
    ...new Map(
      audio.filter((a) => !fs.existsSync(a.file)).map((a) => [a.file, a]),
    ).values(),
  ];
  let complete = audio.length - missing.length;
  progress("Narration", complete, audio.length);
  if (!missing.length) return audio;
  const [voice] = profile(p);
  const next = modern.includes(voice);
  const input = next
    ? {
        lines: missing
          .sort((a, b) => a.voice.localeCompare(b.voice))
          .map((a) => [
            a.text,
            a.take,
            a.file,
            a.voice,
            a.speed,
            a.reading,
            a.beat,
            a.mix,
          ]),
      }
    : missing.map((a) => [a.text, a.voice, a.file + ".tmp.wav"]);
  signal.throwIfAborted();
  const child = spawn(
    process.platform === "win32"
      ? ".venv/Scripts/python.exe"
      : ".venv/bin/python",
    [next ? "tools/narrate.py" : "tools/speak.py"],
    { signal, windowsHide: true },
  );
  let error = "",
    written = 0;
  child.stdin.on("error", () => {});
  child.stderr.on("data", (chunk) => (error = (error + chunk).slice(-1000)));
  const result = new Promise((resolve, reject) => {
    child.once("error", reject);
    child.once("close", (status) =>
      status === 0
        ? resolve()
        : reject(
            Error(
              error ||
                "Voice failed. Run npm run setup to restore voice assets.",
            ),
          ),
    );
  });
  createInterface({ input: child.stdout }).on("line", (line) => {
    if (!Number.isFinite(parseFloat(line)) || written >= missing.length) return;
    const file = missing[written++].file;
    if (!next && fs.existsSync(file + ".tmp.wav"))
      fs.renameSync(file + ".tmp.wav", file);
    progress("Narration", ++complete, audio.length);
  });
  child.stdin.end(JSON.stringify(input));
  await result;
  if (audio.some((a) => !fs.existsSync(a.file)))
    throw Error("Missing speech. Retry this take.");
  return audio;
}

// Time cuts to complete phrases. Only absorb small timing differences in the pauses.
export const speakingRate = (p) =>
  p.audio
    ? 1
    : p.castVoices && p.characters !== "Off" && genders.includes(p.voice)
      ? (rates[p.pace] ?? 1)
      : genders.includes(p.voice)
        ? profile(p)[0] === "inaya"
          ? 0.95 * (rates[p.pace] ?? 1)
          : dialogue(p)
            ? (rates[p.pace] ?? 1)
            : 1
        : (rates[p.pace] ?? 1) *
          (p.voice === "inaya" ? 0.94 : p.voice === "M4" ? 0.925 : 1);
export function timing(p, scenes, seconds) {
  const rate = speakingRate(p);
  const spoken = seconds.map((s) => s / rate);
  const defaultBeat = genders.includes(p.voice)
    ? delivery[p.series ?? 0].pause
    : 0.13;
  const pause = scenes.map((s, i) => {
    const beat = p.castVoices
      ? (acting[actorFor(p, s)]?.beat ?? defaultBeat)
      : defaultBeat;
    return p.audio
      ? 0
      : i === scenes.length - 1
        ? 0.38
        : p.series === 0 && scenes[i + 1].storyStart
          ? 0.42
          : readingFor(s) === "Question"
            ? beat + (guestLine(p, s) ? 0.04 : 0.14)
            : /[,،…]$/.test(s.speech.trim())
              ? 0.055
              : readingFor(scenes[i + 1]) === "Reveal"
                ? beat + 0.095
                : readingFor(s) === "Aside"
                  ? 0.08
                  : readingFor(s) === "Numbers"
                    ? beat + 0.045
                    : beat;
  });
  const sum = (a) => a.reduce((v, n) => v + n, 0);
  const counts = spoken.map((s, i) => Math.ceil(30 * (s + pause[i]) - 1e-7));
  if (p.audio) {
    let prev = 0,
      elapsed = 0;
    for (let i = 0; i < counts.length; i++) {
      elapsed += spoken[i];
      const end = Math.ceil(elapsed * 30 - 1e-7);
      counts[i] = end - prev;
      prev = end;
    }
  }
  const duration = sum(counts) / 30;
  if (!Number.isFinite(duration) || counts.some((n) => n < 1))
    throw Error(
      "Each shot needs at least one frame of audio. Check the recording and scene weights.",
    );
  if (duration > storySeconds) throw new StoryTooLong(duration);
  return { rate, counts, duration };
}
