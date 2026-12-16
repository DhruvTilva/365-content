import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { ff } from "../render.mjs";
import { record, speakingRate } from "../voice.mjs";
import { defaults, modern } from "../series.mjs";
for (const voice of modern) {
  const file = "data/" + voice + ".wav";
  if (fs.existsSync(file) && voice !== "M4") continue;
  const p = { ...defaults, voice };
  const [source] = await record(
    p,
    [
      {
        speech:
          "एक बात बताओ, शेयर का भाव आधा हो गया। तो क्या तुम्हारे पैसे भी आधे हो गए?",
      },
    ],
    AbortSignal.timeout(180000),
  );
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
    "-ar",
    "24000",
    file,
  ]);
}
