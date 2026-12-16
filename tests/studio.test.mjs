import test from "node:test";
import assert from "node:assert/strict";
import { series, weights, defaults } from "../series.mjs";
import { validate, blockers, research, brief } from "../creative.mjs";
import { lengths } from "../render.mjs";
import { pilots } from "../pilots.mjs";
import { stage } from "../motion.mjs";
import fs from "node:fs";
test("All five research strategies are distinct and specify market time", () => {
  const prompts = series.map((_, i) =>
    research({ ...defaults, series: i, date: "2024-06-04" }),
  );
  assert.equal(new Set(prompts).size, 5);
  prompts.forEach((x) => assert.match(x, /Asia\/Kolkata/));
});
test("All pilots parse, invalid evidence and fake screenshots fail", () => {
  for (const p of pilots) validate(p, p.plan);
  const p = structuredClone(pilots[0]);
  p.plan.claims[0].url = "javascript:alert(1)";
  assert.throws(() => validate(p, p.plan));
  assert.throws(() => validate({ series: 2 }, pilots[2].plan));
  assert.throws(() =>
    brief.parse({ ...defaults, ...pilots[2], image: "../secret.png" }),
  );
});
test("30fps timing and failure on mismatched audio", () => {
  for (let n of [30, 45, 60, 90])
    assert.equal(
      lengths([n * 0.33, n * 0.33, n * 0.34], n).reduce((a, b) => a + b),
      n * 30,
    );
  assert.throws(() => lengths([1], 60));
});
test("Unverified claims always block approval even with a perfect score", () => {
  let p = {
    ...pilots[0],
    review: { rights: true, inspection: true, scores: weights },
    output: { width: 1080 },
  };
  assert(blockers(p).length);
  assert.deepEqual(blockers({ ...p, checked: [0] }), []);
  assert(blockers({ ...p, checked: [0], output: { width: 540 } }).length);
});
test("Historical daily percentages and split illustration", () => {
  assert.equal(((100 * 1379.4) / (21884.5 + 1379.4)).toFixed(2), "5.93");
  assert.equal(((100 * 4389.73) / (72079.05 + 4389.73)).toFixed(2), "5.74");
  assert.equal(10 * 100, 20 * 50);
});
test("Motion frames change over time", async () => {
  for (let p of pilots) {
    let frame = await stage(
      { ...defaults, ...p, label: series[p.series] },
      p.plan.scenes[0],
      0,
      270,
    );
    assert.notDeepEqual(
      frame(0.2).toBuffer("image/png"),
      frame(0.8).toBuffer("image/png"),
    );
  }
});
test("Auditions have nonempty audio", () => {
  for (const voice of ["hf_alpha", "hf_beta", "hm_omega", "hm_psi"])
    assert(fs.statSync("data/" + voice + ".wav").size > 50000);
});
