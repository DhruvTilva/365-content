import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { once } from "node:events";
const folder = fs.mkdtempSync(path.resolve("data", "test-team-"));
const server = spawn(process.execPath, ["server.mjs"], {
  env: { ...process.env, NODE_ENV: "test", PORT: "3664" },
  windowsHide: true,
  stdio: ["ignore", "pipe", "inherit"],
});
await Promise.race([
  once(server.stdout, "data"),
  once(server, "exit").then(() => {
    throw Error("Server stopped");
  }),
]);
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 920 },
  });
  page.setDefaultTimeout(10000);
  const base = "http://127.0.0.1:3664";
  await page.goto(base, { waitUntil: "networkidle" });
  const button = (name) => page.getByRole("button", { name, exact: true });
  await button("Library").click();
  await button("Select Shared Folder").click();
  await page.screenshot({ path: "data/shared-dialog.png" });
  await page.getByLabel("Folder path").fill(folder);
  await button("Use folder").click();
  await page.getByText("Share existing reel").click();
  await page.getByLabel("Choose a local reel").selectOption({ index: 1 });
  await button("Copy to shared folder").click();
  await page.locator(".card").first().waitFor();
  assert.equal(fs.readdirSync(folder).length, 1);
  await page.locator(".card").first().click();
  await page.waitForFunction(
    () => document.querySelector("dialog video")?.currentTime > 0,
  );
  await button("Close Reel").click();
  await page.setViewportSize({ width: 390, height: 870 });
  await page.screenshot({ path: "data/shared-library.png", fullPage: true });
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await button("Disconnect").click();
  await button("Select Shared Folder").waitFor();
  assert.equal(fs.readdirSync(folder).length, 1);
  console.log("Selection, share, playback, mobile and disconnect passed");
} finally {
  await browser.close();
  server.kill();
  fs.rmSync(folder, { recursive: true, force: true });
}
