import test from "node:test";
import assert from "node:assert/strict";
import { roster, suggestedCast } from "../cast.mjs";
import { castFor, defaults } from "../series.mjs";
import { settings, scene, prompt } from "../creative.mjs";
import { pilots } from "../pilots.mjs";
import { stage } from "../motion.mjs";
const p = {
  ...defaults,
  ...pilots[2],
  topic: "Stock split",
  date: "2026-12-16",
  sources: "",
};
const s = p.plan.scenes[0];
test("All approved portraits are selectable, included in the writer brief and render distinctly", async () => {
  const request = prompt(p);
  const frames = new Set();
  for (const { name } of roster) {
    assert(request.includes(name));
    assert.equal(settings.parse({ ...p, characters: name }).characters, name);
    const line = scene.parse({ ...s, character: name });
    assert.equal(castFor(p, line, 0), name);
    const shot = await stage(p, line, 0, 270);
    frames.add(shot(0.6, "", true).toBuffer("image/png").toString("base64"));
  }
  assert.equal(frames.size, 15);
  assert.throws(() => scene.parse({ ...s, character: "Unknown" }));
});
test("Casting follows series, subject, speaker and scene overrides", () => {
  assert.equal(suggestedCast({ ...p, series: 2 })[0], "T365 Assistant");
  assert.equal(
    suggestedCast({ ...p, series: 0, topic: "FII block deals" })[1],
    "Big Whale",
  );
  assert.equal(
    castFor({ ...p, topic: "Repo rate" }, { ...s, speaker: "Host" }, 0),
    "Rupee Man",
  );
  assert.equal(castFor(p, { ...s, speaker: "Guest" }, 0), "Aam Investor");
  const line = { ...s, character: "The Analyst" };
  assert.equal(
    castFor({ ...p, characters: "Bull Bhai" }, line, 0),
    "The Analyst",
  );
  assert.equal(castFor({ ...p, characters: "Off" }, line, 0), null);
  assert.equal(castFor(p, { ...line, kind: "demo" }, 0), null);
  assert.equal(castFor(p, { ...line, kind: "bars" }, 0), null);
  assert.equal(
    castFor(
      { ...p, characters: "Bull & Bear" },
      { ...line, character: "Hide" },
      0,
    ),
    null,
  );
});

import { actorFor, castPair } from "../series.mjs";
import { lineFor } from "../voice.mjs";

test("Each actor has a reusable profile and a matching preview through cutaways", () => {
  const project = { ...p, castVoices: true, format: "Dialogue" };
  const voices = new Set();
  for (const { name } of roster) {
    const shot = { ...s, character: name, speaker: "Host" };
    const audio = lineFor(project, shot);
    voices.add(JSON.stringify([audio.voice, audio.mix]));
    assert.equal(
      audio.file,
      lineFor(
        { ...project, characters: name, plan: undefined },
        { speech: s.speech, speaker: "Host" },
      ).file,
    );
  }
  assert.equal(voices.size, 15);
  const guest = { ...s, character: "Aam Investor", speaker: "Guest" };
  const host = { ...s, character: "The Analyst", speaker: "Host" };
  const cut = { ...s, kind: "bars", speaker: "Host", character: "Hide" };
  project.plan = { scenes: [guest, host, cut] };
  assert.deepEqual(castPair(project), ["The Analyst", "Aam Investor"]);
  assert.equal(actorFor(project, cut), "The Analyst");
  assert.equal(lineFor(project, cut).file, lineFor(project, host).file);
  assert.equal(castFor(project, cut, 2), null);
  assert.equal(
    lineFor({ ...project, characters: "Off" }, host).file,
    lineFor({ ...project, castVoices: false }, host).file,
  );
});

import { createCanvas } from "@napi-rs/canvas";
import { puppet, lipTrack } from "../presenters.mjs";
test("Every approved character moves independently of the background and reacts to speech", () => {
  const canvas = createCanvas(380, 340),
    c = canvas.getContext("2d");
  function pose(name, time, energy, active = true) {
    c.clearRect(0, 0, 380, 340);
    puppet(c, name, 190, 318, 300, time, 0.36, energy, { active });
    return canvas.toBuffer("image/png");
  }
  for (const { name } of roster) {
    const rest = pose(name, 0.37, 0);
    assert.notDeepEqual(
      rest,
      pose(name, 0.37, 0.88),
      name + " responds to the speaking track",
    );
    assert.notDeepEqual(
      rest,
      pose(name, 0.98, 0),
      name + " moves between frames",
    );
    assert.deepEqual(
      pose(name, 0.62, 0, false),
      pose(name, 0.62, 0.88, false),
      name + " stays quiet while listening",
    );
  }
});
test("Mouth animation follows voiced time with rounded vowels and lip closures", () => {
  assert.deepEqual(lipTrack([0, 1, 0, 1, 0], "पू"), [
    [0, 0],
    [0.12, 0],
    [0, 0],
    [1, 1],
    [0, 0],
  ]);
});

import { intentFor, emphasisFrame, expressionAmount } from "../performance.mjs";

test("Acting uses the line and an optional direction", () => {
  const line = {
    speech: "आज पचास रुपये।",
    title: "Look here",
    character: "Bull Bhai",
  };
  assert.equal(intentFor(line), "Relaxed");
  assert.equal(intentFor({ ...line, speech: "इस चार्ट को देखिए।" }), "Explain");
  assert.equal(scene.parse({ ...s, intent: "Point" }).intent, "Explain");
  assert.equal(scene.parse({ ...s, intent: "Signature" }).intent, "Relaxed");
  assert.equal(intentFor({ ...line, speech: "जोखिम कितना है?" }), "Concern");
  assert.equal(intentFor({ ...line, reading: "Aside" }), "Playful");
  assert.equal(
    intentFor({ ...line, reading: "Question", intent: "Relaxed" }),
    "Relaxed",
  );
  assert.equal(scene.parse({ ...s, intent: "Explain" }).intent, "Explain");
  assert.throws(() => scene.parse({ ...s, intent: "Unknown" }));
});
test("Expression peaks once on speech and never appears on a listener", () => {
  const track = Array(90).fill(0);
  assert.equal(expressionAmount(0.5, 1.5, emphasisFrame(track, "Question")), 0);
  track[45] = 1;
  const peak = emphasisFrame(track, "Question");
  assert.equal(peak, 45);
  assert.equal(expressionAmount(0.5, 1.5, peak), 1);
  function draw(intent, time, active = true) {
    const canvas = createCanvas(330, 330);
    puppet(
      canvas.getContext("2d"),
      "Bull Bhai",
      165,
      328,
      320,
      time,
      time / 3,
      0.5,
      { intent, peak, active },
    );
    // Check brow motion independently of the speaking mouth shape.
    return canvas.getContext("2d").getImageData(94, 55, 142, 60).data;
  }
  for (const time of [0.3, 2.7])
    assert.deepEqual(draw("Question", time), draw("Relaxed", time));
  assert.notDeepEqual(draw("Question", 1.5), draw("Relaxed", 1.5));
  assert.deepEqual(draw("Question", 1.5, false), draw("Relaxed", 1.5, false));
});

test("Bull keeps his hands down throughout each expression and the outro", () => {
  const canvas = createCanvas(360, 360),
    c = canvas.getContext("2d");
  function jacket(intent, time) {
    c.clearRect(0, 0, 360, 360);
    puppet(c, "Bull Bhai", 180, 330, 328, time, time / 2, 0.6, {
      intent,
      peak: 30,
    });
    return c.getImageData(0, 218, 360, 142).data;
  }
  for (let frame = 0; frame <= 60; frame += 3) {
    const time = frame / 30,
      neutral = jacket("Relaxed", time);
    for (const intent of [
      "Explain",
      "Question",
      "Encourage",
      "Point",
      "Signature",
      "Reveal",
    ]) {
      assert(
        jacket(intent, time).every((v, i) => v === neutral[i]),
        intent + " changed jacket at " + frame,
      );
    }
  }
});

test("Market Reporter keeps the same market microphone while talking and listening", () => {
  const canvas = createCanvas(328, 328);
  const c = canvas.getContext("2d");
  function mic(active) {
    c.clearRect(0, 0, 328, 328);
    puppet(c, "Market Reporter", 164, 328, 328, 1, 0.46, active ? 0.7 : 0, {
      intent: "Question",
      active,
    });
    return c.getImageData(84, 227, 54, 40).data;
  }
  const resting = mic(false);
  assert.deepEqual(mic(true), resting);
  // Green candlesticks on the mic flag distinguish it from the red blazer.
  assert(
    resting.some((v, i) => i % 4 === 1 && v > 145 && v > resting[i - 1] * 1.5),
  );
});

import { sceneChoices, dialogue } from "../series.mjs";
test("Reporter leads a wrap with optional specialists and matching voices", () => {
  const wrap = {
    ...p,
    characters: "Market Reporter",
    series: 0,
    topic: "Inflation",
    format: "Narrator",
    castVoices: true,
    plan: { scenes: [] },
  };
  const lead = { ...s, speaker: "Host", character: "Auto" };
  const guest = { ...lead, speaker: "Guest", title: "Inflation" };
  assert.deepEqual(castPair(wrap), ["Market Reporter", "Rupee Man"]);
  assert.equal(actorFor(wrap, lead), "Market Reporter");
  assert.equal(
    actorFor(wrap, { ...lead, character: "Big Whale" }),
    "Market Reporter",
  );
  assert.equal(actorFor(wrap, guest), "Rupee Man");
  const custom = { ...wrap, supporting: ["Rupee Man", "The Analyst"] };
  assert.deepEqual(settings.parse(custom).supporting, custom.supporting);
  assert.match(prompt(custom), /Primary host must be Market Reporter/);
  assert.match(prompt(custom), /Rupee Man, The Analyst/);
  assert.deepEqual(sceneChoices(custom), [
    "Market Reporter",
    "Rupee Man",
    "The Analyst",
  ]);
  assert.equal(
    actorFor(custom, { ...guest, title: "Quarterly results" }),
    "The Analyst",
  );
  assert.equal(
    actorFor(custom, { ...guest, character: "Big Whale" }),
    "Rupee Man",
  );
  assert.equal(
    castFor(custom, { ...lead, character: "Big Whale" }, 0),
    "Market Reporter",
  );
  assert.notEqual(lineFor(custom, guest).file, lineFor(custom, lead).file);
  assert.equal(castFor(custom, { ...guest, kind: "bars" }, 0), null);
  assert.throws(() => settings.parse({ ...wrap, supporting: ["Unknown"] }));
  assert.throws(() => settings.parse({ ...wrap, supporting: [] }));
  assert.throws(() =>
    settings.parse({ ...wrap, supporting: ["Big Whale", "Big Whale"] }),
  );
  assert.equal(
    settings.parse({ ...p, supporting: undefined }).supporting,
    "Auto",
  );
});
test("Host only overrides old guest lines, and story Off overrides all roles", async () => {
  const guest = { ...s, speaker: "Guest", character: "The Analyst" };
  const solo = {
    ...p,
    characters: "Market Reporter",
    supporting: "Off",
    castVoices: true,
    format: "Dialogue",
    plan: { scenes: [guest] },
  };
  assert.deepEqual(castPair(solo), ["Market Reporter", null]);
  assert.equal(dialogue(solo), false);
  assert.equal(actorFor(solo, guest), "Market Reporter");
  assert.equal(castFor(solo, guest, 0), "Market Reporter");
  assert.equal(
    lineFor(solo, guest).file,
    lineFor(solo, { ...guest, character: "Auto", speaker: "Host" }).file,
  );
  const frame = await stage(solo, guest, 0, 270);
  assert.ok(frame(0.5, "", true).toBuffer("image/png").length);
  const none = { ...solo, characters: "Off", supporting: ["The Analyst"] };
  assert.equal(actorFor(none, guest), null);
  assert.equal(castFor(none, guest, 0), null);
  assert.deepEqual(sceneChoices(none), []);
  assert.deepEqual(
    castPair({
      ...p,
      series: 0,
      topic: "Inflation",
      supporting: ["Rupee Man"],
    }),
    ["Market Reporter", "Rupee Man"],
  );
});
