import { spawnSync } from "node:child_process";
let r = spawnSync(
  process.platform === "win32"
    ? ".venv/Scripts/python.exe"
    : ".venv/bin/python",
  ["tools/speak.py"],
  {
    input: JSON.stringify(
      ["hf_alpha", "hf_beta", "hm_omega", "hm_psi"].map((v) => [
        "आज निफ़्टी करीब छह परसेंट गिरा। लेकिन क्या हर शेयर गिरा था?",
        v,
        "data/" + v + ".wav",
      ]),
    ),
    encoding: "utf8",
  },
);
console.log(r.stdout, r.stderr, r.status);
if (r.status !== 0) process.exit(1);
