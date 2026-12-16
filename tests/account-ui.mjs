// Run with node tests/account-ui.mjs after a build on Linux.
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";

const dir = mkdtempSync(join(tmpdir(), "studio-account-"));
const cli = join(dir, "codex.mjs");
writeFileSync(
  cli,
  `#!/usr/bin/env node
import {createInterface} from 'node:readline';
import fs from 'node:fs';
const file = import.meta.dirname+'/user';
const send = msg => console.log(JSON.stringify(msg));
for await (const line of createInterface({input:process.stdin})) {
  const {id, method} = JSON.parse(line);
  if (!id) continue;
  let result = {};
  const email = fs.existsSync(file) ? fs.readFileSync(file,'utf8') : '';
  if(method==='account/read') result.account=email ? {type:'chatgpt',email,planType:'plus'} : null;
  if(method==='account/rateLimits/read') result.rateLimits={credits:{hasCredits:false},primary:{windowDurationMins:300,usedPercent:15}};
  if(method==='account/logout') fs.writeFileSync(file,'');
  if(method==='account/login/start') {
    result={authUrl:'https://auth.openai.com/test',loginId:'test'};
    setTimeout(()=>{
      fs.writeFileSync(file,email?'second@example.com':'first@example.com');
      send({method:'account/login/completed',params:{loginId:'test',success:true}});
    },1200);
  }
  send({id,result});
}
`,
  { mode: 0o700 },
);
const server = spawn(process.execPath, ["server.mjs"], {
  env: { ...process.env, NODE_ENV: "test", PORT: "13659", CODEX_BIN: cli },
  stdio: ["ignore", "pipe", "inherit"],
});
let browser;
try {
  await Promise.race([
    once(server.stdout, "data"),
    once(server, "exit").then(() => {
      throw Error("Server exited");
    }),
  ]);
  browser = await chromium.launch({ channel: "chrome" });
  const context = await browser.newContext();
  await context.route("https://auth.openai.com/**", (route) =>
    route.fulfill({ body: "Mock login" }),
  );
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  await page.goto("http://127.0.0.1:13659");
  await click("Settings");
  await click("Sign in with ChatGPT");
  await page.getByText("first@example.com").waitFor();
  await page.getByText("85% left").waitFor();
  await click("Switch account");
  await click("Cancel");
  await page.getByText("first@example.com").waitFor();
  await click("Switch account");
  await page.getByText("second@example.com").waitFor();
  assert.equal(
    (
      await page.request.post("http://127.0.0.1:13659/api/account/logout")
    ).status(),
    403,
  );
  page.once("dialog", (d) => d.accept());
  await click("Sign out");
  await page.getByText("Signed out of ChatGPT").waitFor();
  console.log("Account UI passed");
} finally {
  server.kill();
  await browser?.close();
  rmSync(dir, { recursive: true, force: true });
}
