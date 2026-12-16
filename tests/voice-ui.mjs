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
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (text) => {
          window.lastCopy = text;
        },
      },
    }),
  );
  await page.goto("http://127.0.0.1:3650", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Library", exact: true }).click();
  await page.getByText("Stock split · Male", { exact: true }).first().click();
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
  assert.equal(await page.getByLabel("Speaking pace").count(), 0);
  const narrator = page.getByRole("combobox", { name: "Narrator" });
  assert.deepEqual(await narrator.locator("option").allTextContents(), [
    "Female",
    "Male",
  ]);
  await narrator.selectOption("Female");
  await page.getByText("Hear this line").click();
  await preview.waitFor();
  assert.notEqual(await preview.getAttribute("src"), first);
  await page.getByRole("button", { name: "Create", exact: true }).click();
  await page.getByLabel("Use character voices").uncheck();
  await narrator.selectOption("Male");
  await page.getByLabel("Content series").selectOption({ index: 2 });
  assert.equal(await preview.getAttribute("src"), "/voice/Male-2");
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByLabel("Use character voices").uncheck();
  for (const gender of ["Male", "Female"]) {
    await narrator.selectOption(gender);
    const players = page.locator(".audition audio");
    assert.equal(await players.count(), 5);
    await players.evaluateAll((els) =>
      Promise.all(
        els.map(
          (a) =>
            new Promise((resolve, reject) => {
              a.onloadedmetadata = () => resolve(a.duration);
              a.onerror = reject;
              a.load();
            }),
        ),
      ),
    );
    for (let j = 0; j < 5; j++)
      assert.equal(
        await players.nth(j).getAttribute("src"),
        "/voice/" + gender + "-" + j,
      );
  }
  await page.getByRole("button", { name: "Library", exact: true }).click();
  await page.getByText("Stock split · inaya", { exact: true }).first().click();
  assert.equal(await narrator.inputValue(), "Female");
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await page.getByRole("button", { name: "Copy caption", exact: true }).click();
  assert.match(
    await page.evaluate(() => window.lastCopy),
    /Narration is AI-generated/,
  );
  assert.deepEqual(errors, []);
  console.log(
    "Voice samples, line preview, alternative take, and series-based casting passed.",
  );
} finally {
  await browser.close();
}
