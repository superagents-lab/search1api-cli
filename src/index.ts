#!/usr/bin/env node

import updateNotifier from "update-notifier";
import chalk from "chalk";
import { Command } from "commander";
import { feedbackHint } from "agentback/cli";
import { registerSearchCommand } from "./commands/search.js";
import { setClientVersion } from "./client.js";

declare const __PKG_VERSION__: string | undefined;
declare const __PKG_NAME__: string | undefined;

let pkg: { name: string; version: string };
const isBinary = typeof __PKG_VERSION__ !== "undefined";
if (isBinary) {
  pkg = { name: __PKG_NAME__!, version: __PKG_VERSION__! };
} else {
  const { createRequire } = await import("node:module");
  const require = createRequire(import.meta.url);
  pkg = require("../package.json");
}
setClientVersion(pkg.version);
const notifier = updateNotifier({ pkg });
if (isBinary && notifier.update) {
  notifier.notify({
    message:
      `Update available ${chalk.dim(notifier.update.current)} → ` +
      `${chalk.green(notifier.update.latest)}\n` +
      `Run ${chalk.cyan("s1 update")} to update`,
  });
} else {
  notifier.notify();
}
import { registerNewsCommand } from "./commands/news.js";
import { registerAskCommand } from "./commands/ask.js";
import { registerMapsCommand } from "./commands/maps.js";
import { registerCrawlCommand } from "./commands/crawl.js";
import { registerDeepcrawlCommand } from "./commands/deepcrawl.js";
import { registerScreenshotCommand } from "./commands/screenshot.js";
import { registerEcommerceCommand, registerSocialCommand } from "./commands/verticals.js";
import { registerSitemapCommand } from "./commands/sitemap.js";
import { registerLearnCommand } from "./commands/learn.js";
import { registerTrendingCommand } from "./commands/trending.js";
import { registerConfigCommand } from "./commands/config.js";
import { registerUsageCommand } from "./commands/usage.js";
import { registerLoginCommand } from "./commands/login.js";
import { registerUpdateCommand } from "./commands/update.js";
import { registerFeedbackCommand } from "./commands/feedback.js";
import { registerInitCommand } from "./commands/init.js";
import { registerKeysCommand } from "./commands/keys.js";

const program = new Command();

program
  .name("search1api")
  .description("CLI for Search1API - search, ask, maps, news, social, ecommerce, crawl, deepcrawl, screenshot, sitemap, learn & trending")
  .version(pkg.version)
  // Options after a subcommand belong to it, so `s1 deepcrawl status <id> --json`
  // reaches `status` rather than `deepcrawl`.
  .enablePositionalOptions();

registerSearchCommand(program);
registerNewsCommand(program);
registerAskCommand(program);
registerMapsCommand(program);
registerSocialCommand(program);
registerEcommerceCommand(program);
registerCrawlCommand(program);
registerDeepcrawlCommand(program);
registerScreenshotCommand(program);
registerSitemapCommand(program);
registerLearnCommand(program);
registerTrendingCommand(program);
registerUsageCommand(program);
registerInitCommand(program, { isBinary });
registerLoginCommand(program);
registerKeysCommand(program);
registerConfigCommand(program);
registerUpdateCommand(program, { pkg, isBinary });
registerFeedbackCommand(program);

if (process.argv.length <= 2) {
  console.log(`
  ${chalk.bold.blue("Search1API CLI")} ${chalk.dim(`v${pkg.version}`)}
  ${chalk.dim("The universal search tool for your terminal.")}

  ${chalk.bold("Quick start:")}
    ${chalk.blue("s1 search")} ${chalk.dim('"your query"')}              Search the web
    ${chalk.blue("s1 ask")} ${chalk.dim('"your question"')}              Let Search1API pick the sources
    ${chalk.blue("s1 maps")} ${chalk.dim('"coffee shops"')}              Find places on Google Maps
    ${chalk.blue("s1 news")} ${chalk.dim('"your query"')}                Search for news
    ${chalk.blue("s1 social")} ${chalk.dim("<platform> <endpoint>")}     Profiles, posts, comments and transcripts
    ${chalk.blue("s1 ecommerce")} ${chalk.dim("<platform> <endpoint>")}  Product search, details, offers and reviews
    ${chalk.blue("s1 crawl")} ${chalk.dim("<url>")}                      Extract content from a URL
    ${chalk.blue("s1 deepcrawl")} ${chalk.dim("<url>")}                  Crawl a whole site into Markdown pages
    ${chalk.blue("s1 screenshot")} ${chalk.dim("<url>")}                 Screenshot a page, or an X post as an image
    ${chalk.blue("s1 learn")} ${chalk.dim("<url>")}                      Turn a URL into an Agent Skill
    ${chalk.blue("s1 trending")} ${chalk.dim("<service>")}               Trending on GitHub / HackerNews / X
    ${chalk.blue("s1 balance")}                          Check remaining credits
    ${chalk.blue("s1 feedback")} ${chalk.dim('"message"')}               Report a problem to the Search1API team

  ${chalk.bold("Setup:")}
    ${chalk.blue("s1 init")}                             Install the CLI and agent skill, then sign in
    ${chalk.blue("s1 login")}                            Authorize with OAuth in your browser
    ${chalk.blue("s1 keys create")} ${chalk.dim("--env")}                Create an API key into .env (after login)
    ${chalk.blue("s1 config set-key")} ${chalk.dim("<key>")}             Set your API key manually
    ${chalk.blue("s1 --help")}                           See all options

  ${chalk.dim("Get your API key at")} ${chalk.blue("https://s1.dev")}
`);
} else {
  program.parseAsync().catch((err: Error) => {
    console.error(`Error: ${err.message}`);
    // Agents read stderr; point them at `s1 feedback` for problems worth reporting.
    if (program.args[0] !== "feedback") console.error(feedbackHint("s1"));
    process.exit(1);
  });
}
