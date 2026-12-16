import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 1366, height: 900 },
  });
  page.setDefaultTimeout(6000);
  const origin = "http://127.0.0.1:" + (process.env.PORT || 3650);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const profile = process.argv[2]
    ? JSON.parse(fs.readFileSync(process.argv[2], "utf8"))
    : {
        name: "Instagram",
        followers: 50,
        posts: 7,
        updated: new Date().toISOString(),
        videos: [{ code: "example", caption: "Example", views: 55 }],
      };
  let saved = { username: "" },
    requests = 0;
  await page.route("**/api/dashboard", async (route) => {
    const body = route.request().postDataJSON();
    if (body?.action === "save") saved = { username: "instagram" };
    if (body?.action === "refresh") {
      if (++requests > 1)
        return route.fulfill({ status: 400, json: { error: "Unavailable" } });
      saved.profile = profile;
    }
    if (body?.action === "clear") saved = { username: "" };
    await route.fulfill({ json: saved });
  });
  await page.goto(origin);
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const input = page.getByLabel("Instagram username");
  await input.fill("@instagram");
  await page.screenshot({ path: "/tmp/dashboard-empty.jpg" });
  await click("Save username");
  await page.getByText(/Username saved/).waitFor();
  assert.equal(requests, 0);
  assert.equal(await page.locator("video,.market-sample,.card").count(), 0);
  await click("Refresh");
  await page.locator(".ig-card").first().waitFor();
  await page.screenshot({ path: "/tmp/dashboard-full.jpg" });
  await page.reload();
  await page.locator(".ig-card").first().waitFor();
  assert.equal(requests, 1);
  await click("Refresh");
  await page.getByText(/Showing the last saved/).waitFor();
  assert.equal(await page.locator(".ig-card").count(), profile.videos.length);
  await page.setViewportSize({ width: 390, height: 844 });
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await click("Change account");
  await click("Remove account");
  await input.waitFor();
  assert.equal(requests, 2);
  await click("New Reel");
  await page.getByText("Create Reel", { exact: true }).waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "Dashboard save, refresh, cache, error, mobile, clear and navigation passed",
  );
} finally {
  await browser.close();
}
