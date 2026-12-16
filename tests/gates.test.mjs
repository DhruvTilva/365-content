import { test } from "node:test";
import assert from "node:assert/strict";
import { included } from "../codex.mjs";
import { pilots } from "../pilots.mjs";
import { validate, blockers } from "../creative.mjs";
import { calculations } from "../arithmetic.mjs";
import { stage } from "../motion.mjs";
import { defaults } from "../series.mjs";
test("Subscription guard rejects exhaustion, balance and unknown state", () => {
  let ok = { primary: { usedPercent: 10 }, credits: { hasCredits: false } };
  assert(included("plus", ok));
  for (const x of [
    undefined,
    {},
    { ...ok, secondary: { usedPercent: 100 } },
    { ...ok, credits: { hasCredits: true } },
    { ...ok, credits: undefined },
    { ...ok, spendControlReached: true },
  ])
    assert.equal(included("plus", x), false);
});
test("Bad arithmetic blocks release", () => {
  const p = structuredClone(pilots[0]);
  p.plan.caption = "10 × ₹100 = ₹2,000";
  assert.equal(calculations(p.plan)[0].calculated, 1000);
  assert(blockers(p).includes("Resolve incorrect financial arithmetic"));
});
test("OHLC validates range and renders candle and line charts", async () => {
  const p = { ...defaults, ...structuredClone(pilots[0]), label: "Chart" };
  let s = p.plan.scenes[0];
  s.kind = "candles";
  s.points = [
    { label: "A", value: 100, open: 90, low: 85, high: 80 },
    { label: "B", value: 90, open: 95, low: 80, high: 102 },
  ];
  assert.throws(() => validate(p, p.plan));
  s.points[0].high = 110;
  validate(p, p.plan);
  for (let kind of ["candles", "line"]) {
    s.kind = kind;
    const frame = await stage(p, s, 0, 270);
    assert(frame(0.55).toBuffer("image/png").length > 2000);
  }
});
