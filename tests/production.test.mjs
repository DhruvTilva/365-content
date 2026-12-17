import test from "node:test";
import assert from "node:assert/strict";
import { productionRun, writerEvent } from "../production.mjs";
test("only public writer milestones reach the feed", () => {
  for (const type of ["reasoning", "command_execution", "unknown"])
    assert.equal(
      writerEvent({ type: "item.completed", item: { type, text: "private" } }),
      undefined,
    );
  assert.equal(
    writerEvent({
      type: "item.completed",
      item: { type: "agent_message", text: "private" },
    }),
    "Received a writer response",
  );
  assert.equal(
    writerEvent({
      type: "item.started",
      item: { type: "web_search", query: "private" },
    }),
    "Searching the web",
  );
});
test("progress follows the storyboard, resets on rewrite and bounds activity", () => {
  const run = productionRun("generate");
  const p = {
    id: "1",
    series: 0,
    characters: "Market Reporter",
    plan: {
      scenes: ["Fuel", "Rupee"].map((title) => ({
        title,
        kind: "dial",
        speech: "क्या?",
        caption: "Kya?",
        storyStart: true,
      })),
    },
  };
  run.update(p, "Narration");
  assert.equal(run.snapshot().preview.scene.cast[0], "Market Reporter");
  run.update(p, "Rendering shot 2");
  assert.equal(run.snapshot().preview.scene.badge, "Khabar 2");
  const count = run.history().events.length;
  run.update(p, "Rendering shot 2");
  assert.equal(run.history().events.length, count);
  run.update(p, "Shortening the script");
  assert.equal(run.snapshot().preview, undefined);
  run.update({ ...p, characters: "Off" }, "Narration");
  assert.deepEqual(run.snapshot().preview.scene.cast, []);
  run.update(p, "Mixing audio");
  assert.equal(run.snapshot().phase, 3);
  for (let i = 0; i < 90; i++) run.add("Studio", "event");
  assert.equal(run.history().events.length, 80);
});
