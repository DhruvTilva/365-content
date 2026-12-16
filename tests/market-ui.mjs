import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 860 },
  });
  page.setDefaultTimeout(7000);
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const sound = async (selector) => {
    const element = page.locator(selector);
    await page.waitForFunction((s) => {
      const v = document.querySelector(s);
      return v?.currentTime > 0.1 && !v.muted && v.volume > 0;
    }, selector);
    const peak = await element.evaluate(async (el) => {
      const ctx = new AudioContext();
      const analyser = ctx.createAnalyser();
      ctx
        .createMediaElementSource(el)
        .connect(analyser)
        .connect(ctx.destination);
      await ctx.resume();
      let peak = 0;
      const samples = new Float32Array(analyser.fftSize);
      for (let i = 0; i < 20; i++) {
        await new Promise((r) => setTimeout(r, 50));
        analyser.getFloatTimeDomainData(samples);
        for (const s of samples) peak = Math.max(peak, Math.abs(s));
      }
      await ctx.close();
      return peak;
    });
    console.log(selector, peak);
    assert(peak > 0.03);
  };
  await page.route("**/api/state*", async (route) => {
    const response = await route.fetch();
    const json = await response.json();
    Object.assign(json.settings, {
      style: "Paper",
      characters: "Market Reporter",
      supporting: ["Big Whale"],
      format: "Dialogue",
      castVoices: false,
      pace: "Brisk",
      music: true,
      draft: true,
      color: "#124567",
      dictionary: { NSE: "एन एस ई" },
    });
    await route.fulfill({ response, json });
  });
  await page.goto("http://127.0.0.1:" + (process.env.PORT || 3650));
  await click("Settings");
  await page.getByRole("heading", { name: "Production defaults" }).waitFor();
  for (const text of [
    "Visual style",
    "Story format",
    "Primary host",
    "Supporting characters",
    "Speaking pace",
    "Use character voices",
    "Character pool",
    "Every Reel ends",
    "Auto uses dialogue",
    "Sign in with Codex to generate Reels",
    "Series previews",
    "Bull & Bear explain a stock split",
  ]) {
    assert.equal(await page.getByText(text, { exact: false }).count(), 0, text);
  }
  assert.equal(await page.locator("audio,video").count(), 0);
  for (const label of [
    "Original background audio",
    "Fast preview at 540p",
    "Brand accent",
  ]) {
    assert.equal(await page.getByLabel(label).count(), 1, label);
  }
  await page.getByText("Pronunciation dictionary").click();
  await page.getByRole("heading", { name: "AI connection" }).waitFor();
  const summary = await page.evaluate(
    async () => (await (await fetch("/api/state?cards=1")).json()).projects,
  );
  assert(summary.every((p) => !("research" in p) && !p.plan.scenes));
  await page.setViewportSize({ width: 390, height: 840 });
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await click("Library");
  await page
    .locator(".card img")
    .first()
    .evaluate(async (img) => {
      await img.decode();
      if (img.naturalWidth > 360) throw Error("Library loaded full-size cover");
    });
  await page
    .getByText("Bull & Bear · Stock split", { exact: true })
    .first()
    .click();
  await click("Play with sound");
  await sound(".screen video");
  await page.getByLabel("Acting direction").selectOption("Relaxed");
  assert.equal(
    await page.getByLabel("Acting direction").inputValue(),
    "Relaxed",
  );
  await page.getByLabel("Character in this scene").selectOption("Hide");
  await click("Create");
  for (const label of ["Visual style", "Story format", "Primary host"])
    assert.equal(await page.getByLabel(label).inputValue(), "Auto");
  assert.equal(
    await page.locator(".support-picker summary span").innerText(),
    "Auto",
  );
  assert.ok(await page.getByLabel("Use character voices").isChecked());
  assert.equal(
    await page.getByLabel("Speaking pace").inputValue(),
    "Conversational",
  );
  // Inspect the new brief without saving a project to the local library.
  await page.route("**/api/projects", (route) => route.fulfill({ json: {} }));
  const brief = page.waitForRequest("**/api/projects");
  await click("Save draft");
  const data = (await brief).postDataJSON();
  assert.equal(data.music, true);
  assert.equal(data.draft, true);
  assert.equal(data.color, "#124567");
  assert.deepEqual(data.dictionary, { NSE: "एन एस ई" });
  await page.getByLabel("Primary host").selectOption("Off");
  await page.getByLabel("Story format").selectOption("Dialogue");
  assert.equal(await page.getByLabel("Primary host").inputValue(), "Off");
  console.log("Settings cleanup, Library playback and Create controls passed");
} finally {
  await browser.close();
}
