import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import fs from "node:fs";
import { createHash } from "node:crypto";

// A library page can request several covers at once. Decode only one full
// frame at a time, then serve the cached small JPEG on subsequent visits.
const run = promisify(execFile);
const cache = "data/thumbnails";
let pending = Promise.resolve();
export async function thumbnail(source, preserveAspect = false) {
  const { mtimeMs, size } = await fs.promises.stat(source);
  const key = createHash("sha256")
    .update(JSON.stringify([source, mtimeMs, size, preserveAspect]))
    .digest("hex");
  const file = cache + "/" + key + ".jpg";
  if (!fs.existsSync(file)) {
    const generate = pending.then(async () => {
      if (fs.existsSync(file)) return;
      const cover = await loadImage(source);
      const scale = Math.min(480 / cover.width, 320 / cover.height, 1);
      const small = preserveAspect
        ? createCanvas(
            Math.max(1, Math.round(cover.width * scale)),
            Math.max(1, Math.round(cover.height * scale)),
          )
        : createCanvas(360, 640);
      small.getContext("2d").drawImage(cover, 0, 0, small.width, small.height);
      fs.mkdirSync(cache, { recursive: true });
      fs.writeFileSync(file, small.toBuffer("image/jpeg", 85));
    });
    pending = generate.catch(() => {});
    await generate;
  }
  return fs.promises.readFile(file);
}

// Share the image queue so opening the library never starts a batch of decoders.
export async function videoThumbnail(source, ff) {
  const { mtimeMs, size } = await fs.promises.stat(source);
  const key = createHash("sha256")
    .update(JSON.stringify([source, mtimeMs, size, "poster"]))
    .digest("hex");
  const file = cache + "/" + key + ".jpg";
  if (!fs.existsSync(file)) {
    const generate = pending.then(async () => {
      if (fs.existsSync(file)) return;
      const { stdout } = await run(
        ff,
        [
          "-v",
          "error",
          "-protocol_whitelist",
          "file",
          "-f",
          "mov",
          "-threads",
          "1",
          "-i",
          source,
          "-frames:v",
          "1",
          "-vf",
          "scale=360:640:force_original_aspect_ratio=decrease,pad=360:640:(ow-iw)/2:(oh-ih)/2",
          "-threads",
          "1",
          "-c:v",
          "mjpeg",
          "-f",
          "image2pipe",
          "pipe:1",
        ],
        { encoding: "buffer", timeout: 12000, windowsHide: true },
      );
      if (!stdout.length) throw Error("No preview frame");
      fs.mkdirSync(cache, { recursive: true });
      fs.writeFileSync(file, stdout);
    });
    pending = generate.catch(() => {});
    await generate;
  }
  return fs.promises.readFile(file);
}
