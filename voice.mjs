import fs from "node:fs";
import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { rates, modern, delivery, profile, genders } from "./series.mjs";

const cache = "data/voice-cache";
const version = createHash("sha256")
  .update(fs.readFileSync("tools/narrate.py"))
  .update(fs.readFileSync("tools/speak.py"))
  .digest("hex");
export function pronunciation(speech, dictionary = {}) {
  const defaults = {
    निफ्टी: "निफ़्टी",
    Nifty: "निफ़्टी",
    Sensex: "सेंसेक्स",
    NSE: "एन एस ई",
    SEBI: "सेबी",
    IPO: "आई पी ओ",
    RBI: "आर बी आई",
    BSE: "बी एस ई",
    ETF: "ई टी एफ",
    SIP: "एस आई पी",
    GST: "जी एस टी",
  };
  let text = speech.trim().replace(/\s+/g, " ");
  for (let [key, value] of Object.entries({ ...defaults, ...dictionary }).sort(
    ([a], [b]) => b.length - a.length,
  )) {
    if (key) text = text.replaceAll(key, () => value);
    if (text.length > 600)
      throw Error("Shorten the spoken line or pronunciation substitutions");
  }
  return text;
}
export function lineFor(p, s) {
  const [voice, speed] = profile(p),
    text = pronunciation(
      s.speech,
      voice === "inaya"
        ? { बाज़ार: "बाजार", क्लोज़: "क्लोज", ...p.dictionary }
        : p.dictionary,
    );
  const take = modern.includes(voice) ? s.take || 0 : 0;
  const key = createHash("sha256")
    .update(JSON.stringify([text, voice, take, speed, version]))
    .digest("hex");
  return { text, voice, take, file: cache + "/" + key + ".wav" };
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
  const [voice, speed] = profile(p);
  const next = modern.includes(voice);
  const input = next
    ? { voice, speed, lines: missing.map((a) => [a.text, a.take, a.file]) }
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
    : genders.includes(p.voice)
      ? profile(p)[0] === "inaya"
        ? 0.95
        : 1
      : (rates[p.pace] ?? 1) *
        (p.voice === "inaya" ? 0.94 : p.voice === "M4" ? 0.925 : 1);
export function timing(p, scenes, seconds) {
  const rate = speakingRate(p);
  const spoken = seconds.map((s) => s / rate);
  const beat = genders.includes(p.voice) ? delivery[p.series ?? 0].pause : 0.13;
  const pause = scenes.map((s, i) =>
    p.audio
      ? 0
      : i === scenes.length - 1
        ? 0.38
        : /[?？]$/.test(s.speech.trim())
          ? beat + 0.14
          : /[,،…]$/.test(s.speech.trim())
            ? 0.055
            : beat,
  );
  const sum = (a) => a.reduce((v, n) => v + n, 0);
  const delta = (p.duration - sum(spoken) - sum(pause)) / scenes.length;
  const adjust = !p.audio && delta >= -0.045 && delta <= 0.16 ? delta : 0;
  const counts = spoken.map((s, i) =>
    Math.ceil(30 * (s + pause[i] + adjust) - 1e-7),
  );
  const frameTarget = 30 * p.duration;
  if (!p.audio && adjust === delta) {
    for (let i = 0; sum(counts) > frameTarget && i < counts.length; i++) {
      if (counts[i] - 1 >= Math.ceil(30 * spoken[i])) counts[i]--;
    }
  }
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
  if (
    duration < p.duration * 0.6 ||
    duration > p.duration * 1.4 ||
    counts.some((n) => n < 1)
  )
    throw Error(
      "The read lasts " +
        duration.toFixed(1) +
        "s for a " +
        p.duration +
        "s target. Edit the script to keep a conversational pace.",
    );
  return { rate, counts, duration };
}
