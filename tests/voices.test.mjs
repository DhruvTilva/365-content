import { test } from "node:test";
import assert from "node:assert/strict";
import { defaults, modern } from "../series.mjs";
import { timing, pronunciation, lineFor, speakingRate } from "../voice.mjs";
import { inspect } from "../render.mjs";
import { settings } from "../creative.mjs";
test("New default and legacy projects can use the same editor", () => {
  assert.equal(defaults.voice, "inaya");
  assert.equal(
    settings.parse({ ...defaults, voice: "hf_beta", pace: undefined }).pace,
    "Conversational",
  );
  assert.throws(() => settings.parse({ ...defaults, pace: "chipmunk" }));
  for (const v of modern)
    assert(+inspect("data/" + v + ".wav").format.duration > 2);
});
test("Take variation changes the cached delivery without touching other lines", () => {
  const s = { speech: "NSE आज कैसा रहा?" };
  const key = lineFor(defaults, s).file;
  assert.equal(lineFor(defaults, { ...s, take: 0 }).file, key);
  assert.notEqual(lineFor(defaults, { ...s, take: 1 }).file, key);
  assert.notEqual(lineFor({ ...defaults, voice: "M4" }, s).file, key);
  assert.equal(pronunciation("Nifty NSE", { NSE: "एक्सचेंज" }), "निफ़्टी एक्सचेंज");
});
test("Cut lengths preserve full spoken lines and add time for a question", () => {
  const p = { ...defaults, duration: 30 },
    scenes = Array.from({ length: 6 }, (_, i) => ({
      speech: i === 0 ? "क्यों?" : "बात।",
    }));
  const a = timing(p, scenes, Array(6).fill(3.7));
  assert(a.duration < 30);
  assert(a.counts[0] > a.counts[1]);
  assert(
    a.counts.every(
      (n) => n / 30 >= 3.7 / a.rate && n / 30 < 3.7 / a.rate + 0.5,
    ),
  );
  assert(a.rate < speakingRate({ ...p, pace: "Brisk" }));
  assert(a.rate > speakingRate({ ...p, pace: "Relaxed" }));
  const b = timing(p, scenes, Array(6).fill(4.5));
  assert.equal(b.duration, 30);
  assert.equal(a.rate, b.rate);
});
test("Recorded speech keeps its native timing", () => {
  const result = timing(
    { ...defaults, duration: 30, pace: "Brisk", audio: "voice.wav" },
    [{ speech: "" }, { speech: "" }],
    [10, 17],
  );
  assert.equal(result.rate, 1);
  assert.equal(result.duration, 27);
});
