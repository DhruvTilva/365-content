import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 840 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(8500);
  const base = "http://127.0.0.1:" + (process.env.PORT || 3650);
  await page.goto(base);
  await page.getByRole("button", { name: "Library", exact: true }).click();
  const search = page.getByPlaceholder("Search titles, series, captions");
  await search.fill("Meet all 15 characters");
  const cast = page
    .locator(".card")
    .filter({ hasText: "Meet all 15 characters" });
  await cast.waitFor();
  await cast.locator("img").evaluate((img) => img.decode());
  assert.equal(
    await page.locator(".card").filter({ hasText: "Untitled" }).count(),
    0,
  );
  await cast.click();
  await page.waitForFunction(
    () => document.querySelector("dialog video")?.currentTime > 0.1,
  );
  await page.getByRole("button", { name: "Close Reel" }).click();
  await page.getByRole("button", { name: "Refresh", exact: true }).click();
  await page.getByRole("button", { name: "Refresh", exact: true }).waitFor();
  await page.getByRole("button", { name: /Unfinished \(/ }).click();
  assert.equal(await page.locator(".poster").count(), 0);
  await page.setViewportSize({ width: 390, height: 840 });
  await page.getByRole("button", { name: /Reels \(/ }).click();
  await search.fill("Meet all 15 characters");
  await cast.waitFor();
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  assert.deepEqual(errors, []);
  console.log(
    "Library filters, MP4 poster, playback, refresh and mobile layout passed",
  );
} finally {
  await browser.close();
}
