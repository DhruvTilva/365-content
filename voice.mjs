import { acting } from "./cast.mjs";
import { budgetFor, StoryTooLong } from "./runtime.mjs";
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
import { analysisTerms } from "./market-speech.mjs";
function readingFor(s) {
  if (s.reading && s.reading !== "Auto") return s.reading;
  if (/[?？]$/.test(s.speech.trim())) return "Question";
  if (/₹|%|रुपय|करोड़|लाख|परसेंट|प्रतिशत|दशमलव/.test(s.speech)) return "Numbers";
  return "Explain";
}
const storyProfiles = {
  "Young man": ["M4", 1],
  "Mature woman": ["F2", 0.94],
  "Young woman": ["F5", 1],
  "Mature man": ["M1", 0.95],
  Friend: ["M3", 1.02],
};
export function lineFor(p, s) {
  const role =
    p.series === 1 &&
    p.castVoices &&
    p.format !== "Narrator" &&
    genders.includes(p.voice) &&
    !p.audio
      ? storyProfiles[s.storyVoice]
      : null;
  const actorName =
    p.castVoices && genders.includes(p.voice) && !p.audio
      ? actorFor(p, s)
      : null;
  const actor =
    p.series === 3 && actorName === "Aam Investor"
      ? { ...acting[actorName], voice: "M4", secondary: "M3", blend: 0.16 }
      : acting[actorName];
  const mix = actor?.secondary ? [actor.secondary, actor.blend] : null;
  const [voice, base] =
      role ??
      (actor
        ? [actor.voice, actor.speed]
        : guestLine(p, s)
          ? p.voice === "Male"
            ? ["inaya", 1]
            : ["M4", 1.01]
          : profile(p)),
    speed =
      !actor &&
      !role &&
      p.series !== 1 &&
      genders.includes(p.voice) &&
      !dialogue(p) &&
      voice !== "inaya"
        ? base * (rates[p.pace] ?? 1)
        : base,
    text = pronunciation(s.speech, {
      ...(p.series === 4 && !p.audio ? analysisTerms : {}),
      ...(voice === "inaya" ? { बाज़ार: "बाजार", क्लोज़: "क्लोज" } : {}),
      ...p.dictionary,
    });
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
    : p.series === 1 && genders.includes(p.voice)
      ? (rates[p.pace] ?? 1)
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
// Only correct unusually fast or drawn-out takes. Short replies have too
// little material for a reliable estimate. Work from expanded spoken words.
export function lineRate(p, scene, seconds, text) {
  const rate = speakingRate(p);
  if (p.audio || !text || !(seconds > 0)) return rate;
  const words = text.match(/[\p{L}\p{M}\p{N}]+/gu)?.length ?? 0;
  if (words < 5) return rate;
  const figures = /रुपय|हज़?ार|करोड़|परसेंट|प्रतिशत|लाख|दशमलव|सौ/.test(text);
  if (
    ![1, 3].includes(p.series) &&
    !dialogue(p) &&
    !figures &&
    readingFor(scene) !== "Numbers"
  )
    return rate;
  const measured = words / seconds;
  const reflective =
    scene.lessonStart ||
    ["Numbers", "Reveal"].includes(readingFor(scene)) ||
    (figures && readingFor(scene) !== "Question");
  const min = reflective ? 1.95 : 2.2,
    max = reflective ? 2.95 : p.series === 3 ? 3.25 : 3.45;
  const adjustment =
    measured > max ? max / measured : measured < min ? min / measured : 1;
  return Number((rate * Math.max(0.92, Math.min(1.06, adjustment))).toFixed(4));
}
export function timing(p, scenes, seconds, audio = []) {
  const rate = speakingRate(p);
  const rates = seconds.map((s, i) =>
    lineRate(p, scenes[i], s, audio[i]?.text),
  );
  const spoken = seconds.map((s, i) => s / rates[i]);
  const defaultBeat = genders.includes(p.voice)
    ? delivery[p.series ?? 0].pause
    : 0.13;
  const pause = scenes.map((s, i) => {
    const beat = p.castVoices
      ? (acting[actorFor(p, s)]?.beat ?? defaultBeat)
      : defaultBeat;
    const following = scenes[i + 1];
    if (
      dialogue(p) &&
      following &&
      !following.storyStart &&
      s.kind !== "clue" &&
      following.kind !== "clue" &&
      guestLine(p, s) !== guestLine(p, following) &&
      !/…$/.test(s.speech.trim())
    ) {
      if (readingFor(following) === "Reveal") return 0.24;
      return readingFor(s) === "Question" ? 0.12 : 0.085;
    }
    if (!p.audio && p.series === 3) {
      const next = scenes[i + 1];
      if (!next) return 0.34;
      if (s.kind === "clue" && readingFor(s) === "Question") return 0.52;
      if (next.kind === "clue" && readingFor(next) === "Reveal") return 0.38;
      if (guestLine(p, s) !== guestLine(p, next)) return 0.14;
      if (readingFor(s) === "Numbers") return 0.2;
      if (readingFor(s) === "Question") return 0.25;
      return readingFor(s) === "Reveal" ? 0.24 : 0.12;
    }
    if (!p.audio && p.series === 1) {
      const next = scenes[i + 1];
      if (!next) return Math.max(0.42, s.pauseAfter ?? 0);
      if (next.lessonStart) return Math.max(0.55, s.pauseAfter ?? 0);
      if (s.lessonStart) return Math.max(0.36, s.pauseAfter ?? 0);
      if (s.pauseAfter != null) return s.pauseAfter;
      if (/…$/.test(s.speech.trim())) return 0.36;
      if (s.storyVoice !== next.storyVoice)
        return readingFor(s) === "Question" ? 0.3 : 0.23;
      if (
        readingFor(s) === "Explain" &&
        readingFor(next) === "Explain" &&
        /[।.!]$/.test(s.speech.trim())
      )
        return 0.16;
    }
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
  if (duration > budgetFor(p.series))
    throw new StoryTooLong(duration, p.series);
  return { rate, rates, counts, duration };
}
