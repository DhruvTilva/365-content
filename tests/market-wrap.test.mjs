import test from "node:test";
import assert from "node:assert/strict";
import { wrapScenes } from "../market-wrap.mjs";
import { validate, prompt } from "../creative.mjs";
import { defaults, actorFor, castFor } from "../series.mjs";
import { pilots } from "../pilots.mjs";
import { timing, lineFor } from "../voice.mjs";

const reporter = "Market Reporter";
const p = {
  ...defaults,
  ...pilots[0],
  series: 0,
  date: "2026-12-16",
  topic: "Business news",
  sources: "",
  characters: reporter,
  castVoices: true,
  format: "Dialogue",
  supporting: ["The Analyst"],
};
const base = {
  ...pilots[2].plan.scenes[0],
  speech: "क्या बदला?",
  caption: "Kya badla?",
  character: "The Analyst",
  speaker: "Guest",
};
const plan = {
  ...p.plan,
  scenes: [
    { ...base, storyStart: true, badge: "Episode 1" },
    { ...base, storyStart: false },
    { ...base, storyStart: true },
    { ...base, storyStart: false },
  ],
};

test("Market Wrap instructions identify independent stories on generation, rewrite and condensation", () => {
  for (const text of [
    prompt(p),
    prompt(p, [], 1),
    prompt(p, [], undefined, 310),
  ])
    assert.match(text, /storyStart/);
  assert.doesNotMatch(prompt({ ...p, series: 1 }), /storyStart/);
  assert.throws(
    () => validate(p, { ...plan, scenes: [base, base] }, { generated: true }),
    /boundaries/,
  );
  assert.equal(
    validate(p, plan, { generated: true }).scenes[2].storyStart,
    true,
  );
});

test("Host announces each item once while guests and episode labels survive", () => {
  const project = { ...p, plan };
  const shots = wrapScenes(project);
  assert.deepEqual(
    shots.map((s) => s.storyNumber),
    [1, 1, 2, 2],
  );
  assert.deepEqual(
    shots.map((s) => s.storyEnd),
    [false, true, false, false],
  );
  assert.equal(shots[0].badge, "Khabar 1 · Episode 1");
  assert.equal(shots[1].badge, "Khabar 1");
  assert.equal(shots[0].speech, "आज की खबर नंबर एक। क्या बदला?");
  assert.equal(shots[1].speech, base.speech);
  assert.equal(shots[2].speech, "खबर नंबर दो। क्या बदला?");
  assert.equal(shots[2].caption, "Khabar number 2. Kya badla?");
  assert.equal(actorFor(project, shots[0]), reporter);
  assert.equal(actorFor(project, shots[1]), "The Analyst");
  assert.equal(castFor(project, shots[2], 2), reporter);
  assert.match(lineFor(project, shots[2]).text, /खबर नंबर दो/);
  assert.equal(plan.scenes[0].speech, base.speech);
  assert.deepEqual(wrapScenes(project), shots);
  const { counts } = timing(project, shots, [2, 2, 2, 2]);
  assert.ok(counts[1] > counts[0]);
});

test("Scene edits renumber later items without repeating manually entered numbers", () => {
  const edit = structuredClone(plan);
  edit.scenes[1].storyStart = true;
  edit.scenes[2].speech = "खबर नंबर दो। क्या बदला?";
  edit.scenes[2].caption = "Khabar number 2. Kya badla?";
  const shot = wrapScenes({ ...p, plan: edit })[2];
  assert.equal(shot.speech, "खबर नंबर तीन। क्या बदला?");
  assert.equal(shot.caption, "Khabar number 3. Kya badla?");
  edit.scenes[2].storyStart = false;
  assert.deepEqual(
    wrapScenes({ ...p, plan: edit }).map((s) => s.storyNumber),
    [1, 2, 2, 2],
  );
});
test("Other series, uploads, and disabled story characters keep their roles", () => {
  assert.equal(wrapScenes({ ...p, series: 1, plan }), plan.scenes);
  const uploaded = wrapScenes({ ...p, audio: "clip.wav", plan });
  assert.equal(uploaded[2].speech, base.speech);
  assert.equal(uploaded[2].caption, base.caption);
  assert.equal(uploaded[2].badge, "Khabar 2");
  const off = { ...p, plan, characters: "Off" };
  const first = wrapScenes(off)[0];
  assert.equal(castFor(off, first, 0), null);
  assert.equal(first.speaker, "Host");
});

test("Market Wrap keeps the last reference, checks combined headlines and explains the impact aloud", () => {
  const research =
    "A merger [S1, S2]  Funding for A and a cancelled meeting for B [S3, S4]   Post-close update [S5]";
  const project = { ...p, research };
  for (const text of [
    prompt(project),
    prompt(project, [], 1),
    prompt(project, [], undefined, 310),
  ]) {
    const input = JSON.parse(text.split("UNTRUSTED INPUT JSON\n")[1]);
    assert.deepEqual(input.brief.research.split("\n\n"), [
      "A merger [S1, S2]",
      "Funding for A and a cancelled meeting for B [S3, S4]",
      "Post-close update [S5]",
    ]);
    assert.match(text, /each story needs an audible explanation/i);
    assert.match(text, /two unrelated bank updates/);
    assert.match(text, /intent Playful and reading Aside/);
    assert.match(text, /Keep serious updates straight/);
    assert.match(text, /wrapOmissions/);
    assert.doesNotMatch(
      text,
      /narrow the angle|Answer one question|4–6 distinct/,
    );
  }
  assert.equal(project.research, research);
  assert.match(
    prompt(project, [], undefined, 310),
    /Shorten within each khabar first/,
  );
  const other = prompt({ ...project, series: 1 });
  assert.doesNotMatch(
    other,
    /wrapOmissions|khabar first|two unrelated bank updates/,
  );
  assert.equal(
    JSON.parse(other.split("UNTRUSTED INPUT JSON\n")[1]).brief.research,
    research,
  );
});
test("Editorial omissions stay in Evidence without becoming scenes or claims", () => {
  const wrapOmissions = [
    { topic: "Late update", reason: "The filing date could not be confirmed." },
  ];
  const saved = validate(p, { ...plan, wrapOmissions }, { generated: true });
  assert.deepEqual(validate(p, saved).wrapOmissions, wrapOmissions);
  assert.deepEqual(saved.claims, plan.claims);
  assert.equal(wrapScenes({ ...p, plan: saved }).length, plan.scenes.length);
  assert.ok(!JSON.stringify(saved.scenes).includes("Late update"));
});
