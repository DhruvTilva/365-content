import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { episodes, generateDraft } from "../episodes.mjs";
import { prompt, research } from "../creative.mjs";
import { opening, takeaway } from "../research.mjs";
import { pilots } from "../pilots.mjs";
import { defaults } from "../series.mjs";

const p = {
  ...defaults,
  ...pilots[2],
  id: randomUUID(),
  series: 3,
  topic: "Stock split",
  date: "2026-12-16",
  sources: "",
};
const intro = {
  ...p.plan.scenes[0],
  speaker: "Host",
  kind: "dial",
  intro: true,
};
const plan = { ...p.plan, scenes: [intro, ...p.plan.scenes.slice(1)] };
test("Recover incomplete claims in later parts before saving", async () => {
  const requests = [];
  const bad = {
    ...plan,
    claims: [{ ...plan.claims[0], type: "fact", evidence: "" }],
  };
  const write = async (request) => {
    requests.push(request);
    return { parts: [plan, requests.length === 1 ? bad : plan] };
  };
  const result = await generateDraft(
    "brief",
    write,
    new AbortController().signal,
    () => {},
  );
  assert.equal(requests.length, 2);
  assert.match(requests[1], /Part 2, claim 1, field evidence/);
  assert.equal(episodes(p, result).length, 2);
});

test("Stop after one failed retry and respect cancellation", async () => {
  let calls = 0;
  const write = async () => {
    calls++;
    return { claims: [] };
  };
  const controller = new AbortController();
  await assert.rejects(
    generateDraft("brief", write, controller.signal, () => {}),
    /one automatic retry/,
  );
  assert.equal(calls, 2);
  await assert.rejects(
    generateDraft("brief", write, controller.signal, (stage) => {
      if (stage.startsWith("Rechecking")) controller.abort();
    }),
    { name: "AbortError" },
  );
  assert.equal(calls, 3);
});
test("Every tutorial, mystery or analysis starts with a spoken subject and purpose", () => {
  for (const series of [2, 3, 4]) {
    const project = { ...p, series };
    if (series === 3) assert.match(opening[series], /\?$/);
    else assert.match(opening[series], /^Chaliye, aaj/);
    assert(research(project).includes(opening[series]));
    assert(research(project).includes(takeaway[series]));
    for (const text of [
      prompt(project),
      prompt(project, [], 0),
      prompt(project, [], undefined, 321),
    ])
      assert(text.includes(opening[series]) && text.includes(takeaway[series]));
    assert.match(
      prompt(project, [], undefined, 321),
      /Split the previous storyboard/,
    );
    assert.doesNotMatch(prompt(project, [], 0), /"parts"/);
  }
  assert.doesNotMatch(
    prompt({ ...p, series: 0 }),
    /"intro"|"parts"|Chaliye, aaj/,
  );
  assert.throws(() => episodes(p, p.plan), /introduction/);
  assert.throws(() => episodes(p, plan, true), /did not split/);
  assert.equal(episodes(p, plan)[0].plan.scenes[0].speech, intro.speech);
});
test("Parts get distinct linked projects with their own captions and reviews", () => {
  const result = { parts: [plan, plan] };
  const [a, b] = episodes({ ...p, output: {}, approved: true }, result);
  assert.equal(a.id, p.id);
  assert.notEqual(a.id, b.id);
  assert.deepEqual(b.partIds, [a.id, b.id]);
  assert.equal(a.plan.scenes[0].badge, "Part 1 of 2");
  assert.match(b.plan.caption, /^Part 2 of 2/);
  assert.equal(b.output, null);
  assert.equal(a.approved, false);
  assert.throws(() => episodes(p, { parts: [plan, p.plan] }), /part 2/);
  for (const overrides of [
    { series: 0 },
    { audio: "recording.wav" },
    { batchId: a.id },
  ])
    assert.throws(() => episodes({ ...p, ...overrides }, result), /parts/);
});
test("Hacks validates demo coverage and order across the full set", () => {
  const project = {
    ...p,
    series: 2,
    images: [randomUUID() + ".png", randomUUID() + ".png"],
  };
  const demo = (screenshot) => ({
    ...plan,
    scenes: [intro, { ...intro, intro: false, kind: "demo", screenshot }],
  });
  assert.equal(episodes(project, { parts: [demo(1), demo(2)] }).length, 2);
  assert.throws(
    () => episodes(project, { parts: [demo(2), demo(1)] }),
    /order/,
  );
  assert.throws(
    () => episodes(project, { parts: [demo(1), demo(1)] }),
    /Missing demo/,
  );
});
