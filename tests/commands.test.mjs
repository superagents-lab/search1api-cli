import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const cliPath = fileURLToPath(new URL("../dist/index.js", import.meta.url));

function runCli(...args) {
  return spawnSync(process.execPath, [cliPath, ...args], {
    encoding: "utf8",
    env: { ...process.env, NO_UPDATE_NOTIFIER: "1" },
  });
}

function assertRetiredCommandsAreAbsent(output) {
  assert.doesNotMatch(output, /\breason(?:ing)?\b/i);
  assert.doesNotMatch(output, /\bmodels?\b/i);
}

test("does not expose retired reasoning or model commands", () => {
  const help = runCli("--help");
  assert.equal(help.status, 0, help.stderr);
  assert.match(help.stdout, /search \[options\] <query>/);
  assertRetiredCommandsAreAbsent(help.stdout);

  const welcome = runCli();
  assert.equal(welcome.status, 0, welcome.stderr);
  assert.match(welcome.stdout, /Quick start:/);
  assertRetiredCommandsAreAbsent(welcome.stdout);
});

test("exposes ask and the new search options", () => {
  const help = runCli("--help");
  assert.equal(help.status, 0, help.stderr);
  assert.match(help.stdout, /ask \[options\] <query>/);

  const searchHelp = runCli("search", "--help");
  assert.equal(searchHelp.status, 0, searchHelp.stderr);
  assert.match(searchHelp.stdout, /--page <number>/);
  assert.match(searchHelp.stdout, /grokipedia/);
  assert.match(searchHelp.stdout, /day, week, month, year/);
});

test("exposes maps with location options", () => {
  const help = runCli("--help");
  assert.equal(help.status, 0, help.stderr);
  assert.match(help.stdout, /maps \[options\] <query>/);

  const mapsHelp = runCli("maps", "--help");
  assert.equal(mapsHelp.status, 0, mapsHelp.stderr);
  assert.match(mapsHelp.stdout, /--near <lat,lng>/);
  assert.match(mapsHelp.stdout, /--page <number>/);
});

test("maps rejects a malformed --near before calling the API", () => {
  const result = runCli("maps", "coffee", "--near", "40.7");
  assert.equal(result.status, 1);
  assert.match(result.stderr, /--near must be "latitude,longitude"/);
});

test("exposes deepcrawl with its status subcommand", () => {
  const help = runCli("--help");
  assert.equal(help.status, 0, help.stderr);
  assert.match(help.stdout, /deepcrawl \[options\] <url>/);

  const deepcrawlHelp = runCli("deepcrawl", "--help");
  assert.equal(deepcrawlHelp.status, 0, deepcrawlHelp.stderr);
  assert.match(deepcrawlHelp.stdout, /20 credits per\s+task/);
  for (const flag of ["--type <type>", "--max-pages <number>", "--include <path>", "--exclude <path>",
    "--format <format>", "--no-wait", "--timeout <seconds>", "--output <file>", "--json"]) {
    assert.ok(deepcrawlHelp.stdout.includes(flag), `missing ${flag}`);
  }
  assert.match(deepcrawlHelp.stdout, /status \[options\] <taskId>/);

  const statusHelp = runCli("deepcrawl", "status", "--help");
  assert.equal(statusHelp.status, 0, statusHelp.stderr);
  assert.match(statusHelp.stdout, /--output <file>/);
});

test("points agents at s1 feedback when a command fails", () => {
  const configDir = mkdtempSync(join(tmpdir(), "s1-config-"));
  const { SEARCH1API_KEY: _key, ...env } = process.env;
  const result = spawnSync(process.execPath, [cliPath, "search", "hello"], {
    encoding: "utf8",
    env: { ...env, NO_UPDATE_NOTIFIER: "1", SEARCH1API_CONFIG_DIR: configDir },
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /^Error: /);
  assert.match(result.stderr, /s1 feedback --outcome blocked "<what happened>"/);
});

test("exposes screenshot with page and X post options", () => {
  const help = runCli("--help");
  assert.equal(help.status, 0, help.stderr);
  assert.match(help.stdout, /screenshot \[options\] <url>/);

  const shotHelp = runCli("screenshot", "--help");
  assert.equal(shotHelp.status, 0, shotHelp.stderr);
  assert.match(shotHelp.stdout, /--full-page/);
  assert.match(shotHelp.stdout, /--background <name>/);
  assert.match(shotHelp.stdout, /--no-metrics/);
});

test("screenshot rejects bad options before calling the API", () => {
  for (const args of [
    ["--format", "gif"],
    ["--full-page", "--selector", "#main"],
    ["--width", "100"],
    ["--quality", "80"],
    ["--background", "rainbow"],
  ]) {
    const result = runCli("screenshot", "https://x.com/jack/status/20", ...args);
    assert.equal(result.status, 1, args.join(" "));
    assert.match(result.stderr, /Error: /);
  }
});
