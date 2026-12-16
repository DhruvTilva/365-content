import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import probe from "@ffprobe-installer/ffprobe";
const run = promisify(execFile);

export function localVideo(file, bytes) {
  const stat = fs.lstatSync(file, { throwIfNoEntry: false });
  return stat?.isFile() && stat.size > 0 && (!bytes || stat.size === bytes)
    ? stat
    : null;
}

// Keep independent copies so editing a file in reels cannot damage a project.
export function reelExports(folder = "reels", { create = true } = {}) {
  const copies = new Map();
  function digest(file) {
    const hash = createHash("sha256");
    const buffer = Buffer.allocUnsafe(1024 * 1024);
    const fd = fs.openSync(file, "r");
    try {
      let count;
      while ((count = fs.readSync(fd, buffer)) > 0)
        hash.update(buffer.subarray(0, count));
      return hash.digest("hex");
    } finally {
      fs.closeSync(fd);
    }
  }
  function save(source, title, key, bytes) {
    const stat = localVideo(source, bytes);
    if (!stat) return;
    if (create) fs.mkdirSync(folder, { recursive: true });
    const clean = title
      .replace(/[^\p{L}\p{N}\p{M} ._()-]+/gu, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 110);
    const tag = createHash("sha256").update(key).digest("hex").slice(0, 10);
    const stem = (clean || "Terminal365") + " [" + tag + "]";
    for (let n = 1; ; n++) {
      const name = stem + (n === 1 ? "" : " (" + n + ")") + ".mp4";
      const dest = path.resolve(folder, name);
      if (fs.lstatSync(dest, { throwIfNoEntry: false })) {
        if (!localVideo(dest, stat.size) || digest(dest) !== digest(source))
          continue;
      } else {
        fs.copyFileSync(source, dest, fs.constants.COPYFILE_EXCL);
      }
      copies.set(dest, fs.statSync(dest));
      return dest;
    }
  }
  return {
    save,
    has(file) {
      const previous = copies.get(file);
      if (!previous) return false;
      const current = localVideo(file, previous.size);
      return current?.mtimeMs === previous.mtimeMs;
    },
  };
}

// Scan finished MP4s only. The data directory also contains individual shots,
// test runs and old revisions that should never become library entries.
export function localLibrary(
  folder = "reels",
  demo = null,
  exports,
  { create = true, ff } = {},
) {
  const root = path.resolve(folder);
  if (create) fs.mkdirSync(root, { recursive: true });
  let files = new Map(),
    scanning;
  async function scan() {
    const next = new Map();
    const skipped = [];
    const entries = await fs.promises.readdir(root, { withFileTypes: true });
    const sources = entries
      .filter(
        (item) =>
          item.isFile() &&
          !item.name.startsWith(".") &&
          /\.mp4$/i.test(item.name) &&
          !/\.tmp\.mp4$/i.test(item.name),
      )
      .map((item) => path.join(root, item.name))
      .filter((source) => !exports?.has(source));
    if (demo && fs.existsSync(demo)) sources.push(path.resolve(demo));
    for (const source of sources) {
      const stat = localVideo(source);
      if (!stat) {
        skipped.push(path.basename(source));
        continue;
      }
      const id = createHash("sha256")
        .update(JSON.stringify([source, stat.size, stat.mtimeMs]))
        .digest("hex");
      if (files.has(id)) {
        next.set(id, files.get(id));
        continue;
      }
      try {
        const { stdout } = await run(
          probe.path,
          [
            "-v",
            "error",
            "-protocol_whitelist",
            "file",
            "-f",
            "mov",
            "-show_entries",
            "stream=codec_type,duration:format=duration",
            "-of",
            "json",
            source,
          ],
          { timeout: 8000, windowsHide: true },
        );
        const meta = JSON.parse(stdout);
        const duration = Number(meta.format?.duration);
        if (
          !meta.streams?.some((s) => s.codec_type === "video") ||
          !Number.isFinite(duration) ||
          duration <= 0
        )
          throw Error("Invalid video");
        const audio = meta.streams.find((s) => s.codec_type === "audio");
        let audioIssue = !audio
          ? "Missing audio"
          : Number(audio.duration) < duration - 0.3
            ? "Short audio"
            : null;
        if (ff && !audioIssue) {
          try {
            const { stderr } = await run(
              ff,
              [
                "-nostdin",
                "-xerror",
                "-hide_banner",
                "-nostats",
                "-protocol_whitelist",
                "file",
                "-f",
                "mov",
                "-i",
                source,
                "-map",
                "0:a:0",
                "-vn",
                "-af",
                "volumedetect",
                "-f",
                "null",
                "-",
              ],
              { timeout: 30000, windowsHide: true },
            );
            if (!(parseFloat(stderr.match(/mean_volume: ([^ ]+)/)?.[1]) > -45))
              audioIssue = "Silent or quiet audio";
          } catch {
            audioIssue = "Audio check failed";
          }
        }
        const title = path
          .parse(source)
          .name.replace(/ \[[a-f0-9]{10}\]$/i, "");
        const sample =
          (demo && source === path.resolve(demo)) ||
          title === "Character showcase - Meet all 15 characters";
        const card = {
          id,
          local: true,
          audioIssue,
          status: audioIssue || "Local",
          label: sample ? "Character showcase" : "Local video",
          topic: sample ? "Meet all 15 characters" : title,
          date: stat.mtime.toISOString().slice(0, 10),
          output: { duration },
        };
        next.set(id, { source, card });
      } catch {
        skipped.push(path.basename(source));
      }
    }
    files = next;
    return {
      videos: Array.from(files.values(), (v) => v.card).sort((a, b) =>
        b.date.localeCompare(a.date),
      ),
      skipped,
    };
  }
  return {
    list() {
      return (scanning ??= scan().finally(() => {
        scanning = null;
      }));
    },
    playable(id) {
      return files.has(id) && !files.get(id).card.audioIssue;
    },
    resolve(id) {
      const source = files.get(id)?.source;
      return source && localVideo(source) ? source : null;
    },
  };
}
