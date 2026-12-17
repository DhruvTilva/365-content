import { storyBed } from "./ambience.mjs";
import { wrapScenes } from "./market-wrap.mjs";
import { demoImage } from "./screenshots.mjs";
import { availableParallelism, totalmem, freemem } from "node:os";
import { emphasisFrame, intentFor } from "./performance.mjs";
import { captionCues } from "./captions.mjs";
import {
  bullSignoff,
  signoffVoice,
  signoffCues,
  signoffFrames,
} from "./signoff.mjs";
import { disclosure, outroDisclosure } from "./series.mjs";
import { closing, outroFrames, chime } from "./brand.mjs";
import { record, timing } from "./voice.mjs";
import fs from "node:fs";
import { createHash } from "node:crypto";
import { spawn, execFileSync } from "node:child_process";
import { once } from "node:events";
import probe from "@ffprobe-installer/ffprobe";
import { lipTrack, mouthTrack } from "./presenters.mjs";
import { showCast, castFor, castPair } from "./series.mjs";
import { stage } from "./motion.mjs";
export const python =
  process.platform === "win32"
    ? ".venv/Scripts/python.exe"
    : ".venv/bin/python";
export const ff = execFileSync(
  python,
  ["-c", "import imageio_ffmpeg as i;print(i.get_ffmpeg_exe())"],
  { encoding: "utf8" },
).trim();
const motionVersion =
  createHash("sha256")
    .update(fs.readFileSync("assets/cast-rest.png"))
    .update(fs.readFileSync("assets/market-cast.png"))
    .digest("hex") +
  fs.readFileSync("cast.mjs", "utf8") +
  fs.readFileSync("rest-rigs.mjs", "utf8") +
  fs.readFileSync("performance.mjs", "utf8") +
  fs.readFileSync("presenters.mjs", "utf8") +
  fs.readFileSync("series.mjs", "utf8") +
  fs.readFileSync("motion.mjs", "utf8") +
  fs.readFileSync("mystery.mjs", "utf8") +
  fs.readFileSync("story.mjs", "utf8") +
  fs.readFileSync("illustrations.mjs", "utf8") +
  fs.readFileSync("brand.mjs", "utf8");
const hash = (x) =>
  createHash("sha256").update(JSON.stringify(x)).digest("hex").slice(0, 22);
export const inspect = (file) =>
  JSON.parse(
    execFileSync(probe.path, [
      "-v",
      "error",
      "-protocol_whitelist",
      "file,pipe",
      "-show_streams",
      "-show_format",
      "-of",
      "json",
      file,
    ]),
  );
const stamp = (t) =>
  new Date(Math.round(t * 1000)).toISOString().slice(11, 23).replace(".", ",");
// 8 kHz mono PCM from the narration bus, before music or the logo chime.
export function checkNarration(pcm, intervals) {
  for (const [index, { start, end }] of intervals.entries()) {
    const from = Math.round(start * 8000),
      to = Math.min(pcm.length >> 1, Math.round(end * 8000));
    let active = 0;
    for (let i = from; i + 400 <= to; i += 400) {
      let power = 0;
      for (let j = i; j < i + 400; j++) power += pcm.readInt16LE(2 * j) ** 2;
      if (power / 400 > 330 ** 2) active++;
    }
    if (active < Math.max(1, Math.min(4, Math.floor((end - start) * 4))))
      throw Error(
        "Missing or quiet narration in scene " +
          (index + 1) +
          ". Check the voice take or recording.",
      );
  }
}
export async function render(p, progress, signal) {
  const dir = "data/" + p.id + "/";
  fs.mkdirSync(dir, { recursive: true });
  const run = async (program, args, input) => {
    signal.throwIfAborted();
    let child = spawn(program, args, {
        signal,
        windowsHide: true,
        stdio: ["pipe", "ignore", "pipe"],
      }),
      err = "";
    child.stdin.on("error", () => {});
    child.stderr.on("data", (x) => (err = (err + x).slice(-65536)));
    const done = once(child, "close").catch(() => [-1]);
    try {
      if (typeof input === "function") await input(child.stdin);
      else if (input) child.stdin.write(input);
    } catch (e) {
      child.kill();
      throw e;
    }
    child.stdin.end();
    let [code] = await done;
    if (code) throw Error(err || "Media process interrupted");
    return err;
  };
  // Leave CPU and memory for the UI on smaller machines.
  const lean =
    totalmem() <= 8 * 1024 ** 3 || freemem() < 2 * 1024 ** 3 || p.draft;
  const threads = String(
    Math.max(1, Math.min(lean ? 2 : 4, availableParallelism() - 1)),
  );
  const enc = (args, input) =>
    run(
      ff,
      [
        "-y",
        "-hide_banner",
        "-loglevel",
        "error",
        "-filter_threads",
        threads,
        "-filter_complex_threads",
        threads,
        ...args,
      ],
      input,
    );
  let scenes = wrapScenes(p),
    w = p.draft ? 540 : 1080,
    N = scenes.length;
  progress("Narration", 0, N);
  const audio = p.audio ? [] : await record(p, scenes, signal, progress);
  let secs;
  if (!p.audio) {
    secs = audio.map((a) => +inspect(a.file).format.duration);
  } else {
    const length = +inspect("data/" + p.audio).format.duration;
    const sum = scenes.reduce((n, s) => n + s.seconds, 0);
    secs = scenes.map((s) => (length * s.seconds) / sum);
  }
  const {
      counts,
      duration: spoken,
      rate,
      rates,
    } = timing(p, scenes, secs, audio),
    files = [],
    times = [],
    subs = [];
  const bull = p.series === 0;
  const totalFrames =
      counts.reduce((x, y) => x + y, 0) +
      (bull ? signoffFrames : 0) +
      outroFrames,
    duration = totalFrames / 30;
  const uploaded =
    p.audio && scenes.some((s, i) => showCast(p, s, i))
      ? mouthTrack(
          "data/" + p.audio,
          counts.reduce((a, b) => a + b, 0),
        )
      : null;
  let frame = 0;
  async function encode(key, count, getFrame, label) {
    if (!fs.existsSync(dir + key + ".mp4")) {
      await enc(
        [
          "-f",
          "rawvideo",
          "-pix_fmt",
          "rgba",
          "-s",
          w + "x" + (w * 16) / 9,
          "-r",
          "30",
          "-i",
          "pipe:0",
          "-c:v",
          "libx264",
          "-threads",
          threads,
          "-crf",
          p.draft ? "22" : "17",
          "-preset",
          p.draft ? "ultrafast" : "veryfast",
          "-pix_fmt",
          "yuv420p",
          dir + key + ".tmp.mp4",
        ],
        async (stdin) => {
          for (let j = 0; j < count; j++) {
            signal.throwIfAborted();
            const raw = getFrame(j).data();
            if (!stdin.write(raw)) {
              if (stdin.destroyed) throw Error("Video encoder stopped");
              await new Promise((res, rej) => {
                const clean = () => {
                  stdin.off("drain", ok);
                  stdin.off("close", bad);
                };
                function ok() {
                  clean();
                  res();
                }
                function bad() {
                  clean();
                  rej(Error("Encoder closed"));
                }
                stdin.once("drain", ok);
                stdin.once("close", bad);
              });
            }
            if (j % 20 === 0) progress(label, frame + j, totalFrames);
          }
        },
      );
      fs.renameSync(dir + key + ".tmp.mp4", dir + key + ".mp4");
    }
  }

  for (let [i, s] of scenes.entries()) {
    const start = frame / 30,
      count = counts[i],
      end = (frame + count) / 30;
    times.push({ start, end });
    const cues = captionCues(
      s.caption,
      count,
      audio[i]?.file,
      (secs[i] * 30) / rates[i],
    );
    for (const [k, cue] of cues.entries()) {
      const stop = cues[k + 1]?.frame ?? count;
      subs.push(
        [
          subs.length + 1,
          stamp(start + cue.frame / 30) + " --> " + stamp(start + stop / 30),
          cue.text,
          "",
        ].join("\n"),
      );
    }
    const mouth =
      showCast(p, s, i) && audio[i]
        ? mouthTrack(audio[i].file, (secs[i] * 30) / rates[i])
        : uploaded?.slice(frame, frame + count);

    const peak = mouth && emphasisFrame(mouth, intentFor(s));
    const lips = mouth && lipTrack(mouth, audio[i]?.text ?? s.speech);
    const key = hash([
      motionVersion,
      castFor(p, s, i),
      castPair(p),
      p.format,
      p.voice,
      mouth,
      mouth && audio[i]?.file,
      p.series,
      rates[i],
      cues,
      // Validation can insert storyStart in a different key position on first save.
      Object.fromEntries(
        Object.keys(s)
          .sort()
          .map((key) => [key, s[key]]),
      ),
      i,
      w,
      N,
      count,
      p.style,
      p.color,
      demoImage(p, s),
    ]);
    files.push(key + ".mp4");
    // Cached shots never need a canvas. Reuse the first full-size stage for its cover.
    const shot = fs.existsSync(dir + key + ".mp4")
      ? null
      : await stage(p, s, i, w);
    if (!i && !fs.existsSync(dir + key + ".png")) {
      const cover = w === 1080 && shot ? shot : await stage(p, s, i, 1080);
      fs.writeFileSync(
        dir + key + ".png",
        cover(0.7, "", true).toBuffer("image/png"),
      );
    }
    progress("Rendering shot " + (i + 1), frame, totalFrames);
    await encode(
      key,
      count,
      (j) => {
        const cue = cues.findLast((c) => c.frame <= j);
        return shot(
          j / count,
          cue.text,
          false,
          j - cue.frame,
          j / 30,
          lips?.[j]?.[0] ?? 0,
          lips?.[j]?.[1] ?? 0,
          peak,
        );
      },
      "Rendering shot " + (i + 1),
    );
    frame += count;
  }
  const storyFrames = frame;
  if (bull) {
    const signature = hash([
      motionVersion,
      w,
      fs.readFileSync("signoff.mjs", "utf8"),
      createHash("sha256").update(fs.readFileSync(signoffVoice)).digest("hex"),
    ]);
    await encode(signature, signoffFrames, bullSignoff(w), "Bull sign-off");
    files.push(signature + ".mp4");
    for (const [index, [start, text]] of signoffCues.entries()) {
      const end = signoffCues[index + 1]?.[0] ?? signoffFrames;
      subs.push(
        [
          subs.length + 1,
          stamp((frame + start) / 30) + " --> " + stamp((frame + end) / 30),
          text,
          "",
        ].join("\n"),
      );
    }
    frame += signoffFrames;
  }
  progress("Terminal365 outro", frame, totalFrames);
  const panels = [];
  for (let j = 0; j < 6; j++) {
    const i = Math.min(N - 1, Math.floor(((j + 0.5) * N) / 6));
    const preview = await stage(p, scenes[i], i, 432);
    panels.push(preview(0.74, "", true));
  }
  const finish = closing(w, p.style !== "Midnight", panels);
  const ending = hash([
    motionVersion,
    w,
    p.style,
    panels.map((a) => createHash("sha256").update(a.data()).digest("hex")),
  ]);
  await encode(ending, outroFrames, finish, "Terminal365 outro");
  files.push(ending + ".mp4");
  progress("Mixing audio", 0, 1);
  const out = hash([files, p.audio, p.voice, audio, p.music, secs, rates, 6]);
  fs.writeFileSync(
    dir + out + ".txt",
    files.map((f) => "file " + f).join("\n"),
  );
  fs.writeFileSync(dir + out + ".srt", subs.join("\n"));
  const args = ["-f", "concat", "-safe", "1", "-i", dir + out + ".txt"];
  let filters = [];
  if (p.audio) {
    args.push("-i", "data/" + p.audio);
    filters.push("[1:a]apad,atrim=duration=" + spoken + "[n]");
  } else {
    audio.forEach((a, i) => {
      args.push("-i", a.file);
      const d = counts[i] / 30;
      filters.push(
        "[" +
          (i + 1) +
          ":a]aresample=48000," +
          (rates[i] === 1 ? "" : "apad=pad_dur=0.08,atempo=" + rates[i] + ",") +
          "apad,atrim=duration=" +
          d +
          ",asetpts=PTS-STARTPTS[a" +
          i +
          "]",
      );
    });
    filters.push(
      scenes.map((_, i) => "[a" + i + "]").join("") +
        "concat=n=" +
        N +
        ":v=0:a=1[n]",
    );
  }
  filters.push(
    "[n]loudnorm=I=-16:TP=-2:LRA=9,aresample=48000,asplit=2[voice][checkvoice]",
  );
  const bed =
    p.music && [1, 3].includes(p.series) ? dir + out + ".bed.pcm" : null;
  const baseInput = p.audio ? 2 : N + 1;
  if (bed) {
    args.push("-f", "s16le", "-ar", "24000", "-ac", "1", "-i", bed);
    filters.push("[voice][" + baseInput + ":a]amix=inputs=2:normalize=0[mix]");
  } else if (p.music)
    filters.push(
      "aevalsrc='(0.027*sin(1382*t)*exp(-4*mod(t,1.5))+0.019*sin(2073*t)*exp(-5*mod(t+0.75,1.5))+0.012*sin(2463*t)*exp(-4*mod(t+1.125,3)))*(1-cos(16.755*t))+0.03*exp(-12*mod(t,1.5))*sin(345.575*t)':s=48000:d=" +
        spoken +
        ",afade=t=out:st=" +
        (spoken - 2) +
        ":d=2,volume=0.35[bed]",
      "[voice][bed]amix=inputs=2:normalize=0[mix]",
    );
  const tone = dir + ending + ".wav";
  chime(tone);
  if (bull) args.push("-i", signoffVoice);
  args.push("-i", tone);
  const signatureInput = baseInput + Number(Boolean(bed));
  const voiceBus = p.music ? "[mix]" : "[voice]";
  filters.push(
    voiceBus +
      "aresample=48000,apad,atrim=end_sample=" +
      storyFrames * 1600 +
      ",asetpts=PTS-STARTPTS[story]",
    ...(bull
      ? [
          "[" +
            signatureInput +
            ":a]loudnorm=I=-16:TP=-2:LRA=9,aresample=48000,apad,atrim=end_sample=" +
            signoffFrames * 1600 +
            ",asetpts=PTS-STARTPTS[bull]",
        ]
      : []),
    "[" + (signatureInput + Number(bull)) + ":a]aresample=48000[signoff]",
    bull
      ? "[story][bull][signoff]concat=n=3:v=0:a=1[finished]"
      : "[story][signoff]concat=n=2:v=0:a=1[finished]",
  );
  const voiceCheck = dir + out + ".voice.tmp";
  try {
    if (bed) storyBed(bed, scenes, counts, signal, p.series);
    await enc([
      ...args,
      "-filter_complex",
      filters.join(";"),
      "-map",
      "0:v",
      "-map",
      "[finished]",
      "-c:v",
      "copy",
      "-c:a",
      "aac",
      "-ar",
      "48000",
      "-ac",
      "2",
      "-b:a",
      "128k",
      "-t",
      String(duration),
      "-metadata",
      "comment=" + (p.audio ? (bull ? outroDisclosure : "") : disclosure),
      "-movflags",
      "+faststart",
      dir + out + ".tmp.mp4",
      "-map",
      "[checkvoice]",
      "-ar",
      "8000",
      "-ac",
      "1",
      "-f",
      "s16le",
      voiceCheck,
    ]);
    checkNarration(fs.readFileSync(voiceCheck), times);
  } finally {
    if (bed) fs.rmSync(bed, { force: true });
    fs.rmSync(voiceCheck, { force: true });
  }
  progress("Inspecting export", 0, 1);
  const file = dir + out + ".tmp.mp4",
    meta = inspect(file),
    [v, a] = meta.streams;
  if (
    v.width !== w ||
    v.height !== (w * 16) / 9 ||
    v.codec_name !== "h264" ||
    v.r_frame_rate !== "30/1" ||
    a?.codec_name !== "aac" ||
    a.sample_rate !== "48000" ||
    a.channels !== 2 ||
    v.pix_fmt !== "yuv420p" ||
    ![a, v].every(
      (track) => Math.abs(Number(track.duration) - duration) < 0.15,
    ) ||
    Math.abs(+meta.format.duration - duration) > 0.15
  )
    throw Error("Export format or duration mismatch");
  let report = await run(ff, [
    "-xerror",
    "-hide_banner",
    "-nostats",
    "-threads",
    threads,
    "-filter_threads",
    threads,
    "-i",
    file,
    "-vf",
    "scale=270:480,blackdetect=d=0.4,freezedetect=n=-55dB:d=1.3",
    "-af",
    "volumedetect",
    "-f",
    "null",
    "-",
  ]);
  if (
    /black_start:|freeze_start:/.test(report) ||
    !(parseFloat(report.match(/mean_volume: ([^ ]+)/)?.[1]) > -38)
  )
    throw Error("Inspect frozen frames, black frames or low audio");
  fs.renameSync(file, dir + out + ".mp4");
  return {
    file: out + ".mp4",
    cover: files[0].replace(".mp4", ".png"),
    subs: out + ".srt",
    times,
    outroStart: storyFrames / 30,
    logoStart: frame / 30,
    bull,
    duration,
    rate,
    width: w,
    report: report.match(/mean_volume: [^\n]+/)?.[0],
    bytes: +meta.format.size,
  };
}
