import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
const db = new DatabaseSync("data/studio.db");
for (const i of [0, 1, 3, 4]) {
  let p = JSON.parse(fs.readFileSync("data/pilot" + i + ".json"));
  const record = db.prepare("SELECT doc FROM projects WHERE id=?").get(p.id);
  if (!record) continue;
  const old = JSON.parse(record.doc);
  if (
    !old.pilot ||
    old.review ||
    old.approved ||
    old.metrics ||
    old.status !== "Review" ||
    db.prepare("SELECT id FROM history WHERE id=?").get(old.id)
  )
    continue;
  db.prepare("UPDATE projects SET doc=? WHERE id=?").run(
    JSON.stringify({ ...old, ...p }),
    old.id,
  );
}
db.close();
