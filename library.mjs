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

// Scan finished MP4s only. The data directory also contains individual shots,
// test runs and old revisions that should never become library entries.
export function localLibrary(
  folder = "reels",
  demo = "samples/Cast/Meet-the-cast.mp4",
) {
  const root = path.resolve(folder);
  fs.mkdirSync(root, { recursive: true });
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
      .map((item) => path.join(root, item.name));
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
            "-select_streams",
            "v:0",
            "-show_entries",
            "stream=codec_type:format=duration",
            "-of",
            "json",
            source,
          ],
          { timeout: 8000, windowsHide: true },
        );
        const meta = JSON.parse(stdout);
        const duration = Number(meta.format?.duration);
        if (
          !meta.streams?.length ||
          !Number.isFinite(duration) ||
          duration <= 0
        )
          throw Error("Invalid video");
        const sample = demo && source === path.resolve(demo);
        const card = {
          id,
          local: true,
          status: sample ? "Sample" : "Local",
          label: sample ? "Character showcase" : "Local video",
          topic: sample ? "Meet all 15 characters" : path.parse(source).name,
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
    resolve(id) {
      const source = files.get(id)?.source;
      return source && localVideo(source) ? source : null;
    },
  };
}
