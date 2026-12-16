import { chromium } from "playwright";
import sample from "../samples/Dialogue/project.json" with { type: "json" };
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
  await page.goto("http://127.0.0.1:" + (process.env.PORT || 3650));
  await page.locator(".market-sample").waitFor();
  await page.screenshot({ path: "/tmp/market-home.jpg" });
  await click("Preview outro");
  await sound("dialog video");
  assert(
    await page
      .locator("dialog video")
      .evaluate(
        (v, output) =>
          v.currentTime > output.outroStart && v.currentTime < output.logoStart,
        sample.output,
      ),
  );
  await click("Close sample");
  await page.waitForFunction(() => {
    const film = document.querySelector("dialog video");
    return !film.hasAttribute("src") && film.readyState === 0;
  });
  const summary = await page.evaluate(
    async () => (await (await fetch("/api/state?cards=1")).json()).projects,
  );
  assert(summary.every((p) => !("research" in p) && !p.plan.scenes));
  await page.reload();
  await click("Play with sound");
  await sound("dialog video");
  await click("Close sample");
  await click("Listen to narration");
  await sound(".market-sample audio");
  await click("Pause narration");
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
  await page.getByLabel("Market characters").selectOption("Off");
  await page.getByLabel("Story format").selectOption("Dialogue");
  assert.equal(await page.getByLabel("Market characters").inputValue(), "Off");
  console.log("Dashboard, WAV, Library, and independent controls passed");
} finally {
  await browser.close();
}
