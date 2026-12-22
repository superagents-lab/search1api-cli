# search1api-cli

Command-line interface for [Search1API](https://s1.dev) — web search, news, social media and e-commerce data, crawl, sitemap, trending, and turning a URL into an Agent Skill, from your terminal.

## Installation

### Quick install (no Node.js required)

```bash
curl -fsSL https://cli.search1api.com/install.sh | bash
```

This downloads a standalone binary and installs it as `s1`.

### Via npm

```bash
npm install -g search1api-cli
```

This installs two commands: `search1api` and `s1` (shorthand).

## Updating

```bash
s1 update
```

`s1 update` updates you in place using whichever method you installed with:

- **Binary install** — downloads the latest release for your platform and replaces the running binary (uses `sudo` automatically if needed).
- **npm install** — prints the `npm install -g search1api-cli` command to run.

`s1` also checks for new versions in the background and shows a notice when one is available.

## Setup

One command for coding agents (Claude Code, Codex, Cursor and others): it
installs `s1` globally, adds the Search1API Agent Skill to the agents found on
this machine, and signs you in.

```bash
npx -y search1api-cli init
```

Add `--mcp` to also register the hosted MCP server with Claude Code and Codex.
The skill and the MCP server offer the same tools, so pick one unless you need both.

Or sign in on its own. Authorize the CLI with OAuth 2.1 in your browser. The CLI dynamically registers
as a public client, uses Authorization Code with PKCE, and refreshes access
tokens automatically:

```bash
s1 login
```

Manual fallback:

```bash
s1 config set-key <your-api-key>
```

Or use an environment variable:

```bash
export SEARCH1API_KEY=<your-api-key>
```

## Commands

### search

Search the web with one engine at a time (Google by default).

```bash
s1 search "Claude AI"
s1 search "rust async" -n 5 -s google
s1 search "machine learning" --include arxiv.org github.com
s1 search "breaking news" -t day
s1 search "web framework" -c 3    # crawl top 3 results for full content
s1 search "kubernetes" -s bing -p 2    # second page of Bing results
```

| Option | Description | Default |
|--------|-------------|---------|
| `-n, --max-results <number>` | Number of results (1-50) | 10 |
| `-s, --service <service>` | Search engine | google |
| `-p, --page <number>` | Results page (`bing`, `bingcn`, `baidu`, `grokipedia`) | 1 |
| `-c, --crawl <number>` | Crawl N results for full content | 0 |
| `--include <sites...>` | Only include these sites | |
| `--exclude <sites...>` | Exclude these sites | |
| `-t, --time <range>` | Time range: `day`, `week`, `month`, `year` | |
| `--json` | Output raw JSON | |

Available search services: `google`, `bing`, `bingcn`, `duckduckgo`, `yahoo`, `yandex`, `x`, `reddit`, `github`, `youtube`, `arxiv`, `wechat`, `bilibili`, `imdb`, `wikipedia`, `grokipedia`

### ask

Describe what you need in plain language and let Search1API choose up to five
engines and a time window. It returns at most 10 relevant results with their
source engine and relevance score. Each completed request costs 5 credits.

```bash
s1 ask "What are developers saying about Bun 1.3 this month?"
s1 ask "recent papers on speculative decoding" --json
```

Use `search` when you already know which engine and keywords you want.

### maps

Find businesses and places on Google Maps. Each place shows its category,
rating, address, phone, website, open state, and Google Maps link. Each
completed page of up to 20 places costs 3 credits.

```bash
s1 maps "ramen in Shibuya"
s1 maps "coffee shops" --near 40.7455,-74.0083 --zoom 15 -n 5
s1 maps "coffee shops" --near 40.7455,-74.0083 --page 2 --json
```

| Option | Description |
|---|---|
| `-n, --max-results` | Places to return from the page (1-20); fewer places do not lower the price |
| `--near <lat,lng>` | Search around a point; required for page 2 and later |
| `--zoom` | Map zoom with `--near` (3-30, default 14) |
| `-p, --page` | Google Maps page (1-6); each page is billed separately |
| `--country` | Two-letter country code (default `us`) |
| `-l, --lang` | Result language such as `en`, `de`, `zh-CN` (default `en`) |

### news

Search for news articles.

```bash
s1 news "AI regulation"
s1 news "tech layoffs" -s hackernews -t day
```

| Option | Description | Default |
|--------|-------------|---------|
| `-n, --max-results <number>` | Number of results (1-50) | 10 |
| `-s, --service <service>` | News service | bing |
| `-c, --crawl <number>` | Crawl N results for full content | 0 |
| `--include <sites...>` | Only include these sites | |
| `--exclude <sites...>` | Exclude these sites | |
| `-t, --time <range>` | Time range: `day`, `week`, `month`, `year` | |
| `--json` | Output raw JSON | |

Available news services: `google`, `bing`, `duckduckgo`, `yahoo`, `hackernews`

### social

Social Media API: profiles, posts, comments, search results and video
transcripts from X, Instagram, Facebook, TikTok, YouTube and Reddit, as
structured data. Pick a platform and one of its endpoints, then say which
account, post or video you mean with `--handle`, `--url` or `--id`.

```bash
s1 social instagram profile --handle nasa
s1 social x user/posts --handle nasa
s1 social x post/replies --url https://x.com/jack/status/20
s1 social youtube video/transcript --url https://www.youtube.com/watch?v=dQw4w9WgXcQ
s1 social reddit search --query "mechanical keyboards" --sort top --time month
s1 social tiktok profile --handle nasa --json
```

Each call costs 1 credit, or 3 on Instagram. Errors and empty lists are free.

| Platform | Endpoint | Needs | Also takes |
|---|---|---|---|
| `x` | `search` | `--query` | `--sort` (`latest`, `top`), `--cursor` |
| `x` | `profile` | `--handle` or `--url` |  |
| `x` | `user/posts` | `--handle` or `--url` | `--cursor` |
| `x` | `post` | `--url` or `--id` |  |
| `x` | `post/replies` | `--url` or `--id` | `--cursor` |
| `x` | `post/thread` | `--url` or `--id` |  |
| `x` | `trends` |  | `--country`, `--woeid` |
| `instagram` | `search` | `--query` |  |
| `instagram` | `reels/search` | `--query` | `--cursor` |
| `instagram` | `profile` | `--handle` or `--url` |  |
| `instagram` | `user/posts` | `--handle` or `--url` | `--cursor` |
| `instagram` | `post` | `--url` or `--id` (shortcode) |  |
| `instagram` | `post/comments` | `--url` or `--id` (shortcode) |  |
| `facebook` | `profile` | `--url` or `--id` or `--handle` |  |
| `facebook` | `profile/posts` | `--url` or `--id` or `--handle` | `--cursor` |
| `tiktok` | `profile` | `--handle` or `--url` |  |
| `tiktok` | `video` | `--url` or `--id` | `--handle` |
| `youtube` | `search` | `--query` | `--time` (`day`, `week`, `month`, `year`) |
| `youtube` | `channel` | `--handle` or `--url` or `--id` |  |
| `youtube` | `video` | `--url` or `--id` |  |
| `youtube` | `video/transcript` | `--url` or `--id` | `--language` (default en) |
| `youtube` | `video/comments` | `--url` or `--id` | `--cursor` |
| `reddit` | `search` | `--query` | `--sort` (`relevance`, `hot`, `top`, `new`, `comments`), `--time` (`hour`, `day`, `week`, `month`, `year`, `all`), `--cursor` |
| `reddit` | `subreddit` | `--name` or `--url` | `--sort` (`hot`, `new`, `top`, `rising`), `--time` (`hour`, `day`, `week`, `month`, `year`, `all`), `--cursor` |
| `reddit` | `post` | `--url` |  |
| `reddit` | `post/comments` | `--url` | `--sort` (`best`, `top`, `new`, `controversial`, `old`, `qa`), `--cursor` |

`s1 social --help` lists the platforms and `s1 social <platform> --help` lists
that platform's endpoints with the options each one takes. A wrong platform,
endpoint or option is refused before any request is made.

| Option | Description |
|---|---|
| `--handle <handle>` | Account handle, with or without `@` |
| `--url <url>` | Public URL of the profile, post, video, channel or subreddit |
| `--id <id>` | ID of the post, video, channel or page (the shortcode on Instagram) |
| `--query <text>` | Search phrase |
| `--cursor <cursor>` | Next page: the cursor printed under the previous page |
| `--sort <order>` | Sort order; the values depend on the endpoint |
| `--time <range>` | Time window; the values depend on the endpoint |
| `--language <code>` | Transcript language (default `en`) |
| `--name <name>` | Subreddit name, with or without `r/` |
| `--json` | Output the raw API response |

A profile prints its name, bio and counts; a list prints one entry per post,
video or comment with its author, date, text and counts; a transcript prints
its text. Under a list, `Next page: --cursor <cursor>` shows what to add to the
same command for the next page. `--json` prints the whole response:
`{ success, platform, endpoint, data, pagination, credits_used, request_id }`,
with one object under `data.profile`, `data.post`, `data.video`, `data.channel`
or `data.transcript`, or a list under `data.items`.

- On Reddit, `--time` works with any `--sort` on `search` and with `--sort top`
  on `subreddit`; alone it means top. `post`
  returns the post with its top comments (`data.post` and `data.comments`);
  `post/comments` pages through all of them.
- On YouTube, pass a comment's `replies_cursor` as `--cursor` to read its
  replies. `search` returns one page.
- Instagram `post` returns no media URLs, and `post/comments` returns one page.
- Facebook `profile/posts` returns about 3 posts per page.

### ecommerce

E-commerce API: product search, product details, seller offers, reviews and
best sellers from Amazon, Walmart, eBay, Etsy, Flipkart, Myntra, Google
Shopping and Wayfair, as structured data with prices, ratings and review
counts.

```bash
s1 ecommerce amazon search --query "usb-c hub" --sort rating
s1 ecommerce amazon product --id B0CHX1W1XY --country de
s1 ecommerce amazon product/offers --url https://www.amazon.com/dp/B0CHX1W1XY
s1 ecommerce amazon bestsellers --category electronics --type new_releases
s1 ecommerce walmart product/reviews --url https://www.walmart.com/ip/123456789 --sort newest
s1 ecommerce google_shopping search --query "standing desk" --country gb --json
```

Each call costs 1 credit, or 2 for a Google Shopping search. Errors and empty
lists are free.

| Platform | Endpoint | Needs | Also takes |
|---|---|---|---|
| `amazon` | `search` | `--query` | `--country`, `--page` (1-20), `--sort` (`relevance`, `price_asc`, `price_desc`, `rating`, `newest`, `best_sellers`) |
| `amazon` | `search/suggestions` | `--query` |  |
| `amazon` | `product` | `--url` or `--id` (ASIN) | `--country` |
| `amazon` | `product/offers` | `--url` or `--id` (ASIN) | `--country` |
| `amazon` | `bestsellers` | `--category` or `--url` | `--country`, `--type` (`bestsellers`, `new_releases`, `movers_and_shakers`, `most_wished_for`, `most_gifted`), `--page` (1-2) |
| `walmart` | `search` | `--query` or `--url` | `--page` |
| `walmart` | `product` | `--url` or `--id` |  |
| `walmart` | `product/reviews` | `--url` or `--id` | `--page`, `--sort` (`relevance`, `newest`) |
| `ebay` | `search` | `--query` or `--url` | `--page`, `--country` |
| `ebay` | `product` | `--url` or `--id` | `--country` |
| `etsy` | `search` | `--query` | `--page` |
| `etsy` | `product` | `--url` or `--id` |  |
| `flipkart` | `search` | `--query` or `--url` | `--page` |
| `flipkart` | `product` | `--url` |  |
| `myntra` | `search` | `--query` or `--url` |  |
| `myntra` | `product` | `--url` |  |
| `google_shopping` | `search` | `--query` | `--country`, `--language`, `--page` |
| `wayfair` | `product` | `--url` |  |

`s1 ecommerce --help` lists the platforms and `s1 ecommerce <platform> --help`
lists that platform's endpoints with the options each one takes.

| Option | Description |
|---|---|
| `--url <url>` | URL of the product, search results page or best-seller list |
| `--id <id>` | Product ID (the ASIN on Amazon) |
| `--query <text>` | Search phrase |
| `--country <code>` | Two-letter country of the marketplace (default `us`) |
| `--page <number>` | Results page, starting at 1 |
| `--sort <order>` | Sort order; the values depend on the endpoint |
| `--category <id>` | Amazon best sellers: department or category, e.g. `electronics` |
| `--type <list>` | Amazon best sellers: which list |
| `--language <code>` | Result language, e.g. `en` |
| `--cursor <cursor>` | Same as `--page` |
| `--json` | Output the raw API response |

A search prints one product per entry with its price, rating, review count and
URL, then `Next page: --page <n>` when there is another page. A product prints
its price, rating, availability, brand, seller, features and specifications.
`--json` prints the whole response, with the product under `data.product` or
the list under `data.items`.

- Amazon `--country`: `us`, `gb` (or `uk`), `ca`, `de`, `fr`, `it`, `es`, `nl`,
  `be`, `se`, `pl`, `tr`, `jp`, `in`, `au`, `mx`, `br`, `ae`, `sa`, `eg`.
  `search/suggestions` covers the US marketplace only. `bestsellers` takes
  `--category` as a department (`electronics`), a node id, or
  `department/node`, or the `--url` of a ranking page; the subcategories in its
  answer carry these ids. `product` carries `top_reviews` when the product
  page shows them.
- eBay `--country`: `us`, `uk`, `de`, `fr`, `it`, `es`, `au`, `ca`, `ie`, `at`,
  `ch`, `nl`, `be`, `pl`, `hk`, `sg`, `my`, `ph`.
- Walmart covers the US store. Myntra `search` returns one page.

### crawl

Extract content from a URL.

```bash
s1 crawl https://example.com/article
s1 crawl https://example.com/pricing --highlights "team plan price"
s1 crawl https://example.com/blog/launch --summary
```

`--highlights <query>` (`-q`) returns only the passages of the page that answer
the query, copied verbatim, instead of the whole page; add `--include-content`
to get both. Highlights add 2 credits per page, charged only when returned.

`--summary [prompt]` (`-s`) returns a short summary of the page instead of the
whole page: without a prompt, an overview sentence and up to 6 key points; with
one, it follows your prompt (`s1 crawl <url> -s "three bullets on pricing"`).
A summary adds 2 credits per page, charged only when returned.

### deepcrawl

Crawl a whole site, or one section of it, in a single task and get every page
as Markdown. Each task costs 20 credits, however many pages it crawls. The
command starts the task, waits for it (usually 10-20 seconds for 20 pages,
longer for big sites), then lists each page with its title, URL and length.

```bash
s1 deepcrawl https://hono.dev/docs/ -n 20 --include /docs --exclude /docs/changelog
s1 deepcrawl https://example.com --type all -o pages.json   # save every page's Markdown
s1 deepcrawl https://example.com --format zip -o site.zip   # one Markdown file per page
s1 deepcrawl https://example.com --no-wait                  # print the task id and exit
s1 deepcrawl status <taskId>                                # check it later (free)
s1 deepcrawl status <taskId> -o pages.json --json
```

| Option | Description | Default |
|---|---|---|
| `--type <type>` | `sitemap` reads the site's sitemap.xml; `all` follows the links on the page | `sitemap` |
| `-n, --max-pages <number>` | Pages to crawl (1-1000), taken after the path rules in discovery order | 1000 |
| `--include <path>` | Only crawl URL paths matching this rule; repeat for more (up to 20) | |
| `--exclude <path>` | Skip URL paths matching this rule; repeat for more (up to 20); wins over `--include` | |
| `--format <format>` | `json` returns the pages inline; `zip` packs them as Markdown files behind a download URL | `json` |
| `--no-wait` | Start the task, print its id and exit | |
| `--timeout <seconds>` | How long to wait for the result; the task keeps running after that | 300 |
| `-o, --output <file>` | Save the result: `{ pages, failed }` as JSON, or the ZIP | |
| `--json` | Output the raw status response | |

Path rules match the URL path. A rule without `*` is a prefix on segment
boundaries: `/docs` matches `/docs` and `/docs/api`, not `/docsearch`. A rule
with `*` must match the whole path, and `*` also matches `/`, e.g. `/blog/*`.

`s1 deepcrawl status <taskId>` takes `-o` and `--json` too. When a large JSON
result is not returned inline, `-o` downloads it from the result URL.

### screenshot

Screenshot a web page, or turn an X (Twitter) post link into a clean image of
the post. Pages are captured in a real browser; X post links are drawn as a
post card with the author, text, photos, quoted post and counts. The image is
saved to a file. Each image costs 2 credits.

```bash
s1 screenshot https://example.com --full-page
s1 screenshot https://x.com/jack/status/20 --background ocean
s1 screenshot https://x.com/jack/status/20 --dark --no-metrics -o tweet.png
```

| Option | Description |
|---|---|
| `-o, --output` | Where to save the image (default `screenshot-<host>.<ext>` or `tweet-<id>.<ext>`) |
| `-f, --format` | `png`, `jpeg` or `webp` (default `png`) |
| `--quality` | 1-100, with `jpeg` or `webp` |
| `--full-page` | Capture the whole scrollable page |
| `--selector` | Capture one element (CSS selector) instead of the screen |
| `--width`, `--height` | Browser window size (default 1440 x 900) |
| `--dark` | Dark color scheme for the page, or a dark post card |
| `--background` | X posts: `none`, `light`, `dark`, `sunset`, `ocean`, `forest`, `candy` |
| `--no-metrics` | X posts: hide reply, repost, like and view counts |
| `--card-width`, `--scale` | X posts: card width (300-1000) and pixel density (1-3) |
| `--browser` | X posts: capture x.com in the browser instead of drawing a card |
| `--json` | Print the saved file, size and request id as JSON |

The SDK exports the same call: `screenshot(url, options)` returns the image
bytes and content type.

### sitemap

Get related links from a website.

```bash
s1 sitemap https://example.com
```

### learn

Turn a URL into an installable Agent Skill directory.

```bash
s1 learn https://example.com/guide --name example-setup       # one page
s1 learn https://example.com/docs --site --discover           # what would be learned, crawls nothing
s1 learn https://example.com/docs --site --name example-api   # crawl and stage
s1 learn https://example.com/docs --site --exclude /docs/cloud --name example-api
s1 learn --from <staged dir> --install project                # install, no crawl
s1 learn --from <staged dir> --install global --name better-name   # install under a new name
s1 learn --refresh ~/.agents/skills/example-api                # relearn, same source and scope
s1 learn --validate ~/.agents/skills/example-api              # static checks, exit 1 on errors
```

```
<name>/
  SKILL.md                 # routing layer: when to use, what is in references/
  references/*.md          # page content with title/url frontmatter
  references/sources.json  # source URLs, hashes, and any pages that failed
```

| Option | Description | Default |
|---|---|---|
| `--name <name>` | **Required.** You choose it; the CLI never derives one | |
| `--site` | Learn everything under the URL's path, not just that page | off |
| `--discover` | With `--site`: print the section breakdown and stop | off |
| `--exclude <paths...>` | Path prefixes to leave out | |
| `--max-pages <N>` | Safety valve, not a knob to tune | 500 |
| `--out <dir>` | Where to write the directory | staging dir under the cache |
| `--from <dir>` | Install an already-learned directory instead of crawling | |
| `--refresh <dir>` | Relearn using the source, mode and `--exclude` it recorded | |
| `--validate <dir>` | Report problems in a learned directory | |
| `--install <scope>` | `global` (`~/.agents/skills/`) or `project` (`./.agents/skills/`) | not installed |
| `--json` | Output raw JSON | |

`--site` reads the site's published sitemap in one call and keeps what lives
under the URL you pointed at — the docs root gets everything, `/docs/api` gets
just that section — so the page count comes from the site rather than from a
budget you have to guess. `--discover` shows that breakdown first.

One run produces one skill, and one bundle per documentation set is the default.
Point at a single section only when that section is plainly its own job; before
crawling you only have URLs, and grouping pages by their slugs guesses wrong on
the pages that matter.

Nothing is installed unless `--install` is passed, and a directory `s1 learn`
did not create is never overwritten. Relearning the same URL rewrites
`references/`, reports what changed, and keeps a `SKILL.md` you have edited.

Installing writes the skill to the store (`~/.agents/skills/<name>`) **and links
it into the agent directories that already exist beside it** — `.claude/skills`,
`.cursor/skills`, `.codex/skills` — because agents read their own directory, not
the store. The output names every link it made, and says so when it found none:

```
$ s1 learn --from ~/.cache/search1api/learn/example-api --install global
example-api installed to /Users/you/.agents/skills/example-api
Linked into /Users/you/.claude/skills/example-api, /Users/you/.codex/skills/example-api
```

It never creates a directory for a tool you have not set up, and never replaces
an entry that is already there.

**A freshly learned skill is not usable yet.** `s1 learn` writes a placeholder
description, and an agent will not select a skill that still carries it — the
command says so when it finishes, and `--validate` fails with a non-zero exit:

```
$ s1 learn --validate ~/.agents/skills/example-api
error  SKILL.md still has the generated description, so this skill will not trigger.
```

Rewrite the description to name the topics the skill answers, and turn the
generated page list into a routing table, before calling it done.

`--name` on install renames the folder, the frontmatter and `sources.json`
together, so you can learn under a working name and settle on the real one after
reading what the pages actually contain.

`--exclude` drops whole path prefixes, but a section is not automatically one
thing: umami's `/docs/guides` holds 21 hosting guides and 11 core how-tos.
Point `--discover` at a section before excluding it.

Page content is written straight to disk. The command prints a summary, and
`--json` lists only `file`, `url`, and `title` per page — so learning a large
site does not push its text through the agent that ran it.

### trending

Get trending topics from popular platforms.

```bash
s1 trending github
s1 trending hackernews -n 20
s1 trending x --country us
```

Available services: `github`, `hackernews`, `x` (X trending topics; `--country` takes a two-letter code, `--woeid` a country or city WOEID, worldwide when neither is given)

### balance

Check your remaining API credits.

```bash
s1 balance
```

### feedback

Report a wrong result, an error you could not resolve, or a missing capability to the Search1API team. Agents can use it too. When you are logged in, the report is linked to your account, with its email, so the team can follow up.

```bash
s1 feedback --outcome worked_around "bingcn returned no results for a Chinese query"
s1 feedback --outcome blocked --category feature_request --intent "monitor a site" "Need a webhook when a page changes"
echo "details..." | s1 feedback --outcome friction -
```

| Option | Description |
|--------|-------------|
| `-o, --outcome <outcome>` | Required. How your task ended: `blocked` (could not finish), `worked_around` (finished another way), `friction` (finished after retries or guessing) |
| `-c, --category <category>` | `bug`, `feature_request`, `docs`, or `other` |
| `-i, --intent <text>` | What you were trying to do |
| `-e, --expected <text>` | What you expected to happen |
| `-a, --actual <text>` | What happened instead: the commands you ran and the error text |
| `-s, --suggestion <text>` | What would have helped |
| `-t, --tool <command>` | The s1 command that had the problem |
| `-r, --request-id <id>` | Request id of the call that had the problem |
| `-m, --model <name>` | Your model name, if you are an AI agent |
| `--json` | Print the receipt as JSON |

Do not include credentials or private data in the message.

### init

Set up Search1API for coding agents in one step: install the CLI globally,
add the Agent Skill (`npx skills add superagents-lab/search1api-cli --global`),
and sign in. Steps that are already done are skipped.

```bash
npx -y search1api-cli init
s1 init --device        # sign in with the short code (no browser on this machine)
s1 init --mcp           # also add https://mcp.search1api.com/mcp to Claude Code and Codex
s1 init --dry-run       # print what it would run
```

| Option | Description |
| --- | --- |
| `--mcp` | Also add the hosted MCP server to Claude Code (user scope) and Codex; sign in there with `/mcp` or `codex mcp login search1api` |
| `--no-install` | Don't install the CLI globally |
| `--no-skills` | Don't add the agent skill |
| `--no-login` | Don't sign in |
| `--device` | Sign in with the short-code flow only |
| `--no-browser` | Print the sign-in URL instead of opening a browser |
| `--timeout <seconds>` | Sign-in wait timeout (default 300) |
| `--dry-run` | Print the commands without running them |

### login

Sign in with OAuth. `s1 login` opens your browser and, at the same time,
prints a URL and short code for signing in from another device. Whichever you
finish first is used, so the same command works on your laptop and over SSH,
on servers and in containers.

```bash
s1 login
s1 login --no-browser   # don't open a browser; print both URLs
s1 login --device       # only the short-code flow
```

### keys

Create an API key for code that needs `SEARCH1API_KEY`, from your `s1 login`
sign-in. Signing in never creates a key by itself; this command does, when you
ask. It needs an OAuth sign-in (an API key cannot create keys).

```bash
s1 keys create                 # print the new key once
s1 keys create --env           # write SEARCH1API_KEY=<key> to ./.env, don't print it
s1 keys create --env .env.local --note "billing worker"
```

With `--env`, the file must not already set `SEARCH1API_KEY`, and inside a git
repository the file is added to `.gitignore` if it is not ignored yet. The key
is labelled `s1 CLI · <host> · <date>` (or `--note`) on
[app.s1.dev/keys](https://app.s1.dev/keys), where you can rename or delete it.

### config

Manage CLI configuration.

```bash
s1 config set-key <key>   # Save API key manually
s1 config show            # Show current config
s1 config clear           # Remove saved OAuth tokens and API keys
```

### update

Update `s1` to the latest version. See [Updating](#updating).

```bash
s1 update
s1 update --force   # reinstall even if already on the latest version
```

## SDK

Plugin and integration packages can reuse the CLI's authentication, OAuth
refresh, request handling, and typed Search1API methods instead of maintaining
a second client:

```ts
import { ask, search, crawl, social, ecommerce } from "search1api-cli/sdk";

const results = await search("OpenCode plugins", {
  maxResults: 5,
  searchService: "github",
});

const page = await crawl("https://example.com");
const answer = await ask("What changed in the latest OpenCode release?");
const posts = await social("x", "user/posts", { handle: "nasa" });
const product = await ecommerce("amazon", "product", { id: "B0CHX1W1XY" });
```

`social(platform, endpoint, params)` and `ecommerce(platform, endpoint, params)`
take the same platforms, endpoints and params as the commands, check them
before sending, and return the response shown by `--json`. A failed call throws
a `VerticalApiError` with the HTTP `status` and, for the endpoint's own errors,
a `type` (`invalid_params`, `not_found`, `unknown_endpoint`,
`upstream_unavailable`). `VERTICALS_CATALOG` holds the full list.

The SDK uses `SEARCH1API_KEY`, the shared `s1 login` OAuth session, or the
optional per-call `apiKey`. Every method also accepts an `AbortSignal` so host
applications can cancel tool calls.

## Agent skill and plugins

This repo is the distribution point for the Search1API Agent Skill, which
drives the `s1` CLI. The Claude and Codex plugins, OpenCode, OpenClaw, and Grok
Build plugins reuse the same Search1API SDK, hosted MCP server, and research
workflow from their own repositories.

Once installed, you can ask the host agent things like:
- "search for the latest AI news"
- "what does this link say? https://example.com"
- "what's trending on GitHub?"
- "how many followers does @nasa have on Instagram?"
- "compare the price of this Amazon product with Walmart"
- "research quantum computing thoroughly"
- "learn these docs so you can use them later"

### Agent Skill

Install the standalone skill:

```bash
npx skills add superagents-lab/search1api-cli
```

### Claude

Search1API is listed in the Claude directory as a connector:
[claude.ai/directory/connectors/search1api](https://claude.ai/directory/connectors/search1api).
Add it from **Customize > Connectors** in claude.ai; it also works in Claude
Code. The Claude plugin, which pairs the connector with a research skill, is
maintained in
[`search1api-mcp/claude-plugin`](https://github.com/superagents-lab/search1api-mcp/tree/main/claude-plugin).

To use the `s1` CLI from Claude Code instead, install the standalone skill with
`npx skills add superagents-lab/search1api-cli`.

### Codex

The Codex plugin pairs the hosted MCP server with a research skill and is
maintained in
[`search1api-mcp/codex-plugin`](https://github.com/superagents-lab/search1api-mcp/tree/main/codex-plugin):

```bash
codex plugin marketplace add superagents-lab/search1api-mcp
codex plugin add search1api@superagents-lab
```

To use the `s1` CLI from Codex instead, install the standalone skill with
`npx skills add superagents-lab/search1api-cli`.

### Grok Build

Install the dedicated
[`grok-search1api`](https://github.com/superagents-lab/grok-search1api)
plugin directly from GitHub:

```bash
agent plugin install superagents-lab/grok-search1api --trust
```

The same repository can also be added as a custom Grok marketplace:

```bash
agent plugin marketplace add superagents-lab/grok-search1api
```

### OpenCode and OpenClaw

Install the dedicated OpenCode plugin from npm:

```bash
opencode plugin opencode-search1api
```

Install the dedicated OpenClaw plugin from ClawHub:

```bash
openclaw plugins install clawhub:@fatwang2/openclaw-search1api
```

See the source repositories for platform-specific configuration and release
details:

- [`opencode-search1api`](https://github.com/superagents-lab/opencode-search1api)
- [`openclaw-search1api`](https://github.com/superagents-lab/openclaw-search1api)
- [`grok-search1api`](https://github.com/superagents-lab/grok-search1api)

### MCP

The hosted MCP server and its directory listings live in
[`search1api-mcp`](https://github.com/superagents-lab/search1api-mcp). It is
also published as
[`io.github.superagents-lab/search1api`](https://registry.modelcontextprotocol.io/v0.1/servers?search=io.github.superagents-lab%2Fsearch1api)
in the official MCP Registry.

## JSON Output

All commands support `--json` flag to output raw JSON, useful for piping and scripting:

```bash
s1 search "test" --json | jq '.results[0].title'
s1 balance --json
```

## License

MIT
