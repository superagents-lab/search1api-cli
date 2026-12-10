# Search1API CLI – Usage Examples

> Read this file when you need more examples beyond the basics in SKILL.md.

## 1. Quick web search

```bash
s1 search "Claude Code skills best practices" -n 5
```

## 2. Non-English search

When the query is Chinese, use Baidu for better results:

```bash
s1 search "大语言模型最新进展" -n 10 -s baidu -t month
```

## 3. Domain-scoped search

Restrict results to specific sites:

```bash
s1 search "transformer architecture" -n 5 --include arxiv.org openai.com
```

Exclude specific sites:

```bash
s1 search "JavaScript framework" -n 10 --exclude medium.com
```

## 4. Breaking news

```bash
s1 news "AI regulation" -n 10 -t day
```

## 5. Trending → news deep dive

Step 1 – discover trending:
```bash
s1 trending hackernews -n 10
```

Step 2 – search for details:
```bash
s1 search "interesting topic from step 1" -n 5 -t day
```

Step 3 – crawl the most relevant result:
```bash
s1 crawl https://example.com/full-article
```

## 6. URL summarization

User shares a link:
```bash
s1 crawl https://example.com/blog-post
```
Then summarize the returned content for the user.

## 7. Sitemap discovery

```bash
s1 sitemap https://docs.example.com
```

## 8. Deep research workflow

Step 1 – broad search:
```bash
s1 search "zero-knowledge proofs applications" -n 15 -t year
```

Step 2 – crawl top results:
```bash
s1 crawl https://result1.com/article
s1 crawl https://result2.com/article
s1 crawl https://result3.com/article
```

Step 3 – check for recent news:
```bash
s1 news "zero-knowledge proofs" -n 5 -t day
```

Step 4 – synthesize all gathered content into a report.

## 9. Platform-specific search

```bash
s1 search "MCP server best practices" -s github -n 10
s1 search "AI agent framework" -s reddit -n 10
s1 search "attention mechanism explained" -s arxiv -n 10
s1 search "LLM tutorial" -s youtube -n 5
```

## 10. Check remaining credits

```bash
s1 balance
```

## 11. JSON output for scripting

Any command supports `--json` for raw output:

```bash
s1 search "test" --json
s1 balance --json
```

## Social media data

A profile, then the account's recent posts and the next page of them:

```bash
s1 social instagram profile --handle nasa
s1 social x user/posts --handle nasa
s1 social x user/posts --handle nasa --cursor <cursor printed under the first page>
```

The user shares a post or video link — pass it as `--url`:

```bash
s1 social x post --url https://x.com/jack/status/20
s1 social x post/thread --url https://x.com/jack/status/20
s1 social youtube video/transcript --url https://www.youtube.com/watch?v=dQw4w9WgXcQ
s1 social youtube video/comments --url https://www.youtube.com/watch?v=dQw4w9WgXcQ
s1 social reddit post --url https://www.reddit.com/r/LocalLLaMA/comments/abc123/example/
```

Search inside one platform, or list a subreddit:

```bash
s1 social reddit search --query "standing desk" --sort top --time month
s1 social reddit subreddit --name LocalLLaMA --sort new
s1 social youtube search --query "rust async tutorial" --time year
```

What a platform offers, without spending credits:

```bash
s1 social tiktok --help
```

## E-commerce data

Search a store, then open one product and its other sellers:

```bash
s1 ecommerce amazon search --query "usb-c hub" --sort rating
s1 ecommerce amazon product --id B0CHX1W1XY
s1 ecommerce amazon product/offers --id B0CHX1W1XY
```

The user shares a product link — pass it as `--url`:

```bash
s1 ecommerce walmart product --url https://www.walmart.com/ip/123456789
s1 ecommerce walmart product/reviews --url https://www.walmart.com/ip/123456789 --sort newest
s1 ecommerce etsy product --url https://www.etsy.com/listing/123456789/example
```

Another country's marketplace, best sellers, and prices across sellers:

```bash
s1 ecommerce amazon search --query "kaffeemaschine" --country de --page 2
s1 ecommerce amazon bestsellers --category electronics --type new_releases
s1 ecommerce google_shopping search --query "standing desk" --country gb --json
```

## Crawling a whole site

Check which URLs the site lists, then crawl one section in a single task
(20 credits) and save every page's Markdown:

```bash
s1 sitemap https://hono.dev/docs/
s1 deepcrawl https://hono.dev/docs/ -n 50 --include /docs/api --exclude /docs/api/presets -o hono-api.json
```

If the wait times out, check the same task instead of starting another:

```bash
s1 deepcrawl status <taskId> -o hono-api.json
```

## Learning a URL into a skill

One page, staged but not installed:

```bash
s1 learn https://example.com/guide --name example-setup --json
```

A doc site, minus a section that does not apply:

```bash
s1 learn https://example.com/docs --site --exclude /docs/cloud --name example-api --json
```

After the user confirms where it should go — this makes no requests, because the
pages were already crawled above:

```bash
s1 learn --from ~/.cache/search1api/learn/example --install project
```
