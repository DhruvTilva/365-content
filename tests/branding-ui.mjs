import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 1360, height: 960 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("http://127.0.0.1:3650", { waitUntil: "networkidle" });
  const button = page.getByRole("button", { name: "Switch studio theme" });
  await button.click();
  await page.reload({ waitUntil: "networkidle" });
  assert.equal(await page.locator("body").getAttribute("data-theme"), "light");
  await page.screenshot({ path: "data/light-studio.jpg" });
  await page.locator(".card").first().click();
  await page.locator("video").evaluate((v) => (v.muted = true));
  await page.getByRole("button", { name: "Preview Terminal365 outro" }).click();
  await page.waitForFunction(() => {
    const v = document.querySelector("video");
    return v.currentTime > v.duration - 2.8;
  });
  await page.waitForTimeout(1300);
  await page.screenshot({ path: "data/light-preview.jpg" });
  await button.click();
  await page.getByRole("button", { name: "Create", exact: true }).click();
  await page.screenshot({ path: "data/dark-create.jpg" });
  assert.deepEqual(errors, []);
  console.log("Theme toggle, persistence and outro seeking passed");
} finally {
  await browser.close();
}
