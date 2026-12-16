import fs from "node:fs";
const { projects } = await (
  await fetch("http://127.0.0.1:3650/api/state")
).json();
for (const p of projects.filter(
  (p) =>
    p.output && (p.pilot || p.id === "e0534e55-7cd6-4126-ac96-00eaa4cb9784"),
)) {
  const folder = "samples/" + (p.pilot ? p.label : "Codex - Stock split");
  fs.mkdirSync(folder, { recursive: true });
  for (const k of ["file", "cover", "subs"]) {
    const name = p.output[k];
    fs.copyFileSync(
      "data/" + p.id + "/" + name,
      folder + "/Terminal365." + name.split(".").pop(),
    );
  }
  fs.writeFileSync(
    folder + "/storyboard.json",
    JSON.stringify(
      {
        plan: p.plan,
        output: p.output,
        issues: p.issues,
        review: "Draft. Human approval pending.",
      },
      null,
      2,
    ),
  );
  fs.writeFileSync(folder + "/caption.txt", p.plan.caption);
}
