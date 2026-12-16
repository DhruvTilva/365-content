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
      current.output?.file !== "sample.mp4" ||
      current.output.logoStart != null ||
      db.prepare("SELECT 1 FROM history WHERE id=?").get(id))
  )
    return;
  const demo = JSON.parse(
    fs.readFileSync(sampleFolder + "/project.json", "utf8"),
  );
  if (current && JSON.stringify(current.plan) !== JSON.stringify(demo.plan))
    return;
  const folder = "data/dialogue-demo";
  fs.mkdirSync(folder, { recursive: true });
  for (const [key, ext] of Object.entries({
    file: "mp4",
    cover: "png",
    subs: "srt",
  })) {
    const target = "sample-signoff." + ext;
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
