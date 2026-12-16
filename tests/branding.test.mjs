import { test } from "node:test";
import assert from "node:assert/strict";
import { closing, blue, green, light, dark, outroFrames } from "../brand.mjs";
import { defaults } from "../series.mjs";
import { stage } from "../motion.mjs";
import { pilots } from "../pilots.mjs";
test("Home page brand tokens and both logo reveals", async () => {
  assert.equal(blue, defaults.color);
  assert.equal(light.bg, "#F9F7EF");
  assert.equal(dark.bg, "#08090E");
  const p = { ...defaults, ...pilots[2], label: "Market Mysteries" };
  const panel = (await stage(p, p.plan.scenes[0], 0, 270))(0.72, "", true);
  for (const bright of [true, false]) {
    const shot = closing(540, bright, Array(6).fill(panel));
    const intro = shot(4).toBuffer("image/png");
    const logo = shot(61);
    const bytes = logo.data();
    assert.notDeepEqual(logo.toBuffer("image/png"), intro);
    for (const color of [blue, green, bright ? light.ink : dark.ink])
      assert(bytes.includes(Buffer.from(color.slice(1) + "FF", "hex")), color);
  }
  assert.equal(outroFrames / 30, 2.7);
});
test("Covers use current brand even for projects with original mint default", async () => {
  const p = {
    ...defaults,
    ...pilots[2],
    label: "Market Mysteries",
    color: "#65edc4",
  };
  const canvas = (await stage(p, p.plan.scenes[0], 0, 540))(0.7, "", true);
  assert(canvas.data().includes(Buffer.from("2563ebff", "hex")));
  assert(!canvas.data().includes(Buffer.from("65edc4ff", "hex")));
});
