import { test } from "node:test";
import assert from "node:assert/strict";
import {
  defaults,
  castPair,
  castFor,
  postCaption,
  genderOf,
} from "../series.mjs";
import { timing, lineFor } from "../voice.mjs";
import { budgetFor, endingFor, StoryTooLong } from "../runtime.mjs";
import { episodes } from "../episodes.mjs";
import { pilots } from "../pilots.mjs";
import { settingsForStory } from "../story.mjs";
import { stage } from "../motion.mjs";
const story = {
  ...defaults,
  series: 1,
  castVoices: true,
  plan: pilots[2].plan,
};
test("Real Story stays whole beyond five minutes for speech and recordings", () => {
  const scenes = Array(135).fill({ speech: "क्यों?" });
  for (const audio of [undefined, "voice.wav"]) {
    assert.ok(
      timing(
        { ...story, audio },
        scenes,
        scenes.map(() => 4),
      ).duration > 500,
    );
  }
  const [part] = episodes(story, {
    ...story.plan,
    scenes: Array(135).fill({
      ...story.plan.scenes[0],
      kind: "dial",
      intro: false,
    }),
  });
  assert.equal(part.plan.scenes.length, 135);
  assert.equal(part.plan.scenes[0].kind, "illustration");
});
test("only Market Wrap reserves the extra 102 frames and credits the Bull", () => {
  for (const series of [0, 1, 2, 3, 4]) {
    const end = endingFor(series);
    assert.equal(end, series === 0 ? 183 : 81);
    const p = {
      ...story,
      series,
      audio: "voice.wav",
      output: { logoStart: 124, bull: series === 0 },
    };
    assert.equal(postCaption(p, "Story").includes("Bull"), series === 0);
    if (series === 1) continue;
    const max = budgetFor(series);
    assert.equal(max * 30 + end, 9000);
    assert.throws(() => timing(p, [{}], [max + 0.01]), StoryTooLong);
  }
});
test("story roles match the spoken person, independently of market presenters", () => {
  for (const characters of ["Off", "Auto"]) {
    const p = { ...story, characters };
    const s = {
      ...story.plan.scenes[0],
      character: "Gen-Z Trader",
      speaker: "Guest",
      storyVoice: "Mature woman",
    };
    assert.equal(castFor(p, s, 0), null);
    assert.equal(genderOf(lineFor(p, s).voice), "Female");
    assert.equal(
      genderOf(lineFor(p, { ...s, storyVoice: "Young man" }).voice),
      "Male",
    );
    assert.equal(
      lineFor({ ...p, format: "Narrator" }, s).voice,
      lineFor({ ...p, format: "Narrator" }, { ...s, storyVoice: "Young man" })
        .voice,
    );
  }
});
test("series defaults reserve specialist guests without replacing the lead", () => {
  for (const [series, topic, expected] of [
    [0, "Inflation", "Market Reporter"],
    [2, "Inflation", "T365 Assistant"],
    [4, "Margin", "The Analyst"],
    [4, "FII", "Market Detective"],
  ]) {
    assert.equal(castPair({ ...defaults, series, topic })[0], expected);
    assert.equal(
      castPair({ ...defaults, series, topic, characters: "Off" })[0],
      null,
    );
  }
});
test("all illustration settings draw distinct moving scenes without a presenter", async () => {
  const frames = new Set();
  for (const location of settingsForStory.slice(1)) {
    const shot = await stage(
      story,
      { ...story.plan.scenes[0], kind: "illustration", location },
      0,
      162,
    );
    const a = shot(0.12, "", true).toBuffer("image/png");
    const b = shot(0.85, "", true).toBuffer("image/png");
    assert.notDeepEqual(a, b);
    frames.add(a.toString("base64"));
  }
  assert.equal(frames.size, settingsForStory.length - 1);
});
