import test from "node:test";
import assert from "node:assert/strict";
import { createCanvas } from "@napi-rs/canvas";
import { defaults } from "../series.mjs";
import { prompt } from "../creative.mjs";
import { lineFor, timing, lineRate, speakingRate } from "../voice.mjs";
import { evidenceCard } from "../mystery.mjs";

const p = {
  ...defaults,
  series: 3,
  topic: "Bonus shares",
  date: "2026-12-17",
  sources: "",
  research: "",
  characters: "Professor Owl",
  supporting: ["Aam Investor"],
  castVoices: true,
};
const guess = {
  kind: "clue",
  reading: "Question",
  speech: "अब एक शेयर का भाव क्या होगा?",
  speaker: "Host",
};
const reply = {
  kind: "dial",
  reading: "Explain",
  speech: "मुझे लगा कि भाव वही रहेगा।",
  speaker: "Guest",
};
test("Mystery prompt supports a guest opening and a solo viewer puzzle", () => {
  const text = prompt(p);
  assert.match(text, /Either can open/);
  assert.match(text, /Spell numbers in Hindi words/);
  assert.match(text, /later clue with reading Reveal/);
  assert.match(prompt({ ...p, format: "Narrator" }), /Use one Host throughout/);
  assert.doesNotMatch(prompt({ ...p, series: 4 }), /Either can open/);
});
test("Mystery guests have a distinct voice even on clue shots", () => {
  assert.notEqual(lineFor(p, guess).voice, lineFor(p, reply).voice);
  assert.equal(
    lineFor(p, reply).voice,
    lineFor(p, { ...reply, kind: "clue", character: "Hide" }).voice,
  );
});
test("Prediction pause exceeds turn pause and quick figures get breathing room", () => {
  const { counts } = timing(p, [guess, reply, guess], [2, 2, 2]);
  assert.ok(counts[0] > counts[1]);
  assert.ok(
    lineRate(p, { reading: "Numbers" }, 1.5, "एक शेयर अब सौ रुपये का") <
      speakingRate(p),
  );
});
test("Mystery answer remains sealed on the cover and opens in playback", () => {
  function frame(hero, t, cover = false) {
    const canvas = createCanvas(270, 480);
    const c = canvas.getContext("2d");
    c.scale(0.25, 0.25);
    evidenceCard(c, { hero, reading: "Reveal" }, t, cover);
    return canvas.data();
  }
  assert.deepEqual(frame("A", 1, true), frame("B", 1, true));
  assert.deepEqual(frame("A", 0), frame("B", 0));
  assert.notDeepEqual(frame("A", 1), frame("B", 1));
});
