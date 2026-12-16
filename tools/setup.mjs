import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
const run = (cmd, args) =>
  execFileSync(cmd, args, { stdio: "inherit", windowsHide: true });
for (let dir of ["data", "voices"]) fs.mkdirSync(dir, { recursive: true });
process.env.UV_CACHE_DIR = path.resolve(".uv");
process.env.UV_PYTHON_INSTALL_DIR = path.resolve(".uv-python");
const windows = process.platform === "win32";
if (!fs.existsSync(windows ? ".venv/Scripts/python.exe" : ".venv/bin/python"))
  run("uv", ["venv", "--python", "3.11", ".venv"]);
run("uv", ["pip", "install", "-r", "requirements.txt"]);
run("uv", [
  "pip",
  "install",
  "torch==2.15.0+cpu",
  "--index-url",
  "https://download.pytorch.org/whl/cpu",
]);
run("uv", ["pip", "install", "-r", "tools/voice-requirements.txt"]);
const checks = {
  ...JSON.parse(fs.readFileSync("tools/checksums.json")),
  ...JSON.parse(fs.readFileSync("tools/voice-checksums.json")),
};
const check = (file, digest) =>
  fs.existsSync(file) &&
  createHash("sha256").update(fs.readFileSync(file)).digest("hex") === digest;
for (const [name, digest] of Object.entries(checks)) {
  let file = "voices/" + name;
  if (check(file, digest)) continue;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const url = name.startsWith("s3/")
    ? "https://huggingface.co/Supertone/supertonic-3/resolve/3cadd1ee6394adea1bd021217a0e650ede09a323/" +
      name.slice(3)
    : name.startsWith("indus/")
      ? "https://huggingface.co/Indus-Labs/indus-pocket-tts/resolve/39899d3c1dcda47a7ef167cd222419feb86abeb9/" +
        name.slice(6)
      : "https://huggingface.co/" +
        (name === "config.json"
          ? "hexgrad/Kokoro-82M/resolve/main/config.json"
          : "onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/" +
            (name === "kokoro.onnx"
              ? "onnx/model_quantized.onnx"
              : "voices/" + name));
  console.log("Downloading", name);
  run(windows ? "curl.exe" : "curl", [
    "-fsSL",
    "--retry",
    "3",
    url,
    "-o",
    file + ".download",
  ]);
  if (!check(file + ".download", digest))
    throw Error("Unexpected model digest for " + name);
  fs.renameSync(file + ".download", file);
}
if (!fs.existsSync("data/hf_beta.wav"))
  run(process.execPath, ["tools/audition.mjs"]);
run(process.execPath, ["tools/audition-modern.mjs"]);
console.log("Speech runtime and asset checks completed.");
