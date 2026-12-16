import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { checkNarration, ff } from "../render.mjs";
import { localLibrary } from "../library.mjs";
test("A silent scene on the voice bus fails even if other scenes are loud", () => {
  const pcm = Buffer.alloc(32000);
  const intervals = [
    { start: 0, end: 1 },
    { start: 1, end: 2 },
  ];
  pcm.fill(10, 0, 16000);
  assert.throws(() => checkNarration(pcm, intervals), /scene 2/);
  pcm.fill(10);
  checkNarration(pcm, intervals);
});
test("Reels follows deletions across restarts and flags absent or silent audio", async (t) => {
  const folder = fs.mkdtempSync(path.resolve("data", "test-audio-"));
  t.after(() => fs.rmSync(folder, { recursive: true, force: true }));
  const scan = () => localLibrary(folder, null, null, { ff });
  for (const silent of [true, false]) {
    execFileSync(ff, [
      "-loglevel",
      "error",
      "-f",
      "lavfi",
      "-i",
      "color=size=160x90:duration=1",
      ...(silent ? ["-f", "lavfi", "-i", "anullsrc=d=1", "-c:a", "aac"] : []),
      "-c:v",
      "libx264",
      path.join(folder, silent ? "silent.mp4" : "absent.mp4"),
    ]);
  }
  const library = scan();
  const { videos } = await library.list();
  assert.deepEqual(videos.map((v) => v.audioIssue).sort(), [
    "Missing audio",
    "Silent or quiet audio",
  ]);
  for (const v of videos) {
    assert(!library.playable(v.id));
    fs.unlinkSync(library.resolve(v.id));
  }
  assert.equal((await library.list()).videos.length, 0);
  assert.equal((await scan().list()).videos.length, 0);
});
