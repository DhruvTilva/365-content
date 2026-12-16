import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { render } from "../render.mjs";
import { stage } from "../motion.mjs";
import { pilots } from "../pilots.mjs";
import { defaults } from "../series.mjs";
test("Missing speech profile aborts without silently switching voice", async () => {
  const p = {
    ...defaults,
    ...pilots[0],
    id: randomUUID(),
    voice: "missing-test-voice",
  };
  await assert.rejects(
    render(p, () => {}, new AbortController().signal),
    /FileNotFoundError|missing-test-voice/,
  );
});
test("Missing screenshot fails rendering", async () => {
  const p = { ...defaults, ...pilots[0], image: randomUUID() + ".png" };
  await assert.rejects(stage(p, { ...p.plan.scenes[0], kind: "demo" }, 0, 540));
});
test("Unsafe caption length rejects the frame", async () => {
  const p = { ...defaults, ...pilots[0], label: "Test" };
  const frame = await stage(p, p.plan.scenes[0], 0, 540);
  assert.throws(() => frame(0.5, "word ".repeat(60)), /Shorten caption/);
});
