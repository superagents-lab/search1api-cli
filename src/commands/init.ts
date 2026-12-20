import chalk from "chalk";
import { Command } from "commander";
import { spawnSync, type SpawnSyncReturns } from "node:child_process";
import { getAccessCredential, validateCredential } from "../auth.js";
import { parseInteger, runLogin } from "./login.js";

export const PKG_NAME = "search1api-cli";
export const SKILLS_REPO = "superagents-lab/search1api-cli";
export const MCP_URL = "https://mcp.search1api.com/mcp";
export const MCP_SERVER_NAME = "search1api";

export interface InitOptions {
  install: boolean;
  skills: boolean;
  login: boolean;
  mcp: boolean;
  device: boolean;
  browser: boolean;
  timeout: string;
  dryRun: boolean;
}

interface InitContext {
  isBinary: boolean;
}

type StepResult = "done" | "skipped" | "failed";
type Runner = (args: string[]) => SpawnSyncReturns<string> | null;

/**
 * `s1 init`: everything a coding agent needs in one command. Installs the CLI
 * globally, adds the Search1API Agent Skill to the coding agents found on this
 * machine, and signs in. The hosted MCP server offers the same tools as the
 * skill and CLI, so it is added only with `--mcp`: both at once would give the
 * agent two copies of every tool.
 */
export function registerInitCommand(program: Command, context: InitContext): void {
  program
    .command("init")
    .description(
      "Set up Search1API for coding agents: install the CLI, add the agent skill, and sign in"
    )
    .option("--mcp", "also add the hosted MCP server to Claude Code and Codex")
    .option("--no-install", "don't install the CLI globally")
    .option("--no-skills", "don't add the agent skill")
    .option("--no-login", "don't sign in")
    .option("--device", "sign in with the short-code flow only (no local browser)")
    .option("--no-browser", "print the sign-in URL instead of opening a browser")
    .option("--timeout <seconds>", "sign-in wait timeout in seconds", "300")
    .option("--dry-run", "print the commands init would run, without running them")
    .action(async (opts: InitOptions) => {
      const failed = await runInit(opts, context);
      if (failed.length > 0) {
        console.log(chalk.yellow(`\nFinished with problems in: ${failed.join(", ")}.`));
        process.exitCode = 1;
      }
    });
}

export async function runInit(opts: InitOptions, { isBinary }: InitContext): Promise<string[]> {
  const failed: string[] = [];
  const timeoutSeconds = parseInteger(opts.timeout, "timeout");
  const run = (args: string[]) => runCommand(args, opts.dryRun);

  console.log(chalk.bold.blue("Search1API setup\n"));

  if (opts.install) {
    heading("Install the s1 CLI");
    if (isBinary) {
      skip("this s1 is a standalone binary; update it with `s1 update`");
    } else if (isGloballyInstalled()) {
      skip("s1 is already installed globally");
    } else if (record(installCli(run), "install", failed) === "failed") {
      console.log(chalk.dim(`  Run it yourself: npm install -g ${PKG_NAME}`));
    }
  }

  if (opts.skills) {
    heading("Add the Search1API Agent Skill");
    const result = record(installSkills(run), "skill", failed);
    if (result === "failed") {
      console.log(chalk.dim(`  Run it yourself: npx skills add ${SKILLS_REPO} --global`));
    }
  }

  if (opts.login) {
    heading("Sign in");
    if (opts.dryRun) {
      console.log(chalk.dim(`  would run: s1 login${opts.device ? " --device" : ""}`));
    } else if (await hasWorkingCredential()) {
      skip("already signed in");
    } else {
      try {
        await runLogin({
          device: opts.device,
          openBrowser: opts.browser,
          timeoutSeconds,
        });
      } catch (error) {
        failed.push("sign-in");
        console.log(chalk.red(`  ${error instanceof Error ? error.message : String(error)}`));
        console.log(chalk.dim("  Retry with: s1 login (or s1 login --device on a machine without a browser)"));
      }
    }
  }

  if (opts.mcp) {
    heading("Add the hosted MCP server");
    for (const step of addMcpServers(run)) {
      record(step.result, `MCP (${step.client})`, failed);
    }
  }

  printNextSteps(opts.mcp);
  return failed;
}

function heading(text: string): void {
  console.log(chalk.bold(`\n${text}`));
}

function skip(reason: string): void {
  console.log(chalk.dim(`  skipped: ${reason}`));
}

function record(result: StepResult, name: string, failed: string[]): StepResult {
  if (result === "failed") failed.push(name);
  return result;
}

/**
 * Runs a command with inherited output. On Windows npm, npx, claude and codex
 * are .cmd shims, which only start through a shell.
 */
function runCommand(args: string[], dryRun: boolean): SpawnSyncReturns<string> | null {
  if (dryRun) {
    console.log(chalk.dim(`  would run: ${args.join(" ")}`));
    return null;
  }
  console.log(chalk.dim(`  $ ${args.join(" ")}`));
  return spawnSync(args[0], args.slice(1), {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    env: cleanNpmEnv(process.env),
    shell: process.platform === "win32",
  });
}

function succeeded(result: SpawnSyncReturns<string> | null): boolean {
  return result === null || (result.status === 0 && !result.error);
}

function showFailure(result: SpawnSyncReturns<string> | null): void {
  if (!result) return;
  const detail = (result.error?.message ?? `${result.stderr}\n${result.stdout}`).trim();
  if (detail) {
    console.log(chalk.red(detail.split("\n").slice(-5).map((line) => `  ${line}`).join("\n")));
  }
}

function installCli(run: Runner): StepResult {
  const result = run(["npm", "install", "-g", PKG_NAME]);
  if (result === null) return "done";
  if (succeeded(result)) {
    console.log(chalk.green("  installed s1"));
    return "done";
  }
  showFailure(result);
  return "failed";
}

function installSkills(run: Runner): StepResult {
  const result = run(["npx", "-y", "skills", "add", SKILLS_REPO, "--global", "--yes"]);
  if (result === null) return "done";
  if (succeeded(result)) {
    console.log(chalk.green("  added the skill to the coding agents found on this machine"));
    return "done";
  }
  showFailure(result);
  return "failed";
}

/**
 * Adds the hosted MCP server to every supported coding agent on PATH. Sign-in
 * happens in the agent itself (OAuth), so no key is written to its config.
 */
export function addMcpServers(
  run: Runner,
  exists: (command: string) => boolean = commandExists
): Array<{ client: string; result: StepResult }> {
  const clients = [
    {
      client: "Claude Code",
      command: "claude",
      args: ["claude", "mcp", "add", "--transport", "http", "--scope", "user", MCP_SERVER_NAME, MCP_URL],
      signIn: "run /mcp in Claude Code and choose search1api to sign in",
    },
    {
      client: "Codex",
      command: "codex",
      args: ["codex", "mcp", "add", MCP_SERVER_NAME, "--url", MCP_URL],
      signIn: `run codex mcp login ${MCP_SERVER_NAME} to sign in`,
    },
  ];

  const steps: Array<{ client: string; result: StepResult }> = [];
  for (const client of clients) {
    if (!exists(client.command)) continue;
    const result = run(client.args);
    if (result === null) {
      steps.push({ client: client.client, result: "done" });
    } else if (succeeded(result)) {
      console.log(chalk.green(`  added to ${client.client}; ${client.signIn}`));
      steps.push({ client: client.client, result: "done" });
    } else if (/already exists/i.test(`${result?.stderr ?? ""}${result?.stdout ?? ""}`)) {
      console.log(chalk.dim(`  ${client.client} already has ${MCP_SERVER_NAME}`));
      steps.push({ client: client.client, result: "skipped" });
    } else {
      showFailure(result);
      steps.push({ client: client.client, result: "failed" });
    }
  }

  if (steps.length === 0) {
    console.log("  No Claude Code or Codex found. Add this URL wherever your agent adds an MCP server:");
    console.log(`  ${chalk.cyan(MCP_URL)} (streamable HTTP, OAuth sign-in)`);
  }
  return steps;
}

async function hasWorkingCredential(): Promise<boolean> {
  try {
    const credential = await getAccessCredential();
    await validateCredential(credential.token);
    return true;
  } catch {
    return false;
  }
}

export function commandExists(command: string): boolean {
  return findCommand(command) !== null;
}

function findCommand(command: string): string | null {
  const lookup = process.platform === "win32" ? "where" : "which";
  const result = spawnSync(lookup, [command], { encoding: "utf8", shell: process.platform === "win32" });
  if (result.status !== 0) return null;
  return result.stdout.split(/\r?\n/).find((line) => line.trim())?.trim() ?? null;
}

/**
 * True when `s1` on PATH is a real global install. Under `npx`, PATH also
 * holds npx's temporary package cache, which does not survive the run.
 */
export function isGloballyInstalled(find: (command: string) => string | null = findCommand): boolean {
  const path = find("s1");
  return path !== null && !/[\\/]_npx[\\/]/.test(path);
}

/**
 * npx injects npm_* variables that make a nested `npx` exit its parent after
 * the first call; start nested npm and npx from a clean environment.
 */
export function cleanNpmEnv(env: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  const cleaned: NodeJS.ProcessEnv = {};
  for (const [key, value] of Object.entries(env)) {
    if (/^npm_/i.test(key) || key === "INIT_CWD") continue;
    cleaned[key] = value;
  }
  return cleaned;
}

function printNextSteps(addedMcp: boolean): void {
  console.log(chalk.bold("\nNext"));
  console.log(`  Test it:       ${chalk.cyan('s1 search "best open source vector databases"')}`);
  if (!addedMcp) {
    console.log(`  Prefer MCP:    ${chalk.cyan("s1 init --mcp --no-install --no-skills --no-login")}`);
  }
  console.log(`  API key for your own code: ${chalk.cyan("https://app.s1.dev/keys")}`);
  console.log(`  All commands:  ${chalk.cyan("s1 --help")}`);
}
