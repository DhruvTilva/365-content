import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { brief, prompt, validate } from "../creative.mjs";
import { demoImage } from "../screenshots.mjs";
import { defaults } from "../series.mjs";
import { pilots } from "../pilots.mjs";
const images = [randomUUID() + ".png", randomUUID() + ".png"];
const project = { ...defaults, ...pilots[0], series: 2, images };
const plan = {
  ...project.plan,
  scenes: project.plan.scenes
    .slice(0, 2)
    .map((s, i) => ({ ...s, kind: "demo", screenshot: i + 1 })),
};
test("Hacks associates each narrated demo with its ordered attachment", () => {
  const p = brief.parse(project);
  assert.match(prompt(p), /2 attached screenshots/);
  const result = validate(p, plan, { generated: true });
  assert.deepEqual(
    result.scenes.map((s) => demoImage(p, s)),
    images,
  );
  assert.throws(
    () =>
      validate(
        p,
        { ...plan, scenes: [...plan.scenes].reverse() },
        { generated: true },
      ),
    /order/,
  );
  assert.throws(
    () =>
      validate(
        p,
        { ...plan, scenes: [plan.scenes[0], plan.scenes[0]] },
        { generated: true },
      ),
    /Missing demo/,
  );
  assert.throws(() => brief.parse({ ...p, images: ["../a.png"] }));
  assert.throws(() => brief.parse({ ...p, images: [randomUUID() + ".wav"] }));
  for (const screenshot of [undefined, 0, 3])
    assert.throws(() =>
      validate(p, {
        ...plan,
        scenes: [{ ...plan.scenes[0], screenshot }, plan.scenes[1]],
      }),
    );
});
test("Single-image projects still work and manual scene choices survive", () => {
  assert.equal(demoImage({ image: images[0] }, { kind: "demo" }), images[0]);
  assert.equal(demoImage(project, { kind: "dial" }), null);
  assert.equal(
    validate(project, { ...plan, scenes: [...plan.scenes].reverse() }).scenes[0]
      .screenshot,
    2,
  );
});
