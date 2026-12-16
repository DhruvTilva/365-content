import { storySeconds, StoryTooLong } from "./runtime.mjs";
import { seedDialogue } from "./tools/seed-dialogue.mjs";
import Fastify from "fastify";
import multipart from "@fastify/multipart";
import serve from "@fastify/static";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { randomUUID, createHash } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { z } from "zod";
import { account, generate, login, logout } from "./codex.mjs";
import {
  brief,
  settings,
  research,
  prompt,
  validate,
  blockers,
} from "./creative.mjs";
import { series, defaults, weights, genders } from "./series.mjs";
import { record, speakingRate } from "./voice.mjs";
import { render, ff, inspect } from "./render.mjs";
const app = Fastify({ bodyLimit: 512000 }),
  port = Number(process.env.PORT || 3650),
  host = "127.0.0.1";
const db = new DatabaseSync(
  process.env.NODE_ENV === "test" ? "data/test.db" : "data/studio.db",
);
db.exec(
  "PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS projects(id TEXT PRIMARY KEY, doc TEXT); CREATE TABLE IF NOT EXISTS history(id TEXT, at TEXT, doc TEXT); CREATE TABLE IF NOT EXISTS configs(id INTEGER PRIMARY KEY, doc TEXT); PRAGMA user_version=1",
);
const all = () =>
  db
    .prepare("SELECT doc FROM projects")
    .all()
    .map((r) => JSON.parse(r.doc))
    .sort((a, b) => b.updated.localeCompare(a.updated));
const read = (id) => {
  const r = db.prepare("SELECT doc FROM projects WHERE id=?").get(id);
  if (!r) throw Error("Missing project");
  return JSON.parse(r.doc);
};
const store = (p) => {
  p.updated = new Date().toISOString();
  db.prepare("INSERT OR REPLACE INTO projects VALUES(?,?)").run(
    p.id,
    JSON.stringify(p),
  );
  return p;
};
const archive = (p) =>
  db
    .prepare("INSERT INTO history VALUES(?,?,?)")
    .run(p.id, p.updated, JSON.stringify(p));
const present = (p) => ({ ...p, issues: blockers(p) });
const log = (p, event) =>
  fs.appendFileSync(
    "data/jobs.log",
    JSON.stringify({ time: new Date(), id: p.id, event }) + "\n",
  );
for (let p of all())
  if (["Queued", "Running"].includes(p.status))
    store({
      ...p,
      status: "Paused",
      error: "Interrupted. Resume from saved work.",
    });
seedDialogue(db);
for (let i of [0, 1, 3, 4]) {
  const file = "data/pilot" + i + ".json";
  if (fs.existsSync(file) && !all().some((p) => p.id === "pilot" + i))
    store({
      ...JSON.parse(fs.readFileSync(file)),
      status: "Review",
      pilot: true,
    });
}
for (const id of [
  "read-0",
  "read-1",
  "read-4",
  "narrator-F5",
  "narrator-M4",
  "narrator-inaya",
  "brand-4",
  "brand-1",
  "brand-0",
  "brand-2",
  "brand-3",
  "studio-4",
  "studio-1",
  "studio-0",
  "studio-2",
  "studio-3",
]) {
  const file = "data/" + id + ".json";
  if (fs.existsSync(file) && !all().some((p) => p.id === id)) {
    const sample = JSON.parse(fs.readFileSync(file));
    store({ ...sample, status: "Review", pilot: true });
  }
}
let busy = null,
  previewing = false;
function queue(p, action, index) {
  if (changingAccount || signIn?.pending)
    throw Error("Finish or cancel Codex sign-in first.");
  if (busy || previewing)
    throw Error("A render is running. Wait for it to finish or cancel.");
  if (p.series === 2 && (!p.image || !p.topic))
    throw Error("Provide feature name and authentic screenshot");
  if (
    [0, 4].includes(p.series) &&
    !p.research.trim() &&
    !p.sources.trim() &&
    !p.plan
  )
    throw Error("Paste research or a primary source first");
  if (action !== "render" && p.provider !== "Codex")
    throw Error("Use the creative handoff and import the revised JSON");
  if (action === "render" && !p.plan) throw Error("Import a storyboard first");
  const controller = new AbortController();
  busy = { id: p.id, controller };
  Object.assign(p, {
    status: "Queued",
    action,
    index,
    error: "",
    stage: "Queued",
    current: 0,
    total: 0,
    approved: false,
  });
  store(p);
  setImmediate(async () => {
    const progress = (stage, current = 0, total = 0) => {
      if (stage !== p.stage) log(p, stage);
      store(Object.assign(p, { status: "Running", stage, current, total }));
    };
    try {
      const signal = controller.signal;
      if (p.action !== "render") {
        progress("Research, evidence, hooks and storyboard");
        const result = await generate(
          prompt(p, memory(p), p.index),
          p.image,
          signal,
        );
        signal.throwIfAborted();
        progress("Validating storyboard");
        if (p.action === "scene") {
          const replacement = result.scenes?.[p.index];
          if (!replacement) throw Error("Requested scene missing");
          const next = structuredClone(p.plan);
          next.scenes[p.index] = replacement;
          p.plan = validate(p, next);
        } else p.plan = validate(p, result);
        p.action = "render";
        p.checked = [];
        p.output = null;
        p.review = null;
        store(p);
      }
      try {
        p.output = await render(p, progress, signal);
      } catch (e) {
        // Only shorten a fresh model draft. Never replace a user edit or a recording.
        if (!(e instanceof StoryTooLong) || p.audio || action !== "generate")
          throw e;
        progress("Shortening the script to fit the measured read");
        const shorter = await generate(
          prompt(p, memory(p), undefined, e.duration),
          p.image,
          signal,
        );
        signal.throwIfAborted();
        p.plan = validate(p, shorter);
        store(p);
        p.output = await render(p, progress, signal);
      }
      p.status = "Review";
      p.stage = "Completed";
      p.review = null;
    } catch (e) {
      p.status = controller.signal.aborted ? "Paused" : "Blocked";
      p.error = controller.signal.aborted
        ? "Stopped. Saved completed work."
        : message(e);
    } finally {
      busy = null;
      store(p);
      log(p, p.status);
    }
  });
  return present(p);
}
const memory = (p) =>
  all()
    .filter((q) => q.plan && q.id !== p.id)
    .slice(0, 12)
    .map((q) => ({
      topic: q.topic,
      hook: q.plan.scenes[0].caption,
      shots: q.plan.scenes.map((s) => s.kind),
      metrics: q.metrics,
      feedback: q.feedback,
    }));
const message = (e) =>
  e instanceof z.ZodError
    ? e.issues
        .slice(0, 4)
        .map((i) => i.path.join(".") + " " + i.message)
        .join(" • ")
    : String(e.message).slice(0, 650);
app.setErrorHandler((e, req, reply) =>
  reply.code(400).send({ error: message(e) }),
);
app.addHook("onRequest", async (req, res) => {
  const address = host + ":" + port;
  if (
    req.headers.host !== address ||
    (req.headers.origin && req.headers.origin !== "http://" + address) ||
    (req.method === "POST" && req.headers["x-studio"] !== "1")
  )
    return res.code(403).send({ error: "Use the local studio" });
  res
    .header("X-Content-Type-Options", "nosniff")
    .header(
      "Content-Security-Policy",
      "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; frame-ancestors 'none'; object-src 'none'; base-uri 'none'",
    );
});
await app.register(multipart, {
  limits: { fileSize: 100 * 1024 * 1024, files: 1 },
});
await app.register(serve, { root: path.resolve("dist") });
app.get("/api/state", async () => ({
  projects: all().map(present),
  settings:
    JSON.parse(
      db.prepare("SELECT doc FROM configs WHERE id=1").get()?.doc || "null",
    ) || defaults,
  busy: busy?.id,
}));
let changingAccount = false,
  signIn = null;
app.addHook("onSend", async (req, reply, payload) => {
  if (req.url.startsWith("/api/account"))
    reply.header("Cache-Control", "no-store");
  return payload;
});
app.get("/api/account", async () => {
  if (signIn?.pending) return { pending: true };
  return account();
});
app.post("/api/account/:action", async (req) => {
  const { action } = req.params;
  if (action === "cancel") {
    signIn?.cancel();
    signIn = null;
    return {};
  }
  if (busy || changingAccount || signIn?.pending)
    throw Error("Wait for the current task to finish.");
  changingAccount = true;
  try {
    if (action === "logout") {
      await logout();
      signIn = null;
      return {};
    }
    if (action !== "login") throw Error("Unknown account action");
    const { authUrl, done, cancel } = await login();
    const session = { pending: true, cancel };
    signIn = session;
    done.then((success) => {
      session.success = success;
      session.pending = false;
    });
    return { authUrl };
  } finally {
    changingAccount = false;
  }
});
app.get("/api/account/login", async () => ({
  pending: Boolean(signIn?.pending),
  success: signIn?.success,
}));

app.post("/api/settings", async (req) => {
  const cfg = settings.parse(req.body);
  db.prepare("INSERT OR REPLACE INTO configs VALUES(1,?)").run(
    JSON.stringify(cfg),
  );
  return cfg;
});
app.post("/api/research", async (req) => ({
  text: research(brief.parse(req.body)),
}));
app.post("/api/exchange", async (req) => {
  const p = brief.parse(req.body);
  return { text: prompt(p, memory(p)) };
});
app.post("/api/upload", async (req) => {
  const f = await req.file(),
    buffer = await f.toBuffer();
  const png = buffer.subarray(0, 8).toString("hex") === "89504e470d0a1a0a",
    jpg = buffer.subarray(0, 3).toString("hex") === "ffd8ff";
  const wav =
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WAVE";
  const mp3 =
    buffer.toString("ascii", 0, 3) === "ID3" ||
    (buffer[0] === 255 && (buffer[1] & 224) === 224);
  if (!png && !jpg && !wav && !mp3) throw Error("Use PNG, JPG, MP3 or WAV");
  const visual = png || jpg,
    id = randomUUID() + (visual ? ".png" : ".wav");
  const args = visual
    ? ["-frames:v", "1", "-update", "1"]
    : [
        "-vn",
        "-t",
        String(Math.ceil(storySeconds) + 1),
        "-ar",
        "48000",
        "-ac",
        "1",
      ];
  const child = promisify(execFile)(
    ff,
    [
      "-loglevel",
      "error",
      "-protocol_whitelist",
      "pipe",
      "-max_pixels",
      "22000000",
      "-f",
      png ? "png_pipe" : jpg ? "jpeg_pipe" : wav ? "wav" : "mp3",
      "-i",
      "pipe:0",
      ...args,
      "data/" + id,
    ],
    { windowsHide: true, timeout: 18000 },
  );
  child.child.stdin.on("error", () => {});
  child.child.stdin.end(buffer);
  try {
    await child;
    const { format, streams } = inspect("data/" + id);
    if (
      !streams.length ||
      (!visual && !Number.isFinite(Number(format.duration)))
    )
      throw Error();
    if (!visual && Number(format.duration) > storySeconds)
      throw new StoryTooLong(Number(format.duration));
  } catch (e) {
    fs.rmSync("data/" + id, { force: true });
    if (e instanceof StoryTooLong)
      throw Error(
        "Voiceover must fit within " +
          storySeconds +
          " seconds to leave room for the branded ending.",
      );
    throw Error("Invalid media or file too long");
  }
  return { id, visual };
});
app.post("/api/projects", async (req) => {
  const p = brief.parse(req.body);
  for (const [a, ext] of [
    [p.audio, ".wav"],
    [p.image, ".png"],
  ])
    if (a && (!a.endsWith(ext) || !fs.existsSync("data/" + a)))
      throw Error("Invalid upload");
  Object.assign(p, {
    id: randomUUID(),
    label: series[p.series],
    status: "Draft",
  });
  if (req.body.plan) p.plan = validate(p, req.body.plan);
  if (req.body.save) return present(store(p));
  return queue(p, p.plan ? "render" : "generate");
});
const review = z.object({
  scores: z.object(
    Object.fromEntries(
      Object.entries(weights).map(([k, v]) => [k, z.int().min(0).max(v)]),
    ),
  ),
  rights: z.boolean(),
  inspection: z.boolean(),
});
app.post("/api/projects/:id", async (req) => {
  const p = read(req.params.id),
    b = req.body;
  if (b.action === "cancel" && busy?.id === p.id) {
    busy.controller.abort();
    return present(p);
  }
  if (busy?.id === p.id) throw Error("Generation in progress");
  if (b.action === "metrics") {
    p.metrics = z
      .record(
        z.enum([
          "Views",
          "Reach",
          "Likes",
          "Saves",
          "Shares",
          "Comments",
          "Watch seconds",
          "Followers",
        ]),
        z.number().nonnegative(),
      )
      .parse(b.metrics);
    p.feedback = z.string().max(1000).parse(b.feedback);
    if (b.post && p.approved && !blockers(p).length) {
      p.post = z
        .url({ hostname: /^(www\.)?instagram\.com$/, protocol: /^https$/ })
        .parse(b.post);
      p.status = "Published";
    }
    return present(store(p));
  }
  if (p.post) throw Error("Duplicate a published project to revise it.");
  archive(p);
  if (b.action === "caption") {
    if (!p.plan) throw Error("No storyboard");
    p.plan = validate(p, { ...p.plan, caption: b.caption });
    p.review = null;
    p.checked = [];
    p.approved = false;
    p.status = p.output ? "Review" : "Draft";
    return present(store(p));
  }
  if (b.action === "review") {
    if (!p.plan || !p.output) throw Error("Render before reviewing");
    p.checked = z.array(z.int().nonnegative()).parse(b.checked);
    p.review = review.parse(b.review);
    p.approved = b.approve === true && !blockers(p).length;
    p.status = p.approved ? "Ready" : "Review";
    return present(store(p));
  }
  if (b.action === "resume") return queue(p, p.action || "generate", p.index);
  if (b.action === "scene") {
    const index = z
      .int()
      .min(0)
      .max(p.plan.scenes.length - 1)
      .parse(b.index);
    return queue(p, "scene", index);
  }
  if (b.action === "generate") return queue(p, "generate");
  if (b.action === "edit" || b.action === "render") {
    Object.assign(p, settings.parse(b));
    p.plan = validate(p, b.plan);
    Object.assign(p, {
      checked: [],
      review: null,
      approved: false,
      output: null,
      status: "Draft",
      action: "render",
    });
    if (b.action === "render") return queue(p, "render");
    return present(store(p));
  }
  throw Error("Unknown operation");
});
app.get("/media/:id/:file", async (req, res) => {
  const p = read(req.params.id),
    file = req.params.file;
  if (
    !p.output ||
    ![p.output.file, p.output.subs, p.output.cover].includes(file)
  )
    return res.code(404).send();
  if (req.query.download)
    res.header(
      "Content-Disposition",
      'attachment; filename="Terminal365-' +
        p.id.slice(0, 8) +
        path.extname(file) +
        '"',
    );
  return res.sendFile(file, path.resolve("data", p.id));
});
app.post("/api/voice-preview", async (req) => {
  if (busy || previewing)
    throw Error("Finish the current voice or video job first.");
  const p = settings
    .extend({
      series: z
        .int()
        .min(0)
        .max(series.length - 1),
    })
    .parse(req.body);
  const line = z
    .object({
      speaker: z.enum(["Auto", "Host", "Guest"]).optional(),
      speech: z.string().trim().min(1).max(220),
      take: z.int().min(0).max(999).default(0),
    })
    .parse(req.body);
  previewing = true;
  try {
    const [a] = await record(p, [line], AbortSignal.timeout(150000));
    const rate = speakingRate(p);
    const name =
      createHash("sha256")
        .update(a.file + ":" + rate)
        .digest("hex") +
      "-" +
      p.pace +
      ".wav";
    const dest = "data/voice-cache/" + name;
    if (!fs.existsSync(dest)) {
      await promisify(execFile)(
        ff,
        [
          "-y",
          "-loglevel",
          "error",
          "-i",
          a.file,
          "-af",
          "aresample=48000," +
            (rate === 1 ? "" : "apad=pad_dur=0.08,atempo=" + rate + ",") +
            "loudnorm=I=-16:TP=-2:LRA=9",
          "-ar",
          "24000",
          dest + ".tmp.wav",
        ],
        { windowsHide: true },
      );
      fs.renameSync(dest + ".tmp.wav", dest);
    }
    return { url: "/preview/" + name };
  } finally {
    previewing = false;
  }
});
app.get("/preview/:name", async (req, res) => {
  const name = req.params.name;
  if (!/^[0-9a-f]{64}-(Relaxed|Conversational|Brisk)\.wav$/.test(name))
    return res.code(404).send();
  return res.sendFile(name, path.resolve("data/voice-cache"));
});
app.get("/samples/dialogue.mp4", async (req, res) =>
  res.sendFile("Stock-split.mp4", path.resolve("samples/Dialogue")),
);
app.get("/voice/:name", async (req, res) => {
  if (
    !genders.some((g) => series.some((_, i) => req.params.name === g + "-" + i))
  )
    return res.code(404).send();
  return res.sendFile(req.params.name + ".wav", path.resolve("data"));
});
const address = await app.listen({ host, port });
console.log("Terminal365", address);
if (process.argv.includes("--open") && process.platform === "win32")
  execFile("rundll32.exe", ["url.dll,FileProtocolHandler", address], {
    windowsHide: true,
  });
