import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const browser = await chromium.launch({ channel: "chrome" });
const notes = process.argv[2]
  ? fs.readFileSync(process.argv[2], "utf8")
  : "1998 BSE, 1999, 2001. " + "Example ".repeat(2200) + "Later decision.";
try {
  const page = await browser.newPage({
    viewport: { width: 1460, height: 1060 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(5500);
  const url = "http://127.0.0.1:" + (process.env.PORT || 3650);
  await page.goto(url);
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  await click("Create");
  await page.getByText("Automatic length").waitFor();
  await page.screenshot({ path: "/tmp/studio-create.jpg", fullPage: true });
  assert.equal(await page.getByText("Target duration").count(), 0);
  await page.getByLabel("Use character voices").check();
  const picker = page.locator(".cast-picker");
  await picker.locator("summary").click();
  assert.equal(await picker.locator("button").count(), 15);
  await picker.locator("video").evaluate(async (video) => {
    video.muted = true;
    await video.play();
    video.pause();
    if (video.duration < 15) throw Error("Missing cast demo");
  });
  await picker.getByRole("button", { name: "T365 Assistant" }).click();
  const characters = page.getByLabel("Market characters");
  assert.equal(await characters.inputValue(), "T365 Assistant");
  await characters.selectOption("Auto");
  await picker.locator("summary").click();
  await picker.locator("video").waitFor({ state: "detached" });
  await click("Research prompt");
  const preview = page.getByLabel("Research prompt preview");
  const series = page.getByLabel("Content series");
  const texts = new Set();
  for (let i = 0; i < 5; i++) {
    await series.selectOption(String(i));
    texts.add(await preview.inputValue());
  }
  assert.equal(texts.size, 5);
  await series.selectOption("0");
  await page.getByText("Try your own line").click();
  await page.getByText(/Voice · Market Reporter/).waitFor();
  await page.getByLabel("Test line").fill("NSE पर भाव ₹1,200 था।");
  await page.getByLabel("Line delivery").selectOption("Numbers");
  await click("Hear this line");
  await page
    .getByText("Spoken as · एन एस ई पर भाव एक हज़ार दो सौ रुपये था।")
    .waitFor({ timeout: 90000 });
  await page.waitForFunction(
    () => document.querySelector('audio[src^="/preview/"]')?.duration > 0,
  );
  await page.getByLabel("Line delivery").selectOption("Aside");
  assert.equal(await page.locator('audio[src^="/preview/"]').count(), 0);
  await page.getByText("Try your own line").click();
  const instructions = page.getByLabel("Reel instructions");
  await instructions.fill("Show Episode 1. Keep it minimal.");
  await page.getByLabel("Topic").fill("BSE settlement");
  assert((await preview.inputValue()).includes("BSE settlement"));
  await click("Research prompt");
  await page.getByLabel("Research notes").fill(notes);
  await click("Switch to The Hidden Story");
  assert.equal(await series.inputValue(), "1");
  assert.equal(
    await instructions.inputValue(),
    "Show Episode 1. Keep it minimal.",
  );
  assert.equal(
    await page.getByLabel("Research notes").inputValue(),
    notes.replaceAll("\r\n", "\n"),
  );
  await page.getByLabel("Creative workflow").selectOption("Manual");
  await page.getByLabel("Storyboard JSON").waitFor();
  await page.setViewportSize({ width: 390, height: 840 });
  await click("Research prompt");
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  assert.deepEqual(errors, []);
  console.log(
    "All series, live prompt, long notes, manual import and mobile layout passed",
  );
} finally {
  await browser.close();
}
