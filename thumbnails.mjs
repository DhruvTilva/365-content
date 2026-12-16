import { createCanvas, loadImage } from "@napi-rs/canvas";
import fs from "node:fs";
import { createHash } from "node:crypto";

// A library page can request several covers at once. Decode only one full
// frame at a time, then serve the cached small JPEG on subsequent visits.
const cache = "data/thumbnails";
let pending = Promise.resolve();
export async function thumbnail(source) {
  const { mtimeMs, size } = await fs.promises.stat(source);
  const key = createHash("sha256")
    .update(JSON.stringify([source, mtimeMs, size]))
    .digest("hex");
  const file = cache + "/" + key + ".jpg";
  if (!fs.existsSync(file)) {
    const generate = pending.then(async () => {
      if (fs.existsSync(file)) return;
      const cover = await loadImage(source);
      const small = createCanvas(360, 640);
      small.getContext("2d").drawImage(cover, 0, 0, 360, 640);
      fs.mkdirSync(cache, { recursive: true });
      fs.writeFileSync(file, small.toBuffer("image/jpeg", 85));
    });
    pending = generate.catch(() => {});
    await generate;
  }
  return fs.promises.readFile(file);
}
