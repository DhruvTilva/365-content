import { createHash } from "node:crypto";
import fs from "node:fs";
export function seedDialogue(db) {
  const sampleFolder = "samples/Dialogue";
  if (!fs.existsSync(sampleFolder + "/project.json")) return;
  const id = "dialogue-demo";
  const previous = db
    .prepare("SELECT doc FROM projects WHERE id=?")
    .get(id)?.doc;
  const current = previous && JSON.parse(previous);
  // Only refresh untouched demo exports. User edits and reviews stay in place.
  if (
    current &&
    (!current.pilot ||
      current.status !== "Review" ||
      ![
        "sample.mp4",
        "sample-signoff.mp4",
        "sample-cast.mp4",
        "sample-rigged.mp4",
        "sample-acting.mp4",
        "sample-desk.mp4",
      ].includes(current.output?.file) ||
      db.prepare("SELECT 1 FROM history WHERE id=?").get(id))
  )
    return;
  const demo = JSON.parse(
    fs.readFileSync(sampleFolder + "/project.json", "utf8"),
  );
  if (current && JSON.stringify(current.plan) !== JSON.stringify(demo.plan)) {
    // Only the original bundled storyboard can move to the new cast automatically.
    const previousPlan = createHash("sha256")
      .update(JSON.stringify(current.plan))
      .digest("hex");
    if (
      previousPlan !==
      "e7cfd8de590a2afb3ac16f80533dd9b88e8811e77588d2e3a106a058be18ef45"
    )
      return;
  }
  const folder = "data/dialogue-demo";
  fs.mkdirSync(folder, { recursive: true });
  for (const [key, ext] of Object.entries({
    file: "mp4",
    cover: "png",
    subs: "srt",
  })) {
    const target = "sample-expressions." + ext;
    fs.copyFileSync(
      sampleFolder + "/Stock-split." + ext,
      folder + "/" + target,
    );
    demo.output[key] = target;
  }
  const doc = JSON.stringify({
    ...demo,
    id,
    status: "Review",
    pilot: true,
    updated: new Date().toISOString(),
  });
  if (current)
    db.prepare("UPDATE projects SET doc=? WHERE id=? AND doc=?").run(
      doc,
      id,
      previous,
    );
  else db.prepare("INSERT OR IGNORE INTO projects VALUES(?,?)").run(id, doc);
}
