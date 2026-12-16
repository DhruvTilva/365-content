import { chromium } from "playwright";
import assert from "node:assert/strict";
import { pilots } from "../pilots.mjs";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const url = "http://127.0.0.1:" + process.env.PORT;
  await page.goto(url);
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  await click("Create");
  await page.getByLabel("Content series").selectOption("2");
  await page.getByLabel("Feature name").fill("Screenshot test");
  const files = page.getByLabel("Screenshots · PNG or JPG");
  await files.setInputFiles([
    "samples/Dialogue/Stock-split.png",
    "samples/Cast/All-15.jpg",
  ]);
  const pics = page.locator(".demo-steps img");
  await pics.nth(1).waitFor();
  await pics.evaluateAll((imgs) => Promise.all(imgs.map((i) => i.decode())));
  const first = await pics.first().getAttribute("src");
  await click("Move screenshot 2 earlier");
  assert.equal(await pics.nth(1).getAttribute("src"), first);
  await click("Remove screenshot 2");
  await files.setInputFiles("samples/Dialogue/Stock-split.png");
  await pics.nth(1).waitFor();
  const images = await pics.evaluateAll((imgs) =>
    imgs.map((i) => i.src.split("/").at(-1)),
  );
  assert(await page.getByRole("button", { name: "Generate Reel" }).isEnabled());
  const response = page.waitForResponse(
    (r) => r.url() === url + "/api/projects" && r.request().method() === "POST",
  );
  await click("Save draft");
  const draft = await (await response).json();
  assert.deepEqual(draft.images, images);
  await click("Edit brief");
  await pics.nth(1).waitFor();
  assert.deepEqual(
    await pics.evaluateAll((imgs) => imgs.map((i) => i.src.split("/").at(-1))),
    images,
  );
  const plan = {
    ...pilots[0].plan,
    scenes: pilots[0].plan.scenes
      .slice(0, 2)
      .map((s, i) => ({
        ...s,
        kind: "demo",
        points: [],
        screenshot: i + 1,
        hero: "Step " + (i + 1),
        speech: i ? "अब दूसरी तस्वीर देखिए।" : "पहले ये तस्वीर देखिए।",
        caption: i ? "Doosri tasveer" : "Pehli tasveer",
      })),
  };
  const req = await page.request.post(url + "/api/projects", {
    headers: { "x-studio": "1" },
    data: { ...draft, plan, draft: true, topic: "Two demo shots" },
  });
  const job = await req.json();
  assert(req.ok(), JSON.stringify(job).slice(0, 200));
  for (let n = 0; n < 100; n++) {
    const p = await (
      await page.request.get(url + "/api/projects/" + job.id)
    ).json();
    if (p.status === "Blocked") throw Error(p.error);
    if (p.status === "Review") {
      console.log("Rendered", p.id, p.output.file, p.output.times);
      break;
    }
    assert(n < 99);
    await page.waitForTimeout(600);
  }
  await page.reload();
  await page.getByText("Two demo shots", { exact: true }).first().click();
  const pick = page.getByLabel("Screenshot for this scene");
  await pick.selectOption("2");
  assert.equal(
    await page.getByAltText("Selected screenshot").getAttribute("src"),
    "/api/screenshots/" + images[1],
  );
  assert.deepEqual(errors, []);
  console.log(
    "Upload, reorder, remove, append, reuse, render and remap passed",
  );
} finally {
  await browser.close();
}
