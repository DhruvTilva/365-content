import { storyVoices } from "./story.mjs";
import { productionRun } from "./production.mjs";
import { episodes, checkOpening, generateDraft } from "./episodes.mjs";
import { publicProfile, username } from "./dashboard.mjs";
import { sharedLibrary } from "./shared.mjs";
import { screenshots } from "./screenshots.mjs";
import { localLibrary, localVideo, reelExports } from "./library.mjs";
import { thumbnail, videoThumbnail } from "./thumbnails.mjs";
import { sceneCasts } from "./cast.mjs";
import { budgetFor, StoryTooLong } from "./runtime.mjs";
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
import { series, defaults, weights, genders, readings } from "./series.mjs";
import { record, lineRate } from "./voice.mjs";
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
const exists = db.prepare("SELECT 1 FROM projects WHERE id=?");
for (const { id } of db
  .prepare(
    "SELECT id FROM projects WHERE json_extract(doc,'$.status') IN ('Queued','Running')",
  )
  .all())
  store({
    ...read(id),
    status: "Paused",
    error: "Interrupted. Resume from saved work.",
  });
seedDialogue(db);
for (let i of [0, 1, 3, 4]) {
  const file = "data/pilot" + i + ".json";
  if (fs.existsSync(file) && !exists.get("pilot" + i))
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
  if (fs.existsSync(file) && !exists.get(id)) {
    const sample = JSON.parse(fs.readFileSync(file));
    store({ ...sample, status: "Review", pilot: true });
  }
}
// Keep saved projects and seeded pilots on the current series name.
db.prepare(
  "UPDATE projects SET doc=json_set(doc,'$.label',?) WHERE json_extract(doc,'$.series')=1 AND json_extract(doc,'$.label') IS NOT ?",
).run(series[1], series[1]);
let busy = null,
  previewing = false;
function queue(p, action, index, imported) {
  if (changingAccount || signIn?.pending)
    throw Error("Finish or cancel Codex sign-in first.");
  if (busy || previewing)
    throw Error("A render is running. Wait for it to finish or cancel.");
  if (p.series === 2 && (!screenshots(p).length || !p.topic))
    throw Error("Provide feature name and authentic screenshot");
  if ([0, 4].includes(p.series) && !p.research.trim() && !p.plan)
    throw Error("Paste research notes first");
  if (action !== "render" && p.provider !== "Codex")
    throw Error("Use the creative handoff and import the revised JSON");
  if (action === "render" && !p.plan) throw Error("Import a storyboard first");
  const controller = new AbortController();
  const shareTarget = p.draft ? null : shared.capture();
  const run = productionRun(action);
  busy = { id: p.id, controller, run };
  delete p.productionLog;
  Object.assign(p, {
    status: "Queued",
    action,
    index,
    error: "",
    batchWarning: "",
    stage: "Queued",
    current: 0,
    total: 0,
    approved: false,
  });
  store(p);
  setImmediate(async () => {
    let remaining = [];
    const install = (result, split = false) => {
      const [first, ...rest] = episodes(p, result, split);
      Object.assign(p, first);
      if (rest.length) {
        remaining = rest;
        busy.children = new Set(rest.map((job) => job.id));
        for (const job of rest) store(job);
      }
    };
    const finish = (job) => {
      exportReel(job);
      if (shareTarget) shared.finished(shareTarget, sharedProject(job));
      run.add("Export", "Video saved for review");
      job.status = "Review";
      job.stage = "Completed";
      job.review = null;
    };
    const progress = (stage, current = 0, total = 0) => {
      run.update(p, stage);
      busy.progress = { id: p.id, stage, current, total };
      if (stage !== p.stage) log(p, stage);
      else if (Date.now() - busy.lastSave < 1000) return;
      busy.lastSave = Date.now();
      store(Object.assign(p, { status: "Running", stage, current, total }));
    };
    try {
      const signal = controller.signal;
      const write = (text) =>
        generate(text, screenshots(p), signal, (text) =>
          run.add("Codex", text),
        );
      if (imported) {
        remaining = imported;
        busy.children = new Set(remaining.map((job) => job.id));
        for (const job of remaining) store(job);
      }
      if (p.action !== "render") {
        progress("Research, evidence, hooks and storyboard");
        const request = prompt(p, memory(p), p.index);
        const result =
          p.action === "scene"
            ? await write(request)
            : await generateDraft(request, write, signal, progress, p);
        signal.throwIfAborted();
        if (p.action === "scene") {
          progress("Validating storyboard");
          const replacement = result.scenes?.[p.index];
          if (!replacement) throw Error("Requested scene missing");
          const next = structuredClone(p.plan);
          if (p.series === 1) {
            replacement.lessonStart = next.scenes[p.index].lessonStart;
            replacement.lessonStep = next.scenes[p.index].lessonStep;
          }
          if (p.series === 0)
            replacement.storyStart =
              next.scenes[p.index].storyStart ?? p.index === 0;
          if (p.index === 0 && !p.audio && ![0, 1].includes(p.series))
            checkOpening(replacement, 0, p.series);
          next.scenes[p.index] = replacement;
          p.plan = validate(p, next);
        } else install(result);
        p.action = "render";
        p.checked = [];
        p.output = null;
        p.review = null;
        store(p);
      }
      try {
        p.output = await render(p, progress, signal);
      } catch (e) {
        // Replan only a fresh draft. Preserve recordings, imports and edits.
        if (!(e instanceof StoryTooLong) || p.audio || action !== "generate")
          throw e;
        const split = ![0, 1].includes(p.series) && !p.batchId;
        p.action = "generate";
        progress(
          split
            ? "Writing separate videos for the measured narration"
            : "Shortening the script to fit the measured read",
        );
        const revised = await generateDraft(
          prompt(p, memory(p), undefined, e.duration),
          write,
          signal,
          progress,
        );
        signal.throwIfAborted();
        install(revised, split);
        p.action = "render";
        store(p);
        p.output = await render(p, progress, signal);
      }
      finish(p);
      store(p);
      while (remaining.length) {
        const job = remaining[0];
        signal.throwIfAborted();
        job.status = "Running";
        store(job);
        job.output = await render(
          job,
          (stage, current, total) => {
            run.update(job, stage);
            busy.progress = {
              id: p.id,
              stage: job.topic + " · " + stage,
              current,
              total,
            };
          },
          signal,
        );
        finish(job);
        store(job);
        remaining.shift();
      }
    } catch (e) {
      run.add(
        "Studio",
        controller.signal.aborted
          ? "Stopped and saved"
          : "Production interrupted",
      );
      const failed = p.stage === "Completed" ? remaining[0] : p;
      for (const job of remaining) {
        job.status = "Paused";
        job.error =
          "Series interrupted. Resume this part from its saved script.";
        store(job);
      }
      if (failed) {
        failed.status = controller.signal.aborted ? "Paused" : "Blocked";
        failed.error = controller.signal.aborted
          ? "Stopped. Saved completed work."
          : message(e);
        store(failed);
        if (failed !== p)
          p.batchWarning =
            "A later video is unfinished. Open " + failed.topic + " to resume.";
      }
    } finally {
      p.productionLog = run.history();
      busy = null;
      store(p);
      log(p, p.status);
    }
  });
  return present(p);
}
const memory = (p) =>
  db
    .prepare(
      "SELECT doc FROM projects WHERE id<>? AND json_extract(doc,'$.plan') IS NOT NULL ORDER BY json_extract(doc,'$.updated') DESC LIMIT 12",
    )
    .all(p.id ?? "")
    .map((row) => JSON.parse(row.doc))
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
// Return only searchable card fields to Studio. Keep /state for existing clients.
const cards = db.prepare(`SELECT id, json_extract(doc,'$.topic') topic,
 json_extract(doc,'$.label') label, json_extract(doc,'$.status') status,
 json_extract(doc,'$.date') date, json_extract(doc,'$.pilot') pilot,
 json_extract(doc,'$.updated') updated, json_extract(doc,'$.metrics.Views') views,
 json_extract(doc,'$.post') post, json_extract(doc,'$.plan.angle') angle,
 json_extract(doc,'$.plan.caption') caption, json_extract(doc,'$.output.cover') cover,
 json_extract(doc,'$.output.file') file, json_extract(doc,'$.output.bytes') bytes,
 json_extract(doc,'$.output.duration') duration FROM projects ORDER BY updated DESC`);
const copies = process.env.NODE_ENV === "test" ? null : reelExports();
function exportReel(p) {
  if (!copies || p.draft || !p.output?.file) return;
  const source = path.join("data", p.id, p.output.file);
  try {
    copies.save(
      source,
      [p.label, p.topic || p.plan?.scenes?.[0]?.title]
        .filter(Boolean)
        .join(" - "),
      source,
      p.output.bytes,
    );
  } catch (error) {
    console.warn("Could not copy reel", source, error.message);
  }
}
// Only explicit new renders export to disk. Deleting an MP4 must survive a restart.
const local = localLibrary("reels", null, null, { ff });
function sharedProject(p) {
  if (!p.output?.file || !available(p.id, p.output.file, p.output.bytes))
    return null;
  return {
    path: path.join("data", p.id, p.output.file),
    title:
      [p.label, p.topic || p.plan?.scenes?.[0]?.title]
        .filter(Boolean)
        .join(" - ") || "Terminal365",
    key: p.id + "/" + p.output.file,
    bytes: p.output.bytes,
  };
}
const shared = sharedLibrary(
  process.env.NODE_ENV === "test" ? "data/test-shared-folder.json" : undefined,
  ff,
);
app.get("/api/shared", async () => shared.status());
app.get("/api/shared/videos", async () => shared.list());
app.post("/api/shared/pick", async () => shared.pick());
app.post("/api/shared/select", async (req) =>
  shared.select(req.body.folder, req.body.auto),
);
app.post("/api/shared/auto", async (req) => shared.auto(req.body.auto));
app.post("/api/shared/disconnect", async () => shared.disconnect());
app.post("/api/shared/copy", async (req) => {
  const id = z.string().min(1).max(128).parse(req.body.id);
  if (req.body.local === true) {
    const file = local.resolve(id);
    if (!file) throw Error("Local file unavailable. Refresh the Library.");
    if (!local.playable(id))
      throw Error("Check the reel audio before sharing.");
    return shared.copy({ path: file, title: path.parse(file).name, key: id });
  }
  return shared.copy(sharedProject(read(id)));
});
app.get("/api/library", async () => local.list());
app.get("/local-video/:id", async (req, res) => {
  const source = local.resolve(req.params.id) || shared.resolve(req.params.id);
  if (!source) return res.code(404).send();
  if (req.query.thumb)
    return res.type("image/jpeg").send(await videoThumbnail(source, ff));
  return res.sendFile(path.basename(source), path.dirname(source));
});
function available(id, file, bytes) {
  return file && localVideo(path.join("data", id, file), bytes);
}
app.get("/api/projects/:id", async (req) => {
  const p = read(req.params.id);
  if (p.output && !available(p.id, p.output.file, p.output.bytes)) {
    p.output = null;
    p.missingVideo = true;
  }
  return present(p);
});
app.get("/api/progress", async () =>
  busy
    ? { id: busy.id, stage: "Queued", ...busy.progress, ...busy.run.snapshot() }
    : {},
);
const studioVersion = 27;
app.get("/api/version", async () => String(studioVersion));
app.get("/api/state", async (req) => ({
  studioVersion,
  studioWorking: Boolean(
    busy || previewing || changingAccount || signIn?.pending,
  ),
  projects: req.query.cards
    ? cards
        .all()
        .map(
          ({
            views,
            angle,
            caption,
            cover,
            file,
            bytes,
            duration,
            ...card
          }) => ({
            ...card,
            post: Boolean(card.post),
            metrics: { Views: views },
            plan: { angle, caption },
            missingVideo: !!file && !available(card.id, file, bytes),
            output: file ? { file, cover, duration } : null,
          }),
        )
    : all().map(present),
  settings: {
    ...defaults,
    castVoices: true,
    ...JSON.parse(
      db.prepare("SELECT doc FROM configs WHERE id=1").get()?.doc || "null",
    ),
  },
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

// Dashboard is local until the user explicitly requests an Instagram refresh.
const dashboardState = () =>
  JSON.parse(
    db.prepare("SELECT doc FROM configs WHERE id=2").get()?.doc ??
      '{"username":""}',
  );
const saveDashboard = (value) => {
  db.prepare("INSERT OR REPLACE INTO configs VALUES(2,?)").run(
    JSON.stringify(value),
  );
  return value;
};
let refreshing = false;
app.get("/api/dashboard", async () => dashboardState());
app.post("/api/dashboard", async (req) => {
  if (refreshing) throw Error("An Instagram refresh is in progress.");
  const saved = dashboardState();
  if (req.body?.action === "clear") return saveDashboard({ username: "" });
  if (req.body?.action === "save") {
    const name = username(req.body.username);
    return name === saved.username ? saved : saveDashboard({ username: name });
  }
  if (
    req.body?.action !== "refresh" ||
    !saved.username ||
    req.body.username !== saved.username
  )
    throw Error("Save your Instagram username before refreshing.");
  refreshing = true;
  try {
    const profile = await publicProfile(saved.username);
    return saveDashboard({ username: saved.username, profile });
  } finally {
    refreshing = false;
  }
});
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
  // Multipart streams into a temporary file removed after the response.
  const {
    files: [f],
  } = await req.saveRequestFiles();
  if (!f || f.file.truncated) throw Error("Missing or oversized media");
  const buffer = Buffer.alloc(12);
  const input = await fs.promises.open(f.filepath, "r");
  try {
    await input.read(buffer, 0, 12, 0);
  } finally {
    await input.close();
  }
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
  const limit = budgetFor(Number(req.query.series || 0));
  const args = visual
    ? ["-frames:v", "1", "-update", "1"]
    : [
        "-vn",
        ...(Number.isFinite(limit) ? ["-t", String(Math.ceil(limit) + 1)] : []),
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
      "file",
      "-threads",
      "1",
      "-max_pixels",
      "22000000",
      "-f",
      png ? "png_pipe" : jpg ? "jpeg_pipe" : wav ? "wav" : "mp3",
      "-i",
      f.filepath,
      "-threads",
      "1",
      ...args,
      "data/" + id,
    ],
    { windowsHide: true, timeout: 18000 },
  );
  child.child.stdin.end();
  try {
    await child;
    const { format, streams } = inspect("data/" + id);
    if (
      !streams.length ||
      (!visual && !Number.isFinite(Number(format.duration)))
    )
      throw Error();
    if (!visual && Number(format.duration) > limit)
      throw new StoryTooLong(Number(format.duration));
  } catch (e) {
    fs.rmSync("data/" + id, { force: true });
    if (e instanceof StoryTooLong)
      throw Error(
        "Voiceover must fit within " +
          limit +
          " seconds to leave room for the branded ending.",
      );
    throw Error("Invalid media or file too long");
  }
  return { id, visual };
});
app.get("/api/screenshots/:file", async (req, res) => {
  const file = req.params.file;
  if (!/^[a-f0-9-]{36}\.png$/.test(file) || !fs.existsSync("data/" + file))
    return res.code(404).send();
  return res.type("image/jpeg").send(await thumbnail("data/" + file, true));
});
app.post("/api/projects", async (req) => {
  const p = brief.parse(req.body);
  for (const [a, ext] of [
    [p.audio, ".wav"],
    [p.image, ".png"],
    ...(p.images ?? []).map((id) => [id, ".png"]),
  ])
    if (a && (!a.endsWith(ext) || !fs.existsSync("data/" + a)))
      throw Error("Invalid upload");
  Object.assign(p, {
    id: randomUUID(),
    label: series[p.series],
    status: "Draft",
  });
  if (req.body.plan?.parts !== undefined) {
    const [first, ...rest] = episodes(p, req.body.plan);
    if (req.body.save) {
      for (const job of [first, ...rest]) store({ ...job, status: "Draft" });
      return present(read(first.id));
    }
    return queue(first, "render", undefined, rest);
  }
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
  if (busy?.id === p.id || busy?.children?.has(p.id))
    throw Error("Generation in progress");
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
app.get("/sample-cover.jpg", async (req, res) =>
  res
    .type("image/jpeg")
    .send(await thumbnail("samples/Dialogue/Stock-split.png")),
);
app.get("/media/:id/:file", async (req, res) => {
  const p = read(req.params.id),
    file = req.params.file;
  if (
    !p.output ||
    ![p.output.file, p.output.subs, p.output.cover].includes(file)
  )
    return res.code(404).send();
  if (req.query.thumb && (file === p.output.cover || file === p.output.file)) {
    if (file === p.output.file || !available(p.id, file))
      return res
        .type("image/jpeg")
        .send(await videoThumbnail(path.join("data", p.id, p.output.file), ff));
    return res
      .type("image/jpeg")
      .send(await thumbnail(path.join("data", p.id, file)));
  }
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
      storyVoice: z.enum(storyVoices).optional(),
      lessonStart: z.boolean().optional(),
      character: z.enum(sceneCasts).optional(),
      reading: z.enum(readings).optional(),
      speaker: z.enum(["Auto", "Host", "Guest"]).optional(),
      speech: z.string().trim().min(1).max(270),
      take: z.int().min(0).max(999).default(0),
    })
    .parse(req.body);
  previewing = true;
  try {
    const [a] = await record(p, [line], AbortSignal.timeout(150000));
    const rate = lineRate(
      p,
      line,
      [1, 3].includes(p.series) ? Number(inspect(a.file).format.duration) : 0,
      a.text,
    );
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
    return { url: "/preview/" + name, spoken: a.text };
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
