import { writerEvent } from "./production.mjs";
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
const root = path.resolve("data/isolated");
fs.mkdirSync(root, { recursive: true });
function binary() {
  if (process.env.CODEX_BIN) return process.env.CODEX_BIN;
  const windows = process.platform === "win32";
  const exe = windows ? "codex.exe" : "codex";
  if (
    !windows &&
    process.env.PATH?.split(path.delimiter).some(
      (dir) => dir && fs.existsSync(path.join(dir, exe)),
    )
  )
    return exe;
  const extensions = path.join(os.homedir(), ".vscode/extensions");
  const folder =
    (windows ? "windows" : process.platform) +
    "-" +
    (process.arch === "x64"
      ? "x86_64"
      : process.arch === "arm64"
        ? "aarch64"
        : process.arch);
  if (!fs.existsSync(extensions)) return exe;
  return (
    fs
      .readdirSync(extensions)
      .filter((x) => x.startsWith("openai.chatgpt-"))
      .sort((a, b) => b.localeCompare(a, "en", { numeric: true }))
      .map((x) => path.join(extensions, x, "bin", folder, exe))
      .find((file) => fs.existsSync(file)) || exe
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
function connection(timeout = 18000) {
  const child = start(["app-server", "--listen", "stdio://"]);
  const lines = createInterface({ input: child.stdout });
  let pending,
    closed,
    id = 0;
  const timer = setTimeout(
    () => close(Error("Codex timed out. Try again.")),
    timeout,
  );
  function close(
    error = Error("Codex disconnected. Check your installation and retry."),
  ) {
    if (closed) return;
    closed = error;
    clearTimeout(timer);
    pending?.reject(error);
    child.kill();
  }
  child.on("error", (e) =>
    close(
      e.code === "ENOENT"
        ? Error(
            "Codex was not found. Install the Codex CLI or VS Code extension, then refresh.",
          )
        : undefined,
    ),
  );
  child.on("close", () => close());
  child.stdin.on("error", () => close());
  lines.on("line", (line) => {
    let msg;
    try {
      msg = JSON.parse(line);
    } catch {
      return;
    }
    if (!pending || !pending.matches(msg)) return;
    const { resolve, reject } = pending;
    pending = null;
    if (msg.error)
      reject(
        Error("Codex rejected the request. Check your login and connection."),
      );
    else resolve(msg.result ?? msg.params);
  });
  // Calls are sequential. Only the response or notification we requested is consumed.
  function wait(matches) {
    if (closed) return Promise.reject(closed);
    return new Promise((resolve, reject) => {
      pending = { resolve, reject, matches };
    });
  }
  function send(method, params, id) {
    child.stdin.write(JSON.stringify({ method, params, id }) + "\n");
  }
  function call(method, params) {
    const request = ++id;
    const response = wait((msg) => msg.id === request);
    if (!closed) send(method, params, request);
    return response;
  }
  async function initialize() {
    await call("initialize", {
      clientInfo: { name: "terminal365", version: "1.0" },
    });
    send("initialized", {});
  }
  return { initialize, call, wait, close };
}

export async function account() {
  const rpc = connection();
  try {
    await rpc.initialize();
    const { account: user } = await rpc.call("account/read", {
      refreshToken: false,
    });
    if (user?.type !== "chatgpt")
      return { connected: false, allowed: false, windows: [] };
    const plan = user.planType;
    const limits = await rpc.call("account/rateLimits/read").catch(() => null);
    const r = limits?.rateLimits;
    return {
      connected: true,
      email: user.email,
      workspace: user.workspaceName,
      plan,
      allowed: included(plan, r),
      windows: [r?.primary, r?.secondary]
        .filter((w) => Number.isFinite(w?.usedPercent))
        .map((w) => ({
          used: w.usedPercent,
          reset: w.resetsAt,
          minutes: w.windowDurationMins,
        })),
    };
  } finally {
    rpc.close();
  }
}

export async function logout() {
  const rpc = connection();
  try {
    await rpc.initialize();
    await rpc.call("account/logout");
  } finally {
    rpc.close();
  }
}

export async function login() {
  const rpc = connection(5 * 60 * 1000);
  try {
    await rpc.initialize();
    const { authUrl, loginId } = await rpc.call("account/login/start", {
      type: "chatgpt",
    });
    if (!loginId || new URL(authUrl).origin !== "https://auth.openai.com")
      throw Error("Codex returned an unexpected sign-in link.");
    const done = rpc
      .wait(
        (msg) =>
          msg.method === "account/login/completed" &&
          msg.params?.loginId === loginId,
      )
      .then(
        (result) => result.success === true,
        () => false,
      )
      .finally(() => rpc.close());
    return { authUrl, done, cancel: rpc.close };
  } catch (err) {
    rpc.close();
    throw err;
  }
}
export async function generate(text, images, signal, report = () => {}) {
  report("Checking Codex access");
  const status = await account();
  if (!status.allowed)
    throw Error(
      "Included allowance exhausted or credit safety check failed. Resume later or use manual exchange.",
    );
  signal.throwIfAborted();
  report("Access confirmed");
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
  for (const file of images) args.push("-i", path.resolve("data", file));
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
      const activity = writerEvent({ item, type });
      if (activity) report(activity);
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
