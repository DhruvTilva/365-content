import { test } from "node:test";
import assert from "node:assert/strict";
import { generateDraft, hasClosingLesson } from "../episodes.mjs";
import { research, prompt } from "../creative.mjs";
import { lessonDirection } from "../research.mjs";
import { lineRate, timing, speakingRate } from "../voice.mjs";
import { defaults } from "../series.mjs";
import { pilots } from "../pilots.mjs";
const p = {
  ...defaults,
  ...pilots[0],
  series: 1,
  date: "2026-12-17",
  topic: "Rent money",
  pace: "Conversational",
};
const opening = { speech: "किराया कल देना है।" };
const cue = { speech: "इस कहानी से क्या सीख मिली?", lessonStart: true };
const answer = { speech: "किराए की तारीख तय थी। शेयर कब बढ़ेगा, ये तय नहीं था।" };
test("The Real Story briefs ask for a spoken lesson, practical check and evidence", () => {
  for (const s of [research(p), prompt(p)]) {
    assert.ok(s.includes(lessonDirection));
    assert.match(s, /Indian stock market/);
    assert.match(s, /practical check/);
  }
  assert.match(prompt(p), /lessonStart:true/);
  for (const series of [0, 2, 3, 4])
    assert.ok(!prompt({ ...p, series }).includes(lessonDirection));
  assert.ok(
    !prompt({
      ...p,
      audio: "11111111-1111-1111-1111-111111111111.wav",
    }).includes(lessonDirection),
  );
});
test("a missing closing question or answer gets one retry only for new narrated stories", async () => {
  assert.equal(hasClosingLesson([opening, cue]), false);
  assert.equal(hasClosingLesson([opening, cue, cue, answer]), false);
  const closing = [
    { ...answer, lessonStep: "decision" },
    { speech: "लगा कि तब तक थोड़ा मुनाफ़ा हो जाएगा।", lessonStep: "psychology" },
    { speech: "पहले पूछिए, भाव गिरा तो किराया कैसे भरेंगे?", lessonStep: "practice" },
    { speech: "किराए का दिन तय है, मुनाफ़े का नहीं।", lessonStep: "closing" },
  ];
  const draft = { ...p.plan, scenes: [opening, cue, ...closing] };
  assert.ok(hasClosingLesson(draft.scenes));
  for (const step of closing)
    assert.equal(
      hasClosingLesson(draft.scenes.filter((s) => s !== step)),
      false,
    );
  assert.equal(hasClosingLesson([...draft.scenes, closing.at(-1)]), false);
  assert.equal(
    hasClosingLesson([opening, cue, ...closing.slice().reverse()]),
    false,
  );
  assert.ok(hasClosingLesson([opening, cue, closing[0], ...closing]));
  const requests = [];
  const result = await generateDraft(
    "brief",
    async (req) => {
      requests.push(req);
      return requests.length === 1
        ? { ...draft, scenes: [opening, cue] }
        : draft;
    },
    new AbortController().signal,
    () => {},
    p,
  );
  assert.equal(result, draft);
  assert.match(requests[1], /Missing closing lesson/);
  for (const other of [
    { ...p, audio: "11111111-1111-1111-1111-111111111111.wav" },
    { ...p, series: 0 },
  ])
    await generateDraft(
      "brief",
      async () => ({ ...draft, scenes: [opening] }),
      new AbortController().signal,
      () => {},
      other,
    );
});
test("cadence moderates unusually rushed and slow takes without changing a recording", () => {
  const text = "एक बार सोचिए ये पैसे कब चाहिए";
  assert.equal(lineRate(p, opening, 1, text), 0.92);
  assert.equal(lineRate(p, opening, 5, text), 1.06);
  assert.equal(lineRate(p, opening, 2.5, text), 1);
  assert.equal(
    lineRate(
      { ...p, audio: "11111111-1111-1111-1111-111111111111.wav" },
      opening,
      1,
      text,
    ),
    1,
  );
  assert.equal(
    lineRate({ ...p, series: 2 }, opening, 1, text),
    speakingRate({ ...p, series: 2 }),
  );
  assert.equal(lineRate(p, opening, 0.4, "अच्छा जी"), 1);
  const result = timing(
    p,
    [opening, cue, answer],
    [2, 2, 3],
    [{ text }, { text }, { text }],
  );
  assert.ok(result.counts[0] / 30 >= 2 / result.rates[0] + 0.55);
  assert.ok(result.counts[1] / 30 >= 2 / result.rates[1] + 0.36);
});
