import fs from "node:fs";
import { execFileSync } from "node:child_process";
const modules = JSON.parse(fs.readFileSync("package-lock.json")).packages;
const npm = Object.entries(modules)
  .filter(([k]) => k)
  .map(([k, v]) => [
    k.split("node_modules/").pop(),
    v.version,
    v.license || "Inspect upstream package",
  ]);
const py = JSON.parse(
  execFileSync(".venv/Scripts/python.exe", [
    "-c",
    'import importlib.metadata as i,json;print(json.dumps([[x.name,x.version,(x.metadata.get("License-Expression") or x.metadata.get("License") or "Inspect wheel notices").splitlines()[0][:100]] for x in i.distributions()]))',
  ]),
);
fs.writeFileSync(
  "docs/DEPENDENCIES.md",
  "# Dependency inventory\n\nConsult installed notices before redistribution. Optional platform packages included.\n\n| Name | Version | License metadata |\n|---|---|---|\n" +
    [...npm, ...py].map((row) => "| " + row.join(" | ") + " |").join("\n") +
    "\n",
);
