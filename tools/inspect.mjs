import { ff } from "../render.mjs";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
for (const n of [0, 1, 3, 4]) {
  let p = JSON.parse(fs.readFileSync("data/pilot" + n + ".json"));
  const args = [
    "-y",
    "-loglevel",
    "error",
    "-i",
    "data/" + p.id + "/" + p.output.file,
  ];
  execFileSync(ff, [
    ...args,
    "-vf",
    "fps=1/5,scale=192:342,tile=6x1",
    "-frames:v",
    "1",
    "data/review" + n + ".jpg",
  ]);
  execFileSync(ff, [
    ...args,
    "-ss",
    "4",
    "-t",
    "6",
    "-ar",
    "16000",
    "-ac",
    "1",
    "data/review" + n + ".wav",
  ]);
}
