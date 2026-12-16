import { chromium } from "playwright";
import assert from "node:assert/strict";
import { series } from "../series.mjs";
import { suggestedCast } from "../cast.mjs";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
  });
  page.setDefaultTimeout(4500);
  await page.goto("http://127.0.0.1:" + (process.env.PORT || 3650));
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  for (const width of [1440, 320]) {
    await page.setViewportSize({ width, height: 1000 });
    if (width === 320) await click("Switch studio theme");
    for (const [i, name] of series.entries()) {
      await click("Guide");
      await click(name);
      assert.deepEqual(
        await page.locator(".guide-pair b").allTextContents(),
        suggestedCast({ series: i }),
      );
      await page.locator(".guide-topics summary").click();
      assert.equal(await page.locator(".guide-topics b").count(), 5);
      const figure = page.locator(".guide figure");
      assert.match(await figure.innerText(), new RegExp(name, "i"));
      if (i === 0)
        await page.screenshot({
          path: "/tmp/guide" + width + ".png",
          fullPage: true,
        });
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        name + " overflow at " + width,
      );
      const values = await page.locator(".guide dd").allTextContents();
      assert.equal(values[2], "Auto");
      assert.equal(values[4], "On");
      await click("Use settings & instructions");
      assert.equal(
        await page.getByLabel("Content series").inputValue(),
        String(i),
      );
      for (const [j, label] of [
        "Visual style",
        "Story format",
        "Primary host",
        "Speaking pace",
      ].entries()) {
        assert.equal(await page.getByLabel(label).inputValue(), values[j]);
      }
      assert.ok(await page.getByLabel("Reel instructions").inputValue());
      if (values[2] !== "Off")
        assert.equal(
          await page.getByLabel("Use character voices").isChecked(),
          values[4] === "On",
        );
    }
  }
  console.log("All series guide presets passed");
} finally {
  await browser.close();
}
