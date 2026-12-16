import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1360, height: 1050 },
  });
  page.setDefaultTimeout(120000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("http://127.0.0.1:3650", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Library", exact: true }).click();
  await page.getByText("Stock split · inaya", { exact: true }).first().click();
  const preview = page.locator("audio");
  await page.getByText("Hear this line").click();
  await preview.waitFor();
  await preview.evaluate(async (a) => {
    a.muted = true;
    await a.play();
  });
  const first = await preview.getAttribute("src");
  await page.getByText("Another take", { exact: true }).click();
  await page.getByText(/Take 2\./).waitFor();
  assert.notEqual(first, await preview.getAttribute("src"));
  await page.screenshot({ path: "data/auditions/editor.jpg" });
  await page.getByLabel("Speaking pace").selectOption("Relaxed");
  await page.getByLabel("Narrator").selectOption("M4");
  await page.getByText("Hear this line").click();
  await preview.waitFor();
  assert.match(await preview.getAttribute("src"), /Relaxed/);
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  assert.equal(await page.getByLabel("Narrator").inputValue(), "inaya");
  await page.waitForFunction(
    () =>
      Array.from(document.querySelectorAll("audio")).length === 7 &&
      Array.from(document.querySelectorAll("audio")).every(
        (a) => a.duration > 1,
      ),
  );
  assert.deepEqual(errors, []);
  console.log(
    "Voice samples, line preview, alternative take, pace and profile changes passed.",
  );
} finally {
  await browser.close();
}
