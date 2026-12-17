import test from "node:test";
import assert from "node:assert/strict";
import { defaults, series } from "../series.mjs";
import { research, prompt, scene, brief, plan } from "../creative.mjs";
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
test("Research notes work without citation fields across all series", () => {
  const { sources, ...notesOnly } = base;
  for (const i of series.keys()) {
    const input = { ...notesOnly, series: i, research: "A note without links" };
    assert.equal(brief.parse(input).research, input.research);
    assert.doesNotMatch(
      research(input),
      /direct URL|publication date|source ID/i,
    );
    const text = prompt({ ...input, sources });
    assert(!text.includes(sources));
    assert.doesNotMatch(text, /"url":|"published":|"event":/);
  }
});

test("Optional citation data cannot block claims or replace evidence", () => {
  const sample = pilots[0].plan;
  const claim = {
    text: "Example",
    evidence: "Research notes",
    limits: "Illustrative",
  };
  for (const type of [
    "fact",
    "hypothetical",
    "hypothesis",
    "estimate",
    "opinion",
    "interpretation",
  ]) {
    const parse = (extra) =>
      plan.safeParse({ ...sample, claims: [{ ...claim, type, ...extra }] });
    assert(parse({}).success);
    assert(parse({ url: "", event: null, published: "" }).success);
    const bad = parse({
      url: "javascript:alert(1)",
      event: "a".repeat(120),
      published: 123,
    });
    assert.equal(bad.data.claims[0].url, undefined);
    assert.equal(parse({ url: base.sources }).data.claims[0].url, base.sources);
    assert(!parse({ evidence: "" }).success);
  }
});

test("The Real Story is a single uncapped film", () => {
  for (const [i, name] of series.entries()) {
    const p = { ...base, series: i };
    const request = research(p);
    for (const required of [
      name,
      p.topic,
      p.date,
      guides[i].research,
      i === 0
        ? "No fixed story count"
        : i === 1
          ? "No time limit"
          : "up to three",
    ])
      assert(request.includes(required));
    if (i === 1) {
      for (const text of [request, prompt(p)]) {
        assert.match(text, /No time limit/);
        assert.match(text, /one complete standalone episode/);
        assert.doesNotMatch(
          text,
          /ALL parts together|within 5 minutes|Infinity|five-minute/,
        );
        assert.doesNotMatch(text, /293\.9 seconds/);
        assert.doesNotMatch(text, /write only the requested part/i);
      }
    } else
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
test("The Real Story asks for a scene and keeps evidence separate", () => {
  const p = { ...base, series: 1, topic: "Rent money · Part 2 of 3" };
  assert.equal(series[1], "The Real Story");
  assert.doesNotMatch(research(p), /fact brief|• Takeaway|• Evidence/);
  for (const text of [research(p), prompt(p)]) {
    for (const term of [
      "standalone",
      "Resolve the central question",
      "dramatization",
      "Hinglish",
      p.topic,
    ])
      assert(text.includes(term), term);
  }
  assert.match(research(p), /fact-check notes/);
  const dialogue = prompt({
    ...p,
    format: "Auto",
    characters: "Auto",
    supporting: "Auto",
    voice: "Female",
  });
  assert.match(dialogue, /storyVoice/);
  assert.doesNotMatch(dialogue, /same Guest/);
  assert.doesNotMatch(dialogue, /answer directly with a worked example/);
  assert.doesNotMatch(research({ ...p, series: 3 }), /cliffhanger/);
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
