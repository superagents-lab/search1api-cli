import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { defaultNote, envFileHasKey } from "../dist/commands/keys.js";

const cliPath = fileURLToPath(new URL("../dist/index.js", import.meta.url));
const KEY = "AAAAAAAA-BBBB-CCCC-DDDD-EEEEEEEEEEEE";

async function withServer(handler, fn) {
  const requests = [];
  const server = createServer((req, res) => {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      requests.push({ method: req.method, url: req.url, headers: req.headers, body });
      handler(req, res, body);
    });
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  try {
    return await fn(`http://127.0.0.1:${server.address().port}`, requests);
  } finally {
    server.close();
  }
}

function configDir(oauth) {
  const dir = mkdtempSync(join(tmpdir(), "s1-keys-"));
  if (oauth) writeFileSync(join(dir, "config.json"), JSON.stringify({ oauth }));
  return dir;
}

const OAUTH = {
  accessToken: "oauth-access-token",
  refreshToken: "refresh",
  issuer: "https://app.s1.dev/api/auth",
  tokenEndpoint: "https://app.s1.dev/api/auth/oauth2/token",
  clientId: "search1api-cli",
  expiresAt: Date.now() + 3600_000,
};

function run(args, { base, dir, cwd, env = {} }) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [cliPath, ...args], {
      cwd,
      env: {
        ...process.env,
        NO_UPDATE_NOTIFIER: "1",
        SEARCH1API_API_BASE: base,
        SEARCH1API_CONFIG_DIR: dir,
        SEARCH1API_KEY: "",
        ...env,
      },
    });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (d) => (stdout += d));
    child.stderr.on("data", (d) => (stderr += d));
    child.on("close", (status) => resolve({ status, stdout, stderr }));
  });
}

const created = (req, res, body) => {
  const { note } = JSON.parse(body);
  res.writeHead(201, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ key: KEY, note, manage_url: "https://app.s1.dev/keys" }));
};

test("defaultNote names the CLI, host and date", () => {
  assert.equal(defaultNote(new Date("2026-12-20T05:00:00Z"), "laptop"), "s1 CLI · laptop · 2026-12-20");
});

test("envFileHasKey finds an existing SEARCH1API_KEY line", () => {
  assert.equal(envFileHasKey("FOO=1\nSEARCH1API_KEY=x\n"), true);
  assert.equal(envFileHasKey("export SEARCH1API_KEY=x"), true);
  assert.equal(envFileHasKey("SEARCH1API_KEY_OLD=x\n# SEARCH1API_KEY=x"), false);
});

test("keys create prints the key once, using the OAuth sign-in", async () => {
  await withServer(created, async (base, requests) => {
    const result = await run(["keys", "create", "--note", "my note"], { base, dir: configDir(OAUTH) });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout.trim(), KEY);
    assert.equal(requests.length, 1);
    assert.equal(requests[0].method, "POST");
    assert.equal(requests[0].url, "/keys");
    assert.equal(requests[0].headers.authorization, "Bearer oauth-access-token");
    assert.deepEqual(JSON.parse(requests[0].body), { note: "my note" });
  });
});

test("keys create ignores SEARCH1API_KEY and needs a sign-in", async () => {
  await withServer(created, async (base, requests) => {
    const result = await run(["keys", "create"], {
      base,
      dir: configDir(null),
      env: { SEARCH1API_KEY: "some-api-key" },
    });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /needs an OAuth sign-in/);
    assert.equal(requests.length, 0);
  });
});

test("keys create --env writes .env, adds it to .gitignore, never prints the key", async () => {
  await withServer(created, async (base) => {
    const project = mkdtempSync(join(tmpdir(), "s1-keys-project-"));
    spawnSync("git", ["init", "-q"], { cwd: project });
    writeFileSync(join(project, ".env"), "OTHER=1");
    const result = await run(["keys", "create", "--env"], { base, dir: configDir(OAUTH), cwd: project });
    assert.equal(result.status, 0, result.stderr);
    assert.doesNotMatch(result.stdout + result.stderr, new RegExp(KEY));
    assert.equal(readFileSync(join(project, ".env"), "utf8"), `OTHER=1\nSEARCH1API_KEY=${KEY}\n`);
    assert.match(readFileSync(join(project, ".gitignore"), "utf8"), /^\.env$/m);
  });
});

test("keys create --env <file> creates the file with mode 600", async () => {
  await withServer(created, async (base) => {
    const project = mkdtempSync(join(tmpdir(), "s1-keys-project-"));
    const result = await run(["keys", "create", "--env", ".env.local", "--json"], {
      base,
      dir: configDir(OAUTH),
      cwd: project,
    });
    assert.equal(result.status, 0, result.stderr);
    assert.doesNotMatch(result.stdout, new RegExp(KEY));
    const file = join(project, ".env.local");
    assert.equal(readFileSync(file, "utf8"), `SEARCH1API_KEY=${KEY}\n`);
    assert.equal(statSync(file).mode & 0o777, 0o600);
  });
});

test("keys create --env refuses a file that already sets the key, before creating one", async () => {
  await withServer(created, async (base, requests) => {
    const project = mkdtempSync(join(tmpdir(), "s1-keys-project-"));
    writeFileSync(join(project, ".env"), "SEARCH1API_KEY=old\n");
    const result = await run(["keys", "create", "--env"], { base, dir: configDir(OAUTH), cwd: project });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /already sets SEARCH1API_KEY/);
    assert.equal(requests.length, 0);
  });
});

test("keys create shows the server's message on refusal", async () => {
  await withServer(
    (req, res) => {
      res.writeHead(409, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Conflict", message: "Too many active keys." }));
    },
    async (base) => {
      const result = await run(["keys", "create"], { base, dir: configDir(OAUTH) });
      assert.equal(result.status, 1);
      assert.match(result.stderr, /Could not create a key \(409\): Too many active keys\./);
    }
  );
});
