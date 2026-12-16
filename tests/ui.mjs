import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1380, height: 960 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push([r.status(), r.url()]);
  });
  await page.goto("http://127.0.0.1:3650", { waitUntil: "networkidle" });
  await page.screenshot({ path: "data/ui.jpg" });
  const count = await page.locator(".card").count();
  assert(count >= 4);
  await page.locator(".card").first().click();
  await page.locator("video").waitFor({ timeout: 5000 });
  await page.locator("video").evaluate(async (v) => {
    v.muted = true;
    await v.play();
  });
  await page.waitForFunction(
    () => document.querySelector("video")?.currentTime > 0.15,
    null,
    { timeout: 15000 },
  );
  assert(await page.locator("video").evaluate((v) => v.currentTime > 0));
  const d = page.waitForEvent("download", { timeout: 5000 });
  await page.getByText("MP4", { exact: true }).click();
  assert(!(await (await d).failure()));
  for (const s of ["Evidence", "Review", "Publish", "Scenes"])
    await page.getByRole("button", { name: s, exact: true }).click();
  await page.setViewportSize({ width: 390, height: 860 });
  await page.getByRole("button", { name: "Create", exact: true }).click();
  await page.getByText("Research prompt", { exact: true }).click();
  await page.locator("textarea[readonly]").waitFor({ timeout: 5000 });
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.screenshot({ path: "data/mobile.jpg" });
  assert.deepEqual(errors, []);
  console.log("Studio, playback, download, tabs and mobile prompt passed");
} finally {
  await browser.close();
}
