# Changelog

## 2.11.1 - 2026-12-22

`s1 social reddit search` takes `--time` with any `--sort`, not only `top`.

`s1 social instagram search --query <name>` finds accounts by name or username, and `s1 social instagram reels/search --query <phrase>` finds reels by keyword (`--cursor` for the next page). 3 credits per call, like every Instagram endpoint.

## 2.11.0 - 2026-12-20

New `s1 init` sets up Search1API for coding agents in one command (`npx -y search1api-cli init`): it installs `s1` globally, adds the Search1API Agent Skill to the coding agents found on the machine, and signs in (browser and short code, as `s1 login`). Steps already done are skipped. `--mcp` also registers the hosted MCP server with Claude Code and Codex; it is off by default because the skill and the MCP server offer the same tools. `--device`, `--no-install`, `--no-skills`, `--no-login` and `--dry-run` adjust the steps.

New `s1 keys create` creates an API key from your `s1 login` sign-in, for code that needs `SEARCH1API_KEY`; signing in still never creates one by itself. It prints the key once, or with `--env [file]` writes `SEARCH1API_KEY=<key>` to `.env` (adding it to `.gitignore` in a git repository) without printing it. `--note` labels the key on app.s1.dev/keys.

## 2.10.0 - 2026-12-15

`s1 crawl <url> --summary [prompt]` (`-s`) prints a short summary of the page instead of the whole page: without a prompt, an overview sentence and up to 6 key points; with one, it follows the prompt. `--include-content` returns the page as well. 2 extra credits per page, charged only when a summary is returned. The SDK's `crawl` and `crawlBatch` take `summary: { prompt, includeContent }`.

## 2.9.0 - 2026-12-11

New `s1 social <platform> <endpoint>` and `s1 ecommerce <platform> <endpoint>` commands for the Social Media API and the E-commerce API. `s1 social` returns profiles, posts, replies and comments, search results and video transcripts from X, Instagram, Facebook, TikTok, YouTube and Reddit (`s1 social instagram profile --handle nasa`, `s1 social youtube video/transcript --url <video>`); `s1 ecommerce` returns product search, product details, seller offers, reviews and best sellers from Amazon, Walmart, eBay, Etsy, Flipkart, Myntra, Google Shopping and Wayfair (`s1 ecommerce amazon search --query "usb-c hub"`). Options name what to look up (`--handle`, `--url`, `--id`, `--query`) and how (`--sort`, `--time`, `--country`, `--page`, `--cursor`, ...). `s1 social --help` lists the platforms, `s1 social <platform> --help` lists that platform's endpoints and their options, and a wrong platform, endpoint or option is refused before any request. Profiles, post and product lists, products, offers, reviews and transcripts print in a readable form with the option for the next page; `--json` prints the raw response. 1 credit per call, 3 on Instagram, 2 for a Google Shopping search; errors and empty lists are free. The SDK adds `social()`, `ecommerce()`, `VERTICALS_CATALOG` and `VerticalApiError`. The agent skill routes social account, post, comment and transcript requests and product and price lookups to the new commands.

## 2.8.0 - 2026-12-10

`s1 crawl <url> --highlights <query>` (`-q`) prints only the passages of the page that answer the query, copied verbatim and in page order, instead of the whole page; `--include-content` returns both. 2 extra credits per page, charged only when highlights are returned. The SDK's `crawl` and `crawlBatch` take `highlights: { query, includeContent }`.

## 2.7.0 - 2026-12-04

New `s1 screenshot <url>` command (2 credits per image). A web page is captured in a real browser (`--full-page`, `--selector`, `--width`/`--height`, `--dark`); an X (Twitter) post link is drawn as a post card with the author, text, photos, quoted post and counts, styled with `--background`, `--no-metrics`, `--card-width` and `--scale`. The image is saved to `-o <file>` or a default name (`screenshot-<host>.<ext>`, `tweet-<id>.<ext>`); `--json` prints the file, size and request id. The SDK adds `screenshot(url, options)`, returning the image bytes, content type and request id.

## 2.6.0 - 2026-11-26

`s1 feedback` reports carry your account's email next to the signed account, read from the gateway's `GET /feedback/identity`, so the Search1API team can reply. Updates the Agentback SDK to 0.7.0: `s1 feedback` now requires `-o/--outcome blocked|worked_around|friction` (how your task ended) and accepts `-e/--expected`, `-a/--actual`, `-s/--suggestion` and `-t/--tool`. The hint printed under a failed command shows the new form.

## 2.5.0 - 2026-11-26

`s1` names itself to Search1API in `X-Search1API-Client: cli/<version>`, and the coding agent running it (from `AI_AGENT`, or markers such as `CLAUDECODE`, `CODEX_SANDBOX`, `GEMINI_CLI`) in `X-Search1API-Client-App`, so API analytics can tell CLI and agent-skill traffic apart. Analytics only; it does not affect billing or auth. Importing the package as a library sends neither header.

## 2.4.0 - 2026-11-24

`s1 login` now works when the browser is on another device (SSH, servers, containers). It opens your browser as before and also prints a URL and short code; approve the code in a browser on any device and the CLI receives the tokens (OAuth 2.0 Device Authorization Grant). Whichever finishes first is used. `s1 login --device` uses only the short-code flow.

## 2.3.0 - 2026-11-05

Adds `s1 deepcrawl <url>` and `deepcrawl()` / `deepcrawlStatus()` SDK helpers for `POST /deepcrawl` and `GET /deepcrawl/status/{taskId}`: crawl a whole site or section in one task and get every page as Markdown. The command starts the task, waits for it (`--timeout`, default 300 s, polling every 2 s), then prints the stats, one line per page, failed URLs and the result URL. Options: `--type sitemap|all`, `-n/--max-pages` (1-1000), repeatable `--include`/`--exclude` path rules (up to 20 each), `--format json|zip` (the CLI defaults to `json`), `-o/--output` (pages JSON or the ZIP), `--no-wait`, `--json`. `s1 deepcrawl status <taskId>` checks a task for free. 20 credits per task, any page count. Options after a subcommand now belong to that subcommand, so a global `-V` must come before it. The agent skill routes "crawl this whole site" requests to it.

## 2.2.0 - 2026-11-03

Adds `s1 maps "<query>"` and a `maps()` SDK helper for `POST /maps`: one Google Maps page of up to 20 places with category, rating, address, phone, website, open state and Maps link. Options: `-n/--max-results`, `--near <lat,lng>`, `--zoom`, `-p/--page` (page 2+ needs `--near`), `--country`, `-l/--lang`, `--json`. 3 credits per completed page. The agent skill routes "where is / nearby / list of businesses" requests to it.

## 2.1.2 - 2026-10-29

When a command fails, `s1` prints a one-line hint under the error pointing to `s1 feedback`, so agents know they can report the problem. Updates the Agentback SDK to 0.3.0. No other behavior changes.

## 2.1.1 - 2026-10-27

`s1 login` adds `utm_source=search1api-cli` to the browser authorization URL, so Search1API can tell sign-ups that start from the CLI. No other behavior changes.

## 2.1.0 - 2026-10-26

Add `s1 feedback` to report wrong results, errors and missing capabilities to the Search1API team, built on the public Agentback SDK. Supports `--category`, `--intent`, `--request-id`, `--model`, `--json` and `-` for stdin. When logged in, the report carries the signed account.

## 2.0.0 - 2026-10-12

Fix repeated browser OAuth login on Node 18 by closing callback connections before the temporary server port is reused. Add PR CI for Node 18 and 22.

Breaking: search/news engine-specific fields move from each result's top level to optional `metadata` (`kind`, `stars`, `language`, `num_comments`, `points`, `story_url`). Read e.g. `result.metadata.stars` instead of `result.stars`. `published_date` stays at the top level. No legacy field aliases.
