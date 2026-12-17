import { chromium } from "playwright";
import assert from "node:assert/strict";
import { productionRun } from "../production.mjs";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 820 },
  });
  page.setDefaultTimeout(6500);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const run = productionRun("generate");
  const p = {
    id: "preview",
    label: "Market Wrap",
    topic: "Fuel prices and airlines",
    series: 0,
    status: "Running",
    updated: 1,
    characters: "Market Reporter",
    plan: {
      scenes: [
        {
          kind: "dial",
          title: "Fuel mehenga hua?",
          caption: "Airlines par kitna asar padega?",
          speech: "क्या?",
        },
      ],
    },
  };
  let stage = "Research, evidence, hooks and storyboard",
    stopped = false;
  run.update(p, stage);
  run.add("Codex", "Codex started working on the script");
  await page.route("**/api/state*", async (r) => {
    const state = await (await r.fetch()).json();
    await r.fulfill({
      json: { ...state, projects: [p], busy: stopped ? null : p.id },
    });
  });
  await page.route("**/api/progress", (r) =>
    r.fulfill({
      json: { id: p.id, stage, ...run.snapshot(), current: 300, total: 1000 },
    }),
  );
  await page.route("**/api/projects/preview", (r) => {
    if (r.request().method() === "POST") {
      assert.equal(r.request().postDataJSON().action, "cancel");
      stopped = true;
    }
    return r.fulfill({
      json: {
        ...p,
        status: "Paused",
        plan: null,
        error: "Stopped. Saved completed work.",
        productionLog: run.history(),
      },
    });
  });
  await page.goto("http://127.0.0.1:" + process.env.PORT);
  await page.getByText("In progress").click();
  await page
    .getByRole("log")
    .getByText(/started working/)
    .waitFor();
  run.update(p, "Validating storyboard");
  run.update(p, "Narration");
  stage = "Rendering shot 1";
  run.update(p, stage);
  await page.locator(".run-cast span span").waitFor();
  assert.equal(
    await page.getByRole("progressbar").getAttribute("aria-valuenow"),
    "30",
  );
  assert.ok(
    await page
      .locator(".production-live time")
      .evaluateAll(
        (times) =>
          times.length > 1 &&
          times.every((t) => getComputedStyle(t).position === "static"),
      ),
  );
  await page.waitForTimeout(550);
  await page.screenshot({ path: "/tmp/console.jpg" });
  await page.setViewportSize({ width: 390, height: 844 });
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.getByText("Stop and save").click();
  await page.getByText("Retry / resume").waitFor();
  assert.ok(stopped);
  assert.deepEqual(errors, []);
  console.log("Console UI passed");
} finally {
  await browser.close();
}
