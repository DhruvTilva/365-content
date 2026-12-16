import test from "node:test";
import assert from "node:assert/strict";
import { defaults, dialogue, guestLine, showCast } from "../series.mjs";
import { lineFor, speakingRate } from "../voice.mjs";
import { mouthTrack } from "../presenters.mjs";
import { stage } from "../motion.mjs";
import { pilots } from "../pilots.mjs";
import { settings, scene } from "../creative.mjs";

const p = { ...defaults, series: 3, voice: "Male", plan: pilots[2].plan };
const question = { ...p.plan.scenes[0], speech: "कितने हुए?" };
test("Story format and scene overrides survive validation", () => {
  assert.equal(settings.parse(p).format, "Auto");
  assert(dialogue(p));
  assert(!dialogue({ ...p, series: 0 }));
  assert(!dialogue({ ...p, audio: "clip.wav" }));
  assert(!dialogue({ ...p, format: "Narrator" }));
  assert(guestLine(p, question));
  const host = scene.parse({ ...question, speaker: "Host" });
  assert(!guestLine(p, host));
  assert.equal(lineFor(p, host).voice, "M3");
  assert.equal(lineFor(p, question).voice, "inaya");
  assert.equal(lineFor({ ...p, voice: "Female" }, question).voice, "M4");
  assert.equal(lineFor({ ...p, format: "Narrator" }, question).voice, "M3");
  assert.equal(speakingRate({ ...p, pace: "Brisk" }), 1.06);
});
test("Mouths follow audio energy while charts stay independent of the speaker", async () => {
  const levels = mouthTrack("data/Male-3.wav", 150);
  assert.equal(levels.length, 150);
  assert(Math.max(...levels) > 0.5 && Math.min(...levels) < 0.1);
  const frame = await stage(p, question, 0, 270);
  const snap = (f, x) => f(0.5, "", false, 12, 1, x).toBuffer("image/png");
  assert.notDeepEqual(snap(frame, 0), snap(frame, 1));
  const bars = await stage(p, p.plan.scenes[4], 4, 270);
  assert.deepEqual(snap(bars, 0), snap(bars, 1));
});

test("Character overrides leave speaker routing and evidence shots intact", () => {
  const off = { ...p, characters: "Off" };
  assert.deepEqual(lineFor(off, question), lineFor(p, question));
  assert(!showCast(off, { ...question, character: "Show" }, 0));
  assert(!showCast(p, { ...question, character: "Hide" }, 0));
  const narrator = { ...p, format: "Narrator", characters: "Bull & Bear" };
  assert(showCast(narrator, question, 1));
  assert(
    !showCast(narrator, { ...question, kind: "demo", character: "Show" }, 1),
  );
  assert(!showCast(narrator, { ...question, kind: "bars" }, 1));
  assert(!showCast(p, { ...question, speech: "दस थे।" }, 1));
  assert(showCast(p, question, 1));
  assert.equal(settings.parse(off).characters, "Off");
  assert.equal(
    scene.parse({ ...question, character: "Hide" }).character,
    "Hide",
  );
});
