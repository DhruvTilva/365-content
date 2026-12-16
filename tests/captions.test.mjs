import { test } from "node:test";
import assert from "node:assert/strict";
import { phrases, captionCues } from "../captions.mjs";
import { stage } from "../motion.mjs";
import { defaults } from "../series.mjs";
import { pilots } from "../pilots.mjs";
test("Caption cuts keep amounts with units and avoid orphan words", () => {
  const line = "Kal 10 shares the, har ek 100 rupaye ka.";
  assert.deepEqual(phrases(line), [
    "Kal 10 shares the,",
    "har ek 100 rupaye ka.",
  ]);
  const cues = captionCues(line, 110, "data/Male-0.wav");
  assert.equal(cues[0].frame, 0);
  assert(cues[1].frame >= 13 && cues[1].frame <= 97);
  assert.equal(cues.map((x) => x.text).join(" "), line);
  assert.deepEqual(captionCues(line, 110), [{ frame: 0, text: line }]);
});
test("Production metadata and voice source never change the picture", async () => {
  const p = { ...defaults, ...pilots[0] };
  const frame = async (v) =>
    (await stage(v, v.plan.scenes[0], 0, 270))(0.5).toBuffer("image/png");
  assert.deepEqual(
    await frame(p),
    await frame({
      ...p,
      date: "2000-01-01",
      audio: "human.wav",
      label: "Other",
    }),
  );
});
