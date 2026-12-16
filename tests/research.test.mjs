import test from "node:test";
import assert from "node:assert/strict";
import { defaults, series } from "../series.mjs";
import { research, prompt, scene, brief } from "../creative.mjs";
import { historicalMismatch, guides } from "../research.mjs";
import { pilots } from "../pilots.mjs";
const base = {
  ...defaults,
  ...pilots[0],
  date: "2026-12-16",
  duration: 60,
  topic: "Example",
  sources: "https://example.org/evidence",
};
test("Each research prompt stays narrow, dated and free of production timing", () => {
  for (const [i, name] of series.entries()) {
    const p = { ...base, series: i };
    const request = research(p);
    for (const required of [
      name,
      p.topic,
      p.date,
      p.sources,
      guides[i].research,
      i === 0 ? "4–6 distinct developments" : "up to three",
      "direct URL",
    ])
      assert(request.includes(required));
    assert.doesNotMatch(
      request,
      /\d+\s*(?:seconds?|s\b|minutes?)|duration|dossier/i,
    );
    const creative = prompt(p);
    assert(creative.includes(guides[i].script));
    assert(!creative.includes('"duration"'));
    assert(!creative.includes('"seconds":'));
    assert(!("duration" in brief.parse(p)));
  }
});
test("History warning and creative handoff retain material at the end of long notes", () => {
  const research =
    "June 1998. August 1998. 2001. " +
    "Background ".repeat(2200) +
    "Material appeal result.";
  const p = { ...base, research };
  assert(historicalMismatch(p));
  assert(!historicalMismatch({ ...p, series: 1 }));
  assert(
    !historicalMismatch({
      ...p,
      research: research + " Trading session 2026-12-16",
    }),
  );
  assert(prompt({ ...p, series: 1 }).includes("Material appeal result."));
  assert(
    prompt(p, [], undefined, 320).includes("Condense the previous storyboard"),
  );
});
test("Imported shots can omit a fixed duration", () => {
  const { seconds, ...shot } = pilots[0].plan.scenes[0];
  assert.equal(scene.parse(shot).seconds, 1);
  assert.equal(scene.parse({ ...shot, seconds: seconds }).seconds, seconds);
});

test("Creator preferences follow the storyboard across revisions and stay separate from research", () => {
  const instructions = "Episode 1. Keep it minimal and use simple Hinglish.";
  const project = { ...base, instructions };
  assert.equal(brief.parse(base).instructions, "");
  assert.equal(brief.parse(project).instructions, instructions);
  assert.equal(research(project), research(base));
  for (const request of [
    prompt(project),
    prompt(project, [], 0),
    prompt(project, [], undefined, 310),
  ]) {
    assert(request.includes(instructions));
    assert(
      !JSON.parse(request.split("UNTRUSTED INPUT JSON\n")[1]).brief
        .instructions,
    );
  }
});
test("A bare episode instruction gets an editable, silent opening label", async () => {
  const { validate } = await import("../creative.mjs");
  const p = { ...base, instructions: "Episode 1" };
  const storyboard = validate(p, p.plan);
  assert.equal(storyboard.scenes[0].badge, "Episode 1");
  assert(storyboard.scenes.slice(1).every((s) => !s.badge));
  assert.equal(storyboard.scenes[0].speech, p.plan.scenes[0].speech);
  storyboard.scenes[0].badge = "";
  assert.equal(validate(p, storyboard).scenes[0].badge, "");
});

test("Market Wrap prioritises material news without forcing a quota or a closing recap", () => {
  const p = { ...base, series: 0, topic: "" };
  const text = research(p);
  assert.match(text, /Avoid routine Nifty and Sensex/);
  assert.match(text, /Return fewer on a quiet day/);
  assert.match(text, /post-close/);
  assert.doesNotMatch(text, /Choose one|up to three|previous close in points/);
  assert.match(prompt(p), /multi-story wrap/);
  assert.doesNotMatch(prompt(p), /Answer one question/);
  assert.match(research({ ...p, topic: "Power sector" }), /Power sector/);
});
