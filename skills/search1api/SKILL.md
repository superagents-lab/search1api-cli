---
name: search1api
description: >
  Live web search, agentic search, Google Maps place search, social media data (profiles, posts, comments, video transcripts on X, Instagram, Facebook, TikTok, YouTube, Reddit), e-commerce product data (search, prices, offers, reviews, best sellers on Amazon, Walmart, eBay, Etsy and other stores), page retrieval, whole-site crawling, news, sitemap discovery, trending topics, and turning a URL into a reusable Agent Skill — all through the Search1API CLI (`s1`). Use this skill whenever the user wants to search the web, look something up, research a topic, read or summarize a URL, pull every page of a site or docs section, check current news, find businesses or places on a map, look at a social account, post, comment thread or video transcript, look up or compare products and prices, explore a site's links, see trending topics, check API balance, or teach an agent a URL so it can be used later. Trigger on phrases like "search for", "look up", "find out about", "what's happening with", "any news on", "coffee shops near", "restaurants in", "what did @someone post", "how many followers", "comments on this post", "transcript of this video", "what are people saying on r/", "price of this on Amazon", "find this product", "reviews of this product", "best sellers in", "what does this link say", "read this page", "summarize this URL", "crawl this whole site", "get all the pages under /docs", "trending on GitHub", "what's trending on X", "learn this URL", "learn this site", "turn these docs into a skill", "记住这个链接", "学会这个文档", "这个账号最近发了什么", "这个视频的字幕", "亚马逊上多少钱", or when the user shares a bare URL.
---

# Search1API

Live web research through the `s1` command-line tool.

## Prerequisites

Every command in this skill runs through `s1`. Check that it is installed and
authenticated:

```bash
s1 balance
```

If the command is not found, install it:

```bash
curl -fsSL https://cli.search1api.com/install.sh | bash
```

Or via npm:

```bash
npm install -g search1api-cli
```

Then authenticate — prefer browser login, so no key is pasted into the
conversation:

```bash
s1 login
```

Manual fallback:

```bash
s1 config set-key <your-api-key>
```

You can also set the environment variable `SEARCH1API_KEY`.

When the user's own code needs a key (for example `SEARCH1API_KEY` in a
project's `.env`), create one from the sign-in instead of asking them to paste
it (CLI 2.11.0+). It writes the key to `.env`, adds `.env` to `.gitignore`, and
never prints the key:

```bash
s1 keys create --env
```

Do not install anything when `s1` already works. To update an existing install,
the user can run `s1 update` — only suggest this when a command fails in a
version-related way.

If `s1` is not found after installing, check that the npm global bin directory
is on `PATH`. `npx -y search1api-cli <command>` works as a fallback without any
install:

```bash
npx -y search1api-cli balance
```

**Auth and credit errors are terminal.** When a command reports an invalid key
or insufficient credits, confirm the state once with `s1 balance`, then tell the
user what is blocking and stop. Retrying the same command returns the same
error.

## When to use

| User intent | Command |
|---|---|
| Shares a URL / link → read and summarize | `s1 crawl <url>` |
| Wants to search the web | `s1 search "<query>"` |
| Asks a question that spans sources, unsure where to look | `s1 ask "<question>"` |
| Wants the full page behind a search result | `s1 crawl <url>` |
| Wants every page of a site or section as Markdown, now | `s1 deepcrawl <url>` |
| Wants news | `s1 news "<query>"` |
| Wants businesses or places on a map (where is, nearby, a list of shops) | `s1 maps "<what>"` |
| Wants a social account's profile or posts, a post's replies or comments, a video's details or transcript | `s1 social <platform> <endpoint>` |
| Wants products, prices, seller offers, reviews or best sellers from an online store | `s1 ecommerce <platform> <endpoint>` |
| Wants to see how a page looks, or an image of an X (Twitter) post | `s1 screenshot <url>` |
| Wants to explore a site's links | `s1 sitemap <url>` |
| Wants trending topics | `s1 trending <service>` |
| Wants to check remaining credits | `s1 balance` |
| Wants an agent to *keep* a URL for later use | `s1 learn <url>` |

### Read it once, or learn it for good?

These look similar and are not:

- "What does this page say?", "summarize this link", "read these docs and
  answer X" → **`s1 crawl`**. One page, answer now, nothing written to disk.
- "Crawl this whole site", "get every page under /blog", "export these docs as
  Markdown" → **`s1 deepcrawl`**. Many pages in one task, returned now or saved
  to a file; nothing installed.
- "Learn this URL", "make a skill out of these docs", "记住这个文档" → **`s1 learn`**.
  Produces an installable skill directory the user's agent can load later.
- **Scope follows the request.** A single link is one page; a documentation set
  ("learn these docs", "学一下 XX 文档") is `--site` pointed at its root — that
  is the normal case, not an escalation. When it is genuinely unclear, run
  `--discover` and show the user what a full run would cover.

### Search or ask?

- You know the engine and keywords (a plain web lookup, "on Reddit", "GitHub
  repos") → **`s1 search`**. 1 credit, that engine's own ranking.
- The question spans communities or sources and you would otherwise run several
  searches ("what are developers saying about X this month", "recent papers and
  discussion on Y") → **`s1 ask`** with the user's request in natural language.
  It picks up to five engines and a time window, drops off-topic results, and
  returns at most 10. It costs 5 credits, so don't use it for a quick lookup.

### Search, crawl, or platform data?

- "Find posts about X", "what is Reddit saying about Y" with no particular
  account or thread in mind → **`s1 search -s x|reddit|youtube`** (or `s1 ask`).
- A specific account, post, thread or video — or a link to one on X,
  Instagram, Facebook, TikTok, YouTube or Reddit → **`s1 social`**. It returns
  the fields themselves: follower counts, the post list with likes and views,
  the comment thread, the video transcript. Prefer it to `s1 crawl` for these
  links: it returns the counts, lists and comments as fields, which a page
  crawl often misses.
- A product link or product question for Amazon, Walmart, eBay, Etsy,
  Flipkart, Myntra, Google Shopping or Wayfair → **`s1 ecommerce`**: price,
  rating, review count, seller offers, reviews, best sellers as structured
  data. Use `s1 crawl` for stores it does not cover.

## Dynamic tuning

Adapt parameters to user intent — don't just use defaults:

- **Quick lookup** ("search for X", "what is X") → `-n 5`, no crawl
- **Deep research** ("research X thoroughly", "comprehensive analysis") → `-n 15`, then crawl top 3–5 results with separate `s1 crawl` calls
- **User specifies a number** ("find 10 articles") → match it with `-n`
- **Recency signals** ("latest", "recent", "this week") → `-t day`, `-t week`, or `-t month`
- **Domain-specific** ("search on Reddit", "find GitHub repos") → `-s reddit`, `-s github`, etc.
- **Site-scoped** ("only from arxiv.org") → `--include arxiv.org`
- **Chinese queries** → use `google`, `bing`, `bingcn` (mainland-China web), `wechat`, or `bilibili` according to intent
- **Russian-language queries** → `-s yandex`
- **Encyclopedia lookups** → `-s wikipedia`, or `-s grokipedia` with an English query; when the answer uses Grokipedia results, note "Powered by xAI"
- **More results from the same engine** → `-p 2` and up (bing, bingcn, baidu, and grokipedia only)

## Commands

### search

```bash
s1 search "<query>" [options]
```

| Option | Description | Default |
|---|---|---|
| `-n, --max-results <N>` | Number of results (1–50) | 10 |
| `-s, --service <engine>` | Search engine | google |
| `-p, --page <N>` | Results page (bing, bingcn, baidu, grokipedia) | 1 |
| `-c, --crawl <N>` | Crawl N results for full content | 0 |
| `--include <sites...>` | Only include these sites | |
| `--exclude <sites...>` | Exclude these sites | |
| `-t, --time <range>` | day, week, month, year | |
| `--json` | Raw JSON output | |

Search engines: google, bing, bingcn, duckduckgo, yahoo, yandex, x, reddit, github, youtube, arxiv, wechat, bilibili, imdb, wikipedia, grokipedia

Results show `published_date` when the source exposes one; `--json` also
carries an optional `metadata` object with `kind`, `stars`, `language`, and
`num_comments` for `github` results. `published_date` remains at the top level.

### news

```bash
s1 news "<query>" [options]
```

Same options as search except `--page`. News services: google, bing, duckduckgo, yahoo, hackernews. Default service: bing.
`hackernews` results link to the discussion thread; with `--json` the article
is in `metadata.story_url`, with `metadata.points` and `metadata.num_comments`.

When user asks for breaking/latest news, always add `-t day`.

### ask

```bash
s1 ask "<question in natural language>" [--json]
```

Search1API reads the question, picks up to five engines (web, Hacker News,
Reddit, GitHub, X, arXiv, Wikipedia, and more) and a time window from phrases
like "this week", and returns at most 10 relevant results with their source
engine and relevance score. The first line of the output shows which engines and
window were used. Costs 5 credits per completed request.

### maps

```bash
s1 maps "<what to find>" [-n 1-20] [--near <lat,lng>] [--zoom 3-30] [-p 1-6] [--country <cc>] [-l <language>] [--json]
```

Finds businesses and places on Google Maps: name, category, rating, address,
phone, website, open state, and a Google Maps link. Put the area in the query
("ramen in Shibuya") or pass `--near` for a point; page 2 and later need
`--near`. Costs 3 credits per page of up to 20 places, however many you show,
so don't page further than the user needs. `crawl` a place's website for more
detail.

### social

```bash
s1 social <platform> <endpoint> [--handle <handle>] [--url <url>] [--id <id>] [--query <text>] [--cursor <cursor>] [--sort <order>] [--time <range>] [--language <code>] [--name <name>] [--json]
```

Structured data from one social platform. Choose the platform and endpoint
from the table, and identify the account, post or video with `--handle`,
`--url` or `--id`; when the user gave a link, pass it as `--url`. Costs
1 credit per call, 3 on Instagram; errors and empty lists are free.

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

- Output: a profile prints name, bio and counts; a list prints one entry per
  post, video or comment; a transcript prints its text. `--json` returns
  `{ success, platform, endpoint, data, pagination, credits_used, request_id }`
  with one object under `data.profile`, `data.post`, `data.video`,
  `data.channel` or `data.transcript`, or a list under `data.items`.
- Paging: when a list ends with `Next page: --cursor <cursor>`, run the same
  command with that `--cursor`. Each page is billed, so stop when you have
  enough. An endpoint without `--cursor` returns a single page.
- Reddit: `--time` works with any `--sort` on `search` and with `--sort top` on
  `subreddit`; alone it means top. `post`
  returns the post with its top comments; `post/comments` pages through them.
- YouTube: pass a comment's `replies_cursor` as `--cursor` to read its replies.
- Instagram `post` returns no media URLs. Facebook `profile/posts` returns
  about 3 posts per page.
- `s1 social <platform> --help` prints that platform's endpoints and options.
  A wrong endpoint or option fails before any request, with the valid ones
  listed, so read the error instead of retrying.
- `not_found` means the account, post or video does not exist or is private:
  tell the user rather than trying other spellings. `upstream_unavailable`
  means the platform did not answer; one retry is reasonable.

### ecommerce

```bash
s1 ecommerce <platform> <endpoint> [--url <url>] [--id <id>] [--query <text>] [--country <cc>] [--page <N>] [--sort <order>] [--category <id>] [--type <list>] [--language <code>] [--cursor <cursor>] [--json]
```

Structured product data from one store: search results, product details,
seller offers, reviews and best sellers, with prices, ratings and review
counts. When the user gave a product link, pass it as `--url`. Costs 1 credit
per call, 2 for a Google Shopping search; errors and empty lists are free.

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

- Output: a search prints one product per entry with price, rating, review
  count and URL; a product prints price, rating, availability, brand, seller,
  features and specifications. `--json` returns the product under
  `data.product` or the list under `data.items`; prices are
  `{ amount, currency, raw }`.
- Paging: `Next page: --page <n>` under a list is the next page; each page is
  billed.
- `--country` is the marketplace (default `us`). Amazon: us, gb, ca, de, fr,
  it, es, nl, be, se, pl, tr, jp, in, au, mx, br, ae, sa, eg. eBay: us, uk, de,
  fr, it, es, au, ca, ie, at, ch, nl, be, pl, hk, sg, my, ph. Walmart is the US
  store.
- Amazon: `search/suggestions` is US only; `bestsellers` takes `--category`
  as a department (`electronics`), a node id or `department/node`, and its
  answer lists the subcategories with ids to drill into; `product` carries
  `top_reviews` when the page shows them.
- To compare a product across stores, search each store with the same query,
  or run one `google_shopping search`, which lists offers from many sellers.

### crawl

```bash
s1 crawl <url> [--highlights <query> | --summary [prompt]] [--include-content] [--json]
```

Extracts clean content from a URL. Use this whenever the user shares a link.

When you only need part of a page (a price, a date, one section of long docs),
add `--highlights "<what you need>"`: it returns only the passages that answer
it, copied verbatim, instead of the whole page. Your own tokens cost far more
than the 2 extra credits, so prefer it on long pages. `--include-content` also
returns the whole page.

When the user wants only the gist of a long page and you would not otherwise
need its text, `--summary` returns a short summary (2 extra credits);
`--summary "<focus>"` steers it.

### screenshot

```bash
s1 screenshot <url> [-o <file>] [-f png|jpeg|webp] [--quality 1-100] [--full-page | --selector <css>] [--width <px>] [--height <px>] [--dark] [--background <name>] [--no-metrics] [--json]
```

Saves an image file and prints where. A web page is captured in a real
browser: the first screen by default, `--full-page` for the whole page, or
`--selector` for one element. An X (Twitter) post link (`x.com/.../status/...`)
is drawn as a post card with the author, text, photos, quoted post and counts;
`--background none|light|dark|sunset|ocean|forest|candy` and `--no-metrics`
style it, `--dark` picks the dark theme. Costs 2 credits per image. Use
`s1 crawl` instead to read what a page says.

### deepcrawl

```bash
s1 deepcrawl <url> [--type sitemap|all] [-n 1-1000] [--include <path>]... [--exclude <path>]... [--format json|zip] [-o <file>] [--timeout <s>] [--no-wait] [--json]
s1 deepcrawl status <taskId> [-o <file>] [--json]
```

Crawls many pages of one site in a single task. Costs 20 credits per task
however many pages it crawls, so scope it once instead of re-running: `-n`
caps the pages (default 1000), `--include`/`--exclude` take URL-path rules and
can be repeated (up to 20 each). A rule without `*` is a path prefix on segment
boundaries (`/docs` matches `/docs/api`, not `/docsearch`); with `*` it matches
the whole path (`/blog/*`); exclude wins. `--type all` follows the page's links
when the site has no sitemap.

It waits for the task (about 10-20 s for 20 pages, longer for big sites) and
prints the stats, one line per page (title, URL, length), failed URLs, and the
result URL. Page Markdown is not printed: save it with `-o pages.json`, which
writes `{ pages: [{ url, title, content }], failed }`, or read it with `--json`.
If the wait times out, the task keeps running — run `s1 deepcrawl status
<taskId>` (free) instead of starting a new task. A completed task that found
nothing explains why in its message; adjust the path rules or `--type`.

Use `crawl` for one page and `sitemap` to see a site's URLs before choosing
path rules.

### sitemap

```bash
s1 sitemap <url>
```

Returns all discovered links on a URL/domain.

### trending

```bash
s1 trending <service> [-n <N>] [--country <code>] [--woeid <woeid>]
```

Services: github, hackernews, x. For x, `--country` (two-letter code, e.g. us) or `--woeid` picks the place; worldwide when neither is given.

### learn

```bash
s1 learn <url> --name <name> [--site] [--exclude <paths...>] [--out <dir>]
s1 learn <url> --site --discover          # list what would be learned; crawls nothing
s1 learn --from <dir> --install <global|project> [--name <new-name>]
s1 learn --refresh <dir>                  # relearn using the source and scope it recorded
s1 learn --validate <dir>                 # static checks on a learned directory
```

Turns a URL into an Agent Skill directory:

```
<name>/
  SKILL.md                 # routing layer: when to use, what is in references/
  references/*.md          # page content with title/url frontmatter
  references/sources.json  # source URLs, hashes, and any pages that failed
```

| Option | Description | Default |
|---|---|---|
| `--name <name>` | **Required.** You choose it — see naming below | |
| `--site` | Learn everything under the URL's path, not just that page | off |
| `--discover` | With `--site`: print the section breakdown and stop | off |
| `--exclude <paths...>` | Path prefixes to leave out, e.g. `--exclude /docs/cloud` | |
| `--max-pages <N>` | Safety valve, not a knob to tune | 500 |
| `--out <dir>` | Where to write it | staging dir under the cache |
| `--from <dir>` | Install an already-learned directory (no crawl) | |
| `--refresh <dir>` | Relearn using the source, mode and `--exclude` it recorded | |
| `--validate <dir>` | Report problems in a learned directory, exit 1 on errors | |
| `--install <scope>` | `global` (`~/.agents/skills/`) or `project` (`./.agents/skills/`) | not installed |
| `--json` | Raw JSON output | |

`--site` learns what lives **under the URL you point at**: the docs root gets
the whole set, `/docs/api` gets just that section.

**One learn produces one skill, and one bundle per site is the default.** Do not
split a documentation set you are meeting for the first time. Before crawling
you know only the URLs, and grouping pages by their slugs is a guess that goes
wrong on exactly the pages that matter: on umami's docs, `links`, `pixels` and
`tags` read like reporting features and are all instrumentation. What a page
actually covers is knowable only after it has been crawled — at which point you
already hold one complete bundle, and its routing table does the routing that
separate skills would have done.

Point `--site` at a single section instead of the root only when that section is
plainly its own job *and* you can already tell — a REST API reference under
`/docs/api`, an SDK under `/sdk`. When in doubt, take the whole set.

`--discover` crawls nothing; it only reads what the site publishes, so use it
to size a job before running it.

#### Name it after you have seen it

`--discover` gives you paths, not titles, and titles are what tell you whether a
bundle is one job or four. When a site is unfamiliar, learn it under a working
name, read the titles in `references/sources.json`, then rename on install:

```bash
s1 learn --from <staged dir> --name <real-name> --install global
```

That rewrites the folder, the frontmatter and `sources.json` together, and warns
you if the body still mentions the old name.

#### Naming is yours to choose

`s1 learn` will not invent a name — it has only the URL, which is the one thing
that should not decide the name.

The hard rules are just the shape: lowercase kebab-case, 64 characters or fewer,
starting with a letter, and the folder basename must equal the frontmatter
`name`. `--validate` checks those.

Everything else is judgement, and the user's judgement wins. Reuse the prefix of
related skills they already have (`ls ~/.agents/skills`). Think about what else
might live alongside it: `umami-docs` is a good name precisely when a separate
skill about analytics practice could exist for the same product, and
`hono-build-api` is a good name when nothing else will. Ask the user if two
readings are both defensible — they know what their skill library looks like.

#### Writing the SKILL.md

The generated `SKILL.md` is a deterministic skeleton — no model writes it.
Replace the placeholder description with real trigger wording, and turn the page
list into a task-to-page routing table so the reader knows which file answers
which question. Until that description is rewritten the skill will not be
selected by an agent, and `--validate` fails on it.

**Read the pages you need.** Deciding what a section contains, what to exclude,
what to call the skill, and what to put in the routing table all require knowing
what is actually in the files — the URLs alone will mislead you. What to avoid
is dumping the corpus into the conversation: read the pages that inform a
decision, not all of them.

**State no fact you have not read.** The moment you write a concrete claim — a
header name, a base URL, a flag, a limit — open that reference file first and
cite it (`Source: references/<file>.md`). Writing API details from memory into a
skill whose whole purpose is to be sourced is the one failure this command
cannot survive.

Relearning the same URL rewrites `references/`, reports what changed, and keeps
a `SKILL.md` you have edited while refreshing its reference table in place.

### balance

```bash
s1 balance
```

Shows remaining API credits.

## Workflows

### Deep research

1. `s1 search "<topic>" -n 15` for broad results
2. `s1 crawl <url>` on the top 3–5 relevant pages
3. Synthesize all gathered content into a coherent answer with source citations

### Learning a URL into a skill

Nothing lands on disk until the user confirms, and nothing is installed until it
is worth installing. Work in this order — scope decides coverage, coverage
decides the name and the description, and all of that has to be settled before
anything is installed.

**Plan**

1. Settle the scope. "Read this link" is one page. "Learn these docs", "学一下
   XX 文档" is the set: `--site`, pointed at the docs root. Point at a single
   section instead only when the user asked for that section, or when that
   section is plainly its own job.
2. `s1 learn <url> --site --discover --json` — crawls nothing, returns the
   section breakdown and every URL it would learn.
3. Decide what to leave out. Most doc sets carry a section that is dead weight
   for half their readers: hosted versus self-hosted, one platform's deploy
   guide out of twenty, contributor and governance pages, changelogs. Ask the
   user which flavour applies.
   **A section is not automatically homogeneous.** Before excluding one, look
   inside: `s1 learn <url-of-that-section> --site --discover`. umami's
   `/docs/guides` is 33 pages of which 21 are hosting guides and 11 are core
   how-tos for tracking outbound links, form submissions, SPAs and server-side
   events — excluding it wholesale silently drops those. When a section is
   mixed, either keep it or exclude the individual pages.
4. `ls ~/.agents/skills` before naming. If something for this product already
   exists, compare the *job*, not the name: the same job means refresh that
   skill instead (step 10), a different job means the two names must say which
   is which. Then choose the name (see naming above) and report the plan to the
   user: name, sections, page count, and what you are excluding.

**Learn and author**

5. `s1 learn <url> --site --name <name> [--exclude <paths...>] --json`. It writes
   to a staging directory and installs nothing.
6. Author `SKILL.md` in the staging directory, before installing:
   - a description that names the topics and trigger phrasing, and **states what
     was excluded**, so the skill declares its own gaps;
   - a routing table by task, not by directory, so the reader does not have to
     understand the site's layout;
   - facts only from files you have read, cited.
7. `s1 learn --validate <staging dir>` and fix what it reports.

**Install**

8. Tell the user what it captured and where it is, then ask: globally
   (`~/.agents/skills/`), in this project (`./.agents/skills/`), or leave it
   staged for now.
9. Only after they say yes: `s1 learn --from <staging dir> --install
   <global|project>` — no further requests. Add `--name <name>` here to settle
   on a different name; it rewrites the folder, the frontmatter and
   `sources.json` together. Installing also links the skill into the agent
   directories that already exist beside the store, and the output names them —
   read that line, because a skill in the store that no agent is linked to is
   invisible. Run `s1 learn --validate <installed dir>` afterwards too — if you
   renamed on install, the installed copy is the only place the folder name and
   the frontmatter can be checked against each other.

**Maintain**

10. Later, `s1 learn --refresh <dir>` relearns from the source, mode and
    `--exclude` it recorded — no arguments to remember. Pass `--exclude` to
    change the scope, and it is recorded for next time. A refresh rewrites
    `references/`, keeps a `SKILL.md` you have edited while refreshing its
    reference table in place, and reports what was added, changed or removed. If
    the scope changed, update the description to match — a description that
    still claims a section was excluded after you added it back is worse than no
    description.
11. Pages that failed after their retry are listed in the output and recorded in
    `references/sources.json`. Name them to the user rather than letting the
    skill look complete, and note that `--refresh` will try them again.

### Social account or thread

1. `s1 social <platform> profile --handle <handle>` → who they are and their counts
2. `s1 social <platform> user/posts --handle <handle>` → recent posts; follow
   `Next page: --cursor` only as far as the question needs
3. `s1 social <platform> post/replies --url <post url>` (X), `post/comments`
   (Instagram, Reddit) or `video/comments` (YouTube) → the discussion under one post
4. Summarize with the post URLs as sources

### Product research

1. `s1 ecommerce amazon search --query "<product>"` → candidates with price and rating
2. `s1 ecommerce amazon product --id <ASIN>` → details of the ones worth a look
3. `s1 ecommerce amazon product/offers --id <ASIN>` or
   `s1 ecommerce google_shopping search --query "<product>"` → other sellers and prices
4. Report prices with their currency and the product URLs

### URL summarization

1. `s1 crawl <url>` → get the page content
2. Summarize or answer questions based on the content

### Trending deep dive

1. `s1 trending github -n 10` → discover hot topics
2. `s1 search "<interesting topic>" -t day` → search for details
3. `s1 crawl <url>` → read full article if needed

## Output handling

- Commands produce human-readable output by default; add `--json` for
  programmatic processing.
- After retrieving results, summarize and synthesize the information instead
  of dumping raw output.
- Preserve source URLs and cite the relevant pages in the final answer.
- Distinguish facts found in sources from your own inference.

## References

- [Usage examples](reference/examples.md) — read for additional patterns
