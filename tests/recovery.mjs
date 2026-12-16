import { signoffFrames } from "../runtime.mjs";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { setTimeout as sleep } from "node:timers/promises";
import assert from "node:assert/strict";
import fs from "node:fs";
import { pilots } from "../pilots.mjs";
import { defaults } from "../series.mjs";
let server;
async function start() {
  server = spawn(process.execPath, ["server.mjs"], {
    env: { ...process.env, NODE_ENV: "test", PORT: "3658" },
    windowsHide: true,
    stdio: ["ignore", "pipe", "inherit"],
  });
  await Promise.race([
    once(server.stdout, "data"),
    once(server, "exit").then(() => {
      throw Error("test server exited");
    }),
  ]);
}
async function call(path, body, expected = 200) {
  const r = await fetch(
    "http://127.0.0.1:3658/api/" + path,
    body
      ? {
          method: "POST",
          headers: { "content-type": "application/json", "x-studio": "1" },
          body: JSON.stringify(body),
        }
      : {},
  );
  const x = await r.json();
  assert.equal(r.status, expected, x.error);
  return x;
}
let id;
async function wait(status) {
  for (let i = 0; i < 240; i++) {
    const p = (await call("state")).projects.find((q) => q.id === id);
    if (p.status === "Blocked") throw Error(p.error);
    if (p.status === status) return p;
    await sleep(500);
  }
  throw Error("Timeout " + status);
}
try {
  await start();
  const brief = {
    ...defaults,
    ...pilots[0],
    provider: "Claude Pro",
    duration: 30,
    draft: true,
  };
  await call(
    "projects",
    { ...brief, sources: "", research: "", plan: undefined },
    400,
  );
  await call("projects", { ...brief, series: 2 }, 400);
  await call("projects", { ...brief, image: "../secret.png" }, 400);
  id = (await call("projects", brief)).id;
  const path = "projects/" + id;
  await wait("Running");
  await call(path, { action: "cancel" });
  await wait("Paused");
  console.log("Invalid inputs and safe cancellation passed");
  await call(path, { action: "resume" });
  await wait("Running");
  const exit = once(server, "exit");
  server.kill();
  await exit;
  await start();
  await wait("Paused");
  console.log("Interrupted task recovered");
  await call(path, { action: "resume" });
  let p = await wait("Review");
  assert.equal(p.output.width, 540);
  const clips = (output) =>
    fs
      .readFileSync(
        "data/" + id + "/" + output.file.replace(/\.mp4$/, ".txt"),
        "utf8",
      )
      .trim()
      .split(/\r?\n/);
  const before = clips(p.output);
  const total = p.plan.scenes.length;
  assert.equal(before.length, total + 2);
  const oldMovie = p.output.file;
  p.plan.scenes[2].title = "A changed shot";
  await call(path, { ...p, action: "render" });
  p = await wait("Review");
  const after = clips(p.output);
  assert.equal(after.length, before.length);
  assert.notEqual(p.output.file, oldMovie);
  assert(Math.abs(p.output.duration - p.output.logoStart - 2.7) < 0.001);
  assert(
    Math.abs(p.output.logoStart - p.output.outroStart - signoffFrames / 30) <
      0.001,
  );
  assert.deepEqual(
    after.flatMap((name, i) => (name === before[i] ? [] : [i])),
    [2, total + 1],
  );
  console.log("Manual JSON, resume, scene reuse and refreshed outro passed");
} finally {
  server?.kill();
}
