import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { sharedLibrary } from "../shared.mjs";
test("Two installations share only selected MP4s and handle disconnection and outages", async (t) => {
  const base = fs.mkdtempSync(path.resolve("data", "shared-fixture-"));
  t.after(() => fs.rmSync(base, { recursive: true, force: true }));
  const dir = path.join(base, "Team reels");
  fs.mkdirSync(dir);
  const settings = path.join(base, "first.json");
  const a = sharedLibrary(settings),
    b = sharedLibrary(path.join(base, "second.json"));
  const item = {
    title: "Shared reel",
    key: "test",
    path: "samples/Cast/Meet-the-cast.mp4",
  };
  assert.throws(() => a.select("relative", true));
  a.select(dir, true);
  b.select(dir, false);
  assert.equal((await b.list()).videos.length, 0);
  assert.equal(b.capture(), null);
  assert.equal(sharedLibrary(settings).status().folder, dir);
  const target = a.capture();
  a.finished(target, item);
  a.copy(item);
  const videos = (await b.list()).videos;
  assert.equal(videos.length, 1);
  assert.equal(videos[0].status, "Shared");
  assert.deepEqual(
    fs.readFileSync(b.resolve(videos[0].id)),
    fs.readFileSync(item.path),
  );
  b.disconnect();
  assert(!b.resolve(videos[0].id));
  a.auto(false);
  a.finished(target, { ...item, key: "ignored" });
  assert.equal(fs.readdirSync(dir).length, 1);
  fs.renameSync(dir, path.join(base, "offline"));
  assert((await a.list()).offline);
  assert.throws(() => a.copy(item));
  assert(!fs.existsSync(dir));
  a.disconnect();
  assert.equal(sharedLibrary(settings).status().folder, "");
});
