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
  const characters = page.getByLabel("Primary host");
  assert.equal(await characters.inputValue(), "T365 Assistant");
  await characters.selectOption("Market Reporter");
  const support = page.locator(".support-picker");
  await support.locator("summary").click();
  assert.equal(await support.getByLabel("Market Reporter").count(), 0);
  for (const name of ["Rupee Man", "The Analyst"])
    await support.getByLabel(name).check();
  assert.match(
    await support.locator("summary").innerText(),
    /Rupee Man, The Analyst/,
  );
  await page.screenshot({ path: "/tmp/roles.png", fullPage: true });
  await characters.selectOption("The Analyst");
  assert.equal(await support.locator("summary span").innerText(), "Rupee Man");
  await support.getByRole("button", { name: "Off" }).click();
  assert.equal(await support.locator("input:checked").count(), 0);
  await characters.selectOption("Off");
  assert.equal(await support.count(), 0);
  assert.equal(await page.getByLabel("Use character voices").count(), 0);
  await characters.selectOption("Auto");
  await support.locator("summary").click();
  await support.getByRole("button", { name: "Auto" }).click();
  await support.locator("summary").click();
  await picker.locator("summary").click();
  await picker.locator("video").waitFor({ state: "detached" });
  await click("Research prompt");
  const preview = page.getByLabel("Research prompt preview");
  const series = page.getByLabel("Content series");
  const texts = new Set();
  for (let i = 0; i < 5; i++) {
    await series.selectOption(String(i));
    assert.equal(await page.getByLabel("Source URLs").count(), 0);
    assert.doesNotMatch(
      await preview.inputValue(),
      /direct URL|publication date/i,
    );
    texts.add(await preview.inputValue());
    if (i === 1)
      assert.match(
        await preview.inputValue(),
        /The Real Story[\s\S]*continuity note/,
      );
  }
  assert.equal(texts.size, 5);
  await series.selectOption("0");
  for (const title of [
    "Try your own line",
    "Playback & voice options",
    "Pronunciation dictionary",
    "Import a storyboard",
  ]) {
    assert.equal(await page.getByText(title, { exact: true }).count(), 0);
  }
  const instructions = page.getByLabel("Reel instructions");
  await instructions.fill("Show Episode 1. Keep it minimal.");
  await page.getByLabel("Topic").fill("BSE settlement");
  assert((await preview.inputValue()).includes("BSE settlement"));
  await click("Research prompt");
  await page.getByLabel("Research notes").fill(notes);
  await click("Switch to The Real Story");
  assert.equal(await series.inputValue(), "1");
  assert.equal(
    await instructions.inputValue(),
    "Show Episode 1. Keep it minimal.",
  );
  assert.equal(
    await page.getByLabel("Research notes").inputValue(),
    notes.replaceAll("\r\n", "\n"),
  );
  assert.equal(await page.getByLabel("Creative workflow").count(), 0);
  await page.getByRole("button", { name: "Generate Reel" }).waitFor();
  assert.equal(await page.getByLabel("Storyboard JSON").count(), 0);
  await page.setViewportSize({ width: 390, height: 840 });
  await click("Research prompt");
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  assert.deepEqual(errors, []);
  console.log(
    "All series, live prompt, long notes, simplified production and mobile layout passed",
  );
} finally {
  await browser.close();
}
