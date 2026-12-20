import { spawnSync } from "node:child_process";
import {
  appendFileSync,
  existsSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { hostname } from "node:os";
import { basename, dirname, resolve } from "node:path";
import chalk from "chalk";
import { Command } from "commander";
import { refreshOAuthConfig } from "../auth.js";
import { clientHeaders } from "../client.js";
import { API_BASE, loadConfig } from "../config.js";
import { printJson } from "../output.js";

const EXPIRY_SKEW_MS = 60_000;
export const ENV_VAR = "SEARCH1API_KEY";

export interface CreatedKey {
  key: string;
  note: string;
  manage_url?: string;
}

export function defaultNote(now = new Date(), host = hostname()): string {
  return `s1 CLI · ${host} · ${now.toISOString().slice(0, 10)}`.slice(0, 200);
}

/**
 * The saved OAuth sign-in, refreshed when expired. A key can only be created
 * from a sign-in: SEARCH1API_KEY or a saved API key is ignored here.
 */
async function oauthAccessToken(forceRefresh = false): Promise<string> {
  const oauth = loadConfig().oauth;
  if (!oauth) {
    throw new Error(
      "Creating an API key needs an OAuth sign-in. Run `s1 login` (or `s1 login --device`) first."
    );
  }
  const stillValid =
    oauth.expiresAt === undefined ||
    oauth.expiresAt - EXPIRY_SKEW_MS > Date.now();
  if (stillValid && !forceRefresh) return oauth.accessToken;
  return (await refreshOAuthConfig(oauth)).accessToken;
}

export async function createKey(note: string): Promise<CreatedKey> {
  const send = (token: string) =>
    fetch(`${API_BASE}/keys`, {
      method: "POST",
      headers: {
        ...clientHeaders(),
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ note }),
    });

  let response = await send(await oauthAccessToken());
  if (response.status === 401) response = await send(await oauthAccessToken(true));

  const text = await response.text();
  let body: Record<string, unknown> = {};
  try {
    body = JSON.parse(text) as Record<string, unknown>;
  } catch {
    // Not JSON; reported below.
  }
  if (!response.ok) {
    const message =
      typeof body.message === "string" ? body.message : text.slice(0, 300);
    throw new Error(`Could not create a key (${response.status}): ${message}`);
  }
  if (typeof body.key !== "string" || !body.key) {
    throw new Error("Could not create a key: the response had no key.");
  }
  return {
    key: body.key,
    note: typeof body.note === "string" ? body.note : note,
    manage_url:
      typeof body.manage_url === "string" ? body.manage_url : undefined,
  };
}

/** True when the file already defines SEARCH1API_KEY. */
export function envFileHasKey(content: string): boolean {
  return new RegExp(`^\\s*(export\\s+)?${ENV_VAR}\\s*=`, "m").test(content);
}

/**
 * In a git work tree, makes sure the env file is ignored, adding it to the
 * .gitignore next to it when it is not. Returns the .gitignore it changed.
 */
export function ensureGitIgnored(envPath: string): string | null {
  const dir = dirname(envPath);
  const inRepo = spawnSync("git", ["rev-parse", "--is-inside-work-tree"], {
    cwd: dir,
    encoding: "utf8",
  });
  if (inRepo.status !== 0 || inRepo.stdout.trim() !== "true") return null;
  const ignored = spawnSync("git", ["check-ignore", "-q", envPath], {
    cwd: dir,
  });
  if (ignored.status === 0) return null;
  const gitignore = resolve(dir, ".gitignore");
  const existing = existsSync(gitignore) ? readFileSync(gitignore, "utf8") : "";
  const prefix = existing && !existing.endsWith("\n") ? "\n" : "";
  appendFileSync(gitignore, `${prefix}${basename(envPath)}\n`);
  return gitignore;
}

/** Appends SEARCH1API_KEY=<key> to the env file, creating it (mode 600). */
export function writeEnvKey(envPath: string, key: string): void {
  if (!existsSync(envPath)) {
    writeFileSync(envPath, `${ENV_VAR}=${key}\n`, { mode: 0o600 });
    return;
  }
  const existing = readFileSync(envPath, "utf8");
  const prefix = existing && !existing.endsWith("\n") ? "\n" : "";
  appendFileSync(envPath, `${prefix}${ENV_VAR}=${key}\n`);
}

export function registerKeysCommand(program: Command): void {
  const keys = program
    .command("keys")
    .description("Manage API keys for code that needs SEARCH1API_KEY");

  keys
    .command("create")
    .description(
      "Create an API key from your `s1 login` sign-in (signing in never creates one)"
    )
    .option("--note <text>", "label shown on https://app.s1.dev/keys")
    .option(
      "--env [file]",
      `write ${ENV_VAR}=<key> to an env file (default .env) instead of printing the key`
    )
    .option("--json", "output raw JSON (includes the key)")
    .action(async (opts) => {
      const note = (opts.note?.trim() || defaultNote()).slice(0, 200);

      let envPath: string | undefined;
      if (opts.env !== undefined) {
        envPath = resolve(typeof opts.env === "string" ? opts.env : ".env");
        if (existsSync(envPath) && envFileHasKey(readFileSync(envPath, "utf8"))) {
          throw new Error(
            `${envPath} already sets ${ENV_VAR}. Remove that line first, or pass another file with --env <file>.`
          );
        }
        if (!existsSync(dirname(envPath))) {
          throw new Error(`Folder not found: ${dirname(envPath)}`);
        }
      }

      if (envPath) {
        // Before the key exists, so a key is never written somewhere git tracks.
        const changed = ensureGitIgnored(envPath);
        if (changed) {
          console.error(
            chalk.dim(`Added ${basename(envPath)} to ${changed} so the key is not committed.`)
          );
        }
      }

      const created = await createKey(note);

      if (envPath) {
        writeEnvKey(envPath, created.key);
        if (opts.json) {
          printJson({ env_file: envPath, variable: ENV_VAR, note: created.note });
          return;
        }
        console.log(
          `${chalk.green("✓")} Created an API key (${created.note}) and wrote ${ENV_VAR} to ${envPath}.`
        );
        console.log(
          chalk.dim(
            `The official SDKs read SEARCH1API_API_KEY; pass the key explicitly or set that name too. Manage keys at ${created.manage_url ?? "https://app.s1.dev/keys"}.`
          )
        );
        return;
      }

      if (opts.json) {
        printJson(created);
        return;
      }
      console.error(
        chalk.dim(
          `Created an API key (${created.note}). It is shown only once; keep it out of chat and git. Manage keys at ${created.manage_url ?? "https://app.s1.dev/keys"}.`
        )
      );
      console.log(created.key);
    });
}
