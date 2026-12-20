import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import {
  addMcpServers,
  cleanNpmEnv,
  isGloballyInstalled,
  MCP_URL,
} from "../dist/commands/init.js";

const cliPath = fileURLToPath(new URL("../dist/index.js", import.meta.url));

function runCli(...args) {
  return spawnSync(process.execPath, [cliPath, ...args], {
    encoding: "utf8",
    env: {
      ...process.env,
      NO_UPDATE_NOTIFIER: "1",
      SEARCH1API_CONFIG_DIR: mkdtempSync(join(tmpdir(), "s1-init-")),
    },
  });
}

test("init --dry-run lists install, skill and sign-in, and no MCP by default", () => {
  const result = runCli("init", "--dry-run");
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /npx -y skills add superagents-lab\/search1api-cli --global --yes/);
  assert.match(result.stdout, /would run: s1 login/);
  assert.doesNotMatch(result.stdout, /mcp add/);
});

test("init --dry-run --device signs in with the short-code flow", () => {
  const result = runCli("init", "--dry-run", "--device", "--no-install", "--no-skills");
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /would run: s1 login --device/);
  assert.doesNotMatch(result.stdout, /skills add/);
});

test("an s1 found only in the npx cache is not a global install", () => {
  assert.equal(isGloballyInstalled(() => "/home/a/.npm/_npx/abc/node_modules/.bin/s1"), false);
  assert.equal(isGloballyInstalled(() => "C:\\Users\\a\\npm-cache\\_npx\\abc\\s1.cmd"), false);
  assert.equal(isGloballyInstalled(() => "/usr/local/bin/s1"), true);
  assert.equal(isGloballyInstalled(() => null), false);
});

test("nested npx runs without the parent's npm_* variables", () => {
  const env = cleanNpmEnv({ PATH: "/bin", npm_command: "exec", INIT_CWD: "/x", HOME: "/h" });
  assert.deepEqual(env, { PATH: "/bin", HOME: "/h" });
});

test("--mcp adds the server to each agent on PATH and accepts an existing entry", () => {
  const calls = [];
  const steps = addMcpServers(
    (args) => {
      calls.push(args);
      return args[0] === "codex"
        ? { status: 1, stdout: "", stderr: "Error: MCP server 'search1api' already exists" }
        : { status: 0, stdout: "", stderr: "" };
    },
    () => true
  );
  assert.deepEqual(calls[0], ["claude", "mcp", "add", "--transport", "http", "--scope", "user", "search1api", MCP_URL]);
  assert.deepEqual(calls[1], ["codex", "mcp", "add", "search1api", "--url", MCP_URL]);
  assert.deepEqual(steps, [
    { client: "Claude Code", result: "done" },
    { client: "Codex", result: "skipped" },
  ]);
});

test("--mcp with no supported agent prints the URL instead of failing", () => {
  const steps = addMcpServers(() => assert.fail("nothing should run"), () => false);
  assert.deepEqual(steps, []);
});
