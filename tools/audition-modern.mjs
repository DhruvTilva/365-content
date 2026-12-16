import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { ff } from "../render.mjs";
import { record, speakingRate } from "../voice.mjs";
import { defaults, delivery, genders } from "../series.mjs";
for (const [series, { sample }] of delivery.entries())
  for (const voice of genders) {
    const p = { ...defaults, voice, series };
    const file = "data/" + voice + "-" + series + ".wav";
    const [source] = await record(
      p,
      [{ speech: sample, speaker: "Host" }],
      AbortSignal.timeout(180000),
    );
    if (
      fs.existsSync(file) &&
      fs.statSync(file).mtimeMs > fs.statSync(source.file).mtimeMs
    )
      continue;
    console.log("Audition", series, voice);
    const tempo = speakingRate(p);
    execFileSync(ff, [
      "-y",
      "-loglevel",
      "error",
      "-i",
      source.file,
      "-af",
      (tempo === 1 ? "" : "apad=pad_dur=0.08,atempo=" + tempo + ",") +
        "loudnorm=I=-16:TP=-2:LRA=9",
      "-metadata",
      "comment=Narration is AI-generated.",
      "-ar",
      "24000",
      file,
    ]);
  }
