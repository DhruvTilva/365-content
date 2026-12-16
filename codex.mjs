import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import fs from "node:fs";
import path from "node:path";
const root = path.resolve("data/isolated");
fs.mkdirSync(root, { recursive: true });
function binary() {
  if (process.env.CODEX_BIN) return process.env.CODEX_BIN;
  if (process.platform !== "win32") return "codex";
  const extensions = path.join(process.env.USERPROFILE, ".vscode/extensions");
  const matches = fs.existsSync(extensions)
    ? fs
        .readdirSync(extensions)
        .filter((x) => x.startsWith("openai.chatgpt-"))
        .sort()
        .reverse()
    : [];
  return (
    matches
      .map((x) => path.join(extensions, x, "bin/windows-x86_64/codex.exe"))
      .find((x) => fs.existsSync(x)) || "codex.exe"
  );
}
function start(args, signal) {
  const env = Object.fromEntries(
    Object.entries(process.env).filter(
      ([k]) => !/(KEY|TOKEN|SECRET|PASSWORD|OPENAI|ANTHROPIC|CODEX_)/i.test(k),
    ),
  );
  return spawn(binary(), args, {
    cwd: root,
    env,
    windowsHide: true,
    signal,
    stdio: ["pipe", "pipe", "ignore"],
  });
}
export function included(plan, r) {
  const windows = [r?.primary, r?.secondary].filter(Boolean);
  return (
    !!plan &&
    r?.credits?.hasCredits === false &&
    !r.spendControlReached &&
    !r.rateLimitReachedType &&
    windows.length > 0 &&
    windows.every(
      (w) =>
        Number.isFinite(w.usedPercent) &&
        w.usedPercent >= 0 &&
        w.usedPercent < 100,
    )
  );
}
export async function account() {
  const child = start(
    ["app-server", "--listen", "stdio://"],
    AbortSignal.timeout(18000),
  );
  child.stdin.on("error", () => {});
  return new Promise((resolve, reject) => {
    const fail = () =>
      reject(
        Error(
          "Codex unavailable. Sign in with ChatGPT or switch to manual exchange.",
        ),
      );
    child.on("error", fail);
    child.on("close", fail);
    const call = (id, method, params = {}) =>
      child.stdin.write(JSON.stringify({ id, method, params }) + "\n");
    call(1, "initialize", {
      clientInfo: { name: "terminal365", version: "1.0" },
    });
    let plan;
    createInterface({ input: child.stdout }).on("line", (line) => {
      try {
        let { id, result } = JSON.parse(line);
        if (!id) return;
        if (id === 1) {
          call(undefined, "initialized");
          call(2, "account/read", { refreshToken: false });
        }
        if (id === 2) {
          if (result?.account?.type !== "chatgpt")
            throw Error("ChatGPT login required");
          plan = result.account.planType;
          call(3, "account/rateLimits/read");
        }
        if (id === 3) {
          const r = result.rateLimits,
            windows = [r.primary, r.secondary].filter(Boolean);
          const allowed = included(plan, r);
          resolve({
            allowed,
            plan,
            windows: windows.map((w) => ({
              used: w.usedPercent,
              reset: w.resetsAt,
            })),
          });
          child.kill();
        }
      } catch {
        fail();
        child.kill();
      }
    });
  });
}
export async function generate(text, image, signal) {
  const status = await account();
  if (!status.allowed)
    throw Error(
      "Included allowance exhausted or credit safety check failed. Resume later or use manual exchange.",
    );
  signal.throwIfAborted();
  const args = [
    "exec",
    "--ignore-user-config",
    "--ephemeral",
    "--skip-git-repo-check",
    "--sandbox",
    "read-only",
    "--disable",
    "shell_tool",
    "--disable",
    "unified_exec",
    "--disable",
    "apps",
    "--disable",
    "multi_agent",
    "-c",
    'forced_login_method="chatgpt"',
    "-c",
    'web_search="live"',
    "--json",
  ];
  if (image) args.push("-i", path.resolve("data", image));
  const child = start(
    [...args, "-"],
    AbortSignal.any([signal, AbortSignal.timeout(480000)]),
  );
  child.stdin.on("error", () => {});
  let message = "";
  const done = new Promise((resolve, reject) => {
    child.on("error", reject);
    child.on("close", (code) =>
      code
        ? reject(
            Error(
              "Codex stopped. Check login and usage, then resume or import JSON.",
            ),
          )
        : resolve(),
    );
  });
  createInterface({ input: child.stdout }).on("line", (line) => {
    try {
      const { item, type } = JSON.parse(line);
      if (type === "item.completed" && item?.type === "agent_message")
        message = item.text;
    } catch {}
  });
  child.stdin.end(text);
  await done;
  let result;
  try {
    result = JSON.parse(message.replace(/^\s*```(?:json)?|```\s*$/gi, ""));
  } catch {
    throw Error(
      "Codex returned invalid JSON. Retry or import a corrected storyboard.",
    );
  }
  if (result.needs) throw Error(String(result.needs).slice(0, 600));
  return result;
}
