import { test } from "node:test";
import assert from "node:assert/strict";
import {
  defaults,
  genders,
  delivery,
  profile,
  postCaption,
  genderOf,
} from "../series.mjs";
import { timing, pronunciation, lineFor, speakingRate } from "../voice.mjs";
import { inspect } from "../render.mjs";
import { settings } from "../creative.mjs";
test("New default and legacy projects can use the same editor", () => {
  assert.equal(defaults.voice, "Female");
  assert.equal(genderOf("hm_psi"), "Male");
  assert.equal(genderOf("inaya"), "Female");
  assert.equal(
    settings.parse({ ...defaults, voice: "hf_beta", pace: undefined }).pace,
    "Conversational",
  );
  assert.throws(() => settings.parse({ ...defaults, pace: "chipmunk" }));
  for (const voice of genders) {
    const speakers = new Set();
    for (const series of delivery.keys()) {
      const [speaker] = profile({ voice, series });
      speakers.add(speaker);
      assert.equal(genderOf(speaker), voice);
      assert(
        +inspect("data/" + voice + "-" + series + ".wav").format.duration > 2,
      );
    }
    assert.equal(speakers.size, 5);
  }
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
  assert.equal(a.rate, speakingRate({ ...p, pace: "Brisk" }));
  assert(speakingRate({ ...p, voice: "M4", pace: "Relaxed" }) < 1);
  const b = timing(p, scenes, Array(6).fill(4.7 * a.rate));
  assert(b.duration < 30 && b.duration > 28.2);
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

test("Post copy retains a single disclosure for synthesis only", () => {
  const copy = postCaption(defaults, "Details");
  assert.match(copy, /AI-generated/);
  assert.equal(postCaption(defaults, copy), copy);
  assert.equal(
    postCaption({ ...defaults, audio: "upload.wav" }, "Details"),
    "Details",
  );
});

test("Hindi readings preserve units, decimal zeros and dictionary boundaries", () => {
  assert.equal(
    pronunciation("₹1,60,000 और -७.०८%"),
    "एक लाख साठ हज़ार रुपये और माइनस सात दशमलव शून्य आठ परसेंट",
  );
  assert.equal(
    pronunciation("₹2.5 करोड़, ₹1।"),
    "दो दशमलव पाँच करोड़ रुपये, एक रुपया।",
  );
  assert.equal(
    pronunciation("SENSEX NSE MYNSE 2026-12-15", { nse: "BSE" }),
    "सेंसेक्स BSE MYNSE 2026-12-15",
  );
  assert.equal(
    pronunciation("Nifty Bank, A+B", {
      "Nifty Bank": "बैंक निफ़्टी",
      "A+B": "जोड़",
    }),
    "बैंक निफ़्टी, जोड़",
  );
});

test("Scene delivery changes the cached performance and cut rhythm", () => {
  const scene = { speech: "अब ये देखो।" };
  const aside = { ...scene, reading: "Aside" };
  const reveal = { ...scene, reading: "Reveal" };
  assert.equal(lineFor(defaults, { speech: "₹20" }).reading, "Numbers");
  assert.equal(lineFor(defaults, { speech: "कितने?" }).reading, "Question");
  assert.notEqual(
    lineFor(defaults, aside).file,
    lineFor(defaults, reveal).file,
  );
  const cuts = timing(defaults, [aside, scene, reveal], [2, 2, 2]);
  assert(cuts.counts[0] < cuts.counts[1]);
});

test("Speak prices in rupees and paise without rounding scaled figures", () => {
  assert.equal(pronunciation("₹186.65"), "एक सौ छियासी रुपये पैंसठ पैसे");
  assert.equal(pronunciation("₹1.01 और ₹0.5"), "एक रुपया एक पैसा और पचास पैसे");
  assert.equal(pronunciation("-₹20.00"), "माइनस बीस रुपये");
  assert.equal(pronunciation("₹2.05 लाख"), "दो दशमलव शून्य पाँच लाख रुपये");
  assert.equal(pronunciation("₹0.005"), "शून्य दशमलव शून्य शून्य पाँच रुपये");
});
test("Context determines the spoken form of quantities and ratios", () => {
  assert.equal(
    pronunciation("1:1 बोनस पर २०० शेयर"),
    "एक पर एक बोनस पर दो सौ शेयर",
  );
  assert.equal(
    pronunciation("1,500 shares, 15 दिन"),
    "एक हज़ार पाँच सौ शेयर, पंद्रह दिन",
  );
  assert.equal(
    pronunciation("ABC123 11:15 2026-12-15 1:1"),
    "ABC123 11:15 2026-12-15 1:1",
  );
  assert.equal(
    pronunciation("1:1 बोनस", { "1:1 बोनस": "हर शेयर पर एक और" }),
    "हर शेयर पर एक और",
  );
});
test("Dialogue pickups keep a shorter gap than a deliberate reveal", () => {
  for (const series of [0, 2, 3, 4]) {
    const p = { ...defaults, series, format: "Dialogue" };
    const host = { speaker: "Host", speech: "कितने शेयर?", kind: "dial" };
    const guest = { speaker: "Guest", speech: "दो सौ।", kind: "dial" };
    const gap = (reading) =>
      timing(p, [host, { ...guest, reading }], [1, 1]).counts[0];
    assert(gap("Explain") < gap("Reveal"));
  }
});

test("What Nobody Noticed speaks F&O in full without changing other series or overrides", () => {
  const p = { ...defaults, series: 4, castVoices: true };
  for (const speech of [
    "F&O",
    "F & O",
    "एफ एंड ओ",
    "एफ़ एंड ओ",
    "Futures and Options",
  ]) {
    const scene = { speech: speech + " में क्या हुआ?", speaker: "Host" };
    assert.equal(lineFor(p, scene).text, "फ्यूचर्स और ऑप्शन्स में क्या हुआ?");
    assert.equal(scene.speech, speech + " में क्या हुआ?");
  }
  const scene = { speech: "एफ एंड ओ" };
  assert.equal(
    lineFor({ ...p, dictionary: { "एफ एंड ओ": "एफ और ओ" } }, scene).text,
    "एफ और ओ",
  );
  for (const series of [0, 1, 2, 3])
    assert.equal(lineFor({ ...p, series }, scene).text, scene.speech);
});

test("Analysis recognizes market vocabulary and keeps short labels inside names intact", async () => {
  const { analysisTerms } = await import("../market-speech.mjs");
  const p = { ...defaults, series: 4 };
  const read = (speech, dictionary = {}) =>
    lineFor({ ...p, dictionary }, { speech }).text;
  for (const [alias, spoken] of Object.entries(analysisTerms))
    assert.equal(read(alias), spoken, alias);
  assert.equal(read("P/E ratio और ईपीएस"), "पी ई रेशियो और प्रति शेयर कमाई");
  assert.equal(
    read("Q1 में YoY, फिर QoQ"),
    "पहली तिमाही में साल दर साल, फिर तिमाही दर तिमाही",
  );
  assert.equal(
    read("OPEN hope pe ABCIPO NSE123"),
    "OPEN hope pe ABCIPO NSE123",
  );
  assert.equal(read("EPS", { EPS: "ई पी एस" }), "ई पी एस");
  assert.equal(read("f & o और NAV"), "फ्यूचर्स और ऑप्शन्स और नेट एसेट वैल्यू");
  assert.equal(lineFor({ ...p, series: 3 }, { speech: "EPS" }).text, "ई पी एस");
});
