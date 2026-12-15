import chalk from "chalk";

interface SearchResult {
  title: string;
  link: string;
  snippet: string;
  content?: string;
  published_date?: string;
}

interface AskResult extends SearchResult {
  source: string;
  relevance: number;
}

interface AskResponse {
  intent: {
    search_query: string;
    sources: string[];
    time_range: string | null;
  };
  results: AskResult[];
  errors: Array<{ source: string; message: string }>;
}

interface TrendingResult {
  title: string;
  url: string;
  description?: string;
}

export function printSearchResults(results: SearchResult[], showContent = false): void {
  if (!results.length) {
    console.log(chalk.yellow("No results found."));
    return;
  }

  for (let i = 0; i < results.length; i++) {
    const r = results[i];
    console.log(chalk.bold.blue(`${i + 1}. ${r.title}`));
    console.log(chalk.dim(r.published_date ? `${r.link} · ${r.published_date}` : r.link));
    console.log(r.snippet);
    if (showContent && r.content) {
      console.log(chalk.cyan("\n--- Content ---"));
      console.log(r.content);
    }
    console.log();
  }
}

export function printAskResults(data: AskResponse): void {
  const { intent } = data;
  const window = intent.time_range ? `, past ${intent.time_range}` : "";
  console.log(
    chalk.dim(`Searched ${intent.sources.join(", ") || "no engines"} for "${intent.search_query}"${window}\n`)
  );

  if (!data.results.length) {
    console.log(chalk.yellow("No relevant results found."));
  }
  for (let i = 0; i < data.results.length; i++) {
    const r = data.results[i];
    console.log(chalk.bold.blue(`${i + 1}. ${r.title}`));
    const meta = [r.source, r.relevance.toFixed(2), r.published_date].filter(Boolean).join(" · ");
    console.log(chalk.dim(`${r.link} · ${meta}`));
    console.log(r.snippet);
    console.log();
  }
  for (const error of data.errors) {
    console.log(chalk.yellow(`${error.source} failed: ${error.message}`));
  }
}

interface MapsPlace {
  name: string;
  maps_url: string;
  address?: string;
  phone?: string;
  website?: string;
  category?: string;
  rating?: number;
  review_count?: number;
  open_state?: string;
  price?: string;
}

export function printMapsResults(results: MapsPlace[]): void {
  if (!results.length) {
    console.log(chalk.yellow("No places found."));
    return;
  }

  for (let i = 0; i < results.length; i++) {
    const p = results[i];
    console.log(chalk.bold.blue(`${i + 1}. ${p.name}`));
    const rating =
      p.rating !== undefined
        ? `${p.rating}★${p.review_count !== undefined ? ` (${p.review_count})` : ""}`
        : undefined;
    const summary = [p.category, rating, p.price, p.open_state].filter(Boolean).join(" · ");
    if (summary) console.log(summary);
    if (p.address) console.log(p.address);
    const contact = [p.phone, p.website].filter(Boolean).join(" · ");
    if (contact) console.log(contact);
    console.log(chalk.dim(p.maps_url));
    console.log();
  }
}

export function printTrendingResults(results: TrendingResult[]): void {
  if (!results.length) {
    console.log(chalk.yellow("No trending results."));
    return;
  }

  for (let i = 0; i < results.length; i++) {
    const r = results[i];
    console.log(chalk.bold.blue(`${i + 1}. ${r.title}`));
    console.log(chalk.dim(r.url));
    if (r.description) console.log(r.description);
    console.log();
  }
}

export function printCrawlResult(result: {
  title: string;
  link: string;
  content?: string;
  highlights?: string[];
  highlights_error?: string;
  summary?: string;
  summary_error?: string;
}): void {
  console.log(chalk.bold.blue(result.title));
  console.log(chalk.dim(result.link));
  console.log();
  if (result.highlights_error) {
    console.log(chalk.yellow(`Highlights unavailable (${result.highlights_error}); showing the full page.`));
    console.log();
  } else if (result.highlights) {
    if (result.highlights.length) {
      console.log(result.highlights.join("\n\n"));
    } else {
      console.log(chalk.yellow("Nothing on this page matches the highlights query."));
    }
    if (result.content) console.log();
  }
  if (result.summary_error) {
    console.log(chalk.yellow(`Summary unavailable (${result.summary_error}); showing the full page.`));
    console.log();
  } else if (result.summary) {
    console.log(result.summary);
    if (result.content) console.log();
  }
  if (result.content) console.log(result.content);
}

export function printSitemapLinks(links: string[]): void {
  if (!links.length) {
    console.log(chalk.yellow("No links found."));
    return;
  }
  for (const link of links) {
    console.log(link);
  }
  console.log(chalk.dim(`\nTotal: ${links.length} links`));
}

interface DeepcrawlResult {
  taskId: string;
  message?: string;
  stats?: { discovered: number; matched: number; skipped: number; crawled: number; failed: number };
  failed?: Array<{ url: string; error: string }>;
  zipUrl?: string | null;
  resultUrl?: string | null;
  pages?: Array<{ url: string; title: string | null; content: string }>;
}

export function printDeepcrawlResult(result: DeepcrawlResult, savedTo?: string): void {
  if (result.message) console.log(result.message);
  const { stats } = result;
  if (stats) {
    console.log(
      chalk.dim(
        `${stats.discovered} discovered · ${stats.matched} matched · ${stats.skipped} over max-pages · ` +
          `${stats.crawled} crawled · ${stats.failed} failed`
      )
    );
  }

  const pages = result.pages ?? [];
  if (pages.length) console.log();
  for (let i = 0; i < pages.length; i++) {
    const page = pages[i];
    const chars = `${page.content.length.toLocaleString("en-US")} chars`;
    const title = page.title?.trim();
    console.log(
      `${chalk.bold.blue(`${i + 1}.`)} ${title ? `${chalk.bold(title)} ` : ""}${chalk.dim(`${page.url} · ${chars}`)}`
    );
  }

  const failed = result.failed ?? [];
  if (failed.length) {
    console.log();
    console.log(chalk.yellow(`Failed (${failed.length}):`));
    for (const item of failed) console.log(chalk.yellow(`  ${item.url} — ${item.error}`));
  }

  if (result.zipUrl || result.resultUrl || savedTo) console.log();
  if (result.zipUrl) console.log(`ZIP: ${result.zipUrl}`);
  if (result.resultUrl) console.log(`Result: ${result.resultUrl}`);
  if (savedTo) {
    console.log(chalk.green(savedTo));
  } else if (pages.length) {
    console.log(
      chalk.dim(`Page Markdown: s1 deepcrawl status ${result.taskId} -o pages.json (free)`)
    );
  }
}

// ── Social Media API and E-commerce API ─────────────────────────────────
// Every platform answers in the same few shapes (profile, post or video,
// comment, product, review, transcript), so these printers read the fields
// by name and skip whatever a platform does not send.

type Fields = Record<string, unknown>;

interface VerticalResult {
  data: Fields;
  pagination?: { next_cursor: string | null; has_more: boolean };
  credits_used?: number;
  request_id?: string;
}

const isFields = (value: unknown): value is Fields =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function text(value: unknown): string | undefined {
  if (typeof value === "number") return String(value);
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

const formatNumber = (value: unknown): string | undefined =>
  typeof value === "number" ? value.toLocaleString("en-US") : undefined;

/** One line, cut to `max` characters, for rows of a list. */
function oneLine(value: unknown, max = 280): string | undefined {
  const flat = text(value)?.replace(/\s+/g, " ");
  if (!flat) return undefined;
  return flat.length > max ? `${flat.slice(0, max - 1).trimEnd()}…` : flat;
}

const join = (parts: Array<string | undefined | false>): string =>
  parts.filter(Boolean).join(" · ");

/** `NASA (@nasa) ✓`, from an author or profile object, or a plain name. */
function person(value: unknown): string | undefined {
  if (!isFields(value)) return text(value);
  const handle = text(value.handle);
  const name = text(value.name);
  const who = name && handle ? `${name} (@${handle})` : name ?? (handle ? `@${handle}` : undefined);
  return who && value.verified === true ? `${who} ✓` : who;
}

function price(value: unknown): string | undefined {
  if (!isFields(value)) return text(value);
  const raw = text(value.raw);
  if (raw) return raw;
  return typeof value.amount === "number"
    ? [String(value.amount), text(value.currency)].filter(Boolean).join(" ")
    : undefined;
}

function rating(item: Fields, countKey = "reviews_count"): string | undefined {
  if (typeof item.rating !== "number") return undefined;
  const count = formatNumber(item[countKey]);
  return `${item.rating}★${count ? ` (${count})` : ""}`;
}

function duration(seconds: unknown): string | undefined {
  if (typeof seconds !== "number" || seconds <= 0) return undefined;
  const total = Math.round(seconds);
  const parts = [Math.floor(total / 3600), Math.floor((total % 3600) / 60), total % 60];
  const [h, m, s] = parts.map((part) => String(part).padStart(2, "0"));
  return h === "00" ? `${Number(m)}:${s}` : `${Number(h)}:${m}:${s}`;
}

const COUNTS: ReadonlyArray<readonly [string, string]> = [
  ["like_count", "likes"],
  ["comment_count", "comments"],
  ["reply_count", "replies"],
  ["share_count", "shares"],
  ["quote_count", "quotes"],
  ["view_count", "views"],
];

function counts(item: Fields, labels: ReadonlyArray<readonly [string, string]> = COUNTS): string {
  return join(labels.map(([key, label]) => (formatNumber(item[key]) ? `${formatNumber(item[key])} ${label}` : undefined)));
}

function printProfile(profile: Fields): void {
  console.log(chalk.bold.blue(person(profile) ?? text(profile.id) ?? "Profile"));
  const bio = text(profile.bio) ?? text(profile.description);
  if (bio) console.log(bio);
  const stats = counts(profile, [
    ["followers_count", "followers"],
    ["following_count", "following"],
    ["posts_count", "posts"],
    ["likes_count", "likes"],
    ["view_count", "views"],
  ]);
  if (stats) console.log(stats);
  const about = join([
    profile.private === true && "private",
    text(profile.category),
    text(profile.location),
    text(profile.created_at) && `joined ${text(profile.created_at)}`,
  ]);
  if (about) console.log(about);
  const links = Array.isArray(profile.external_links)
    ? profile.external_links.map((link) => (isFields(link) ? text(link.url) : text(link))).filter(Boolean)
    : [];
  if (links.length) console.log(`Links: ${links.join(", ")}`);
  if (text(profile.url)) console.log(chalk.dim(text(profile.url)));
}

/** A post, video or comment. A list row cuts the text to one line. */
function printPost(post: Fields, index?: number): void {
  const row = index !== undefined;
  const prefix = row ? `${index + 1}. ` : "";
  const title = text(post.title);
  const subreddit = text(post.subreddit);
  const byline = join([
    person(post.author),
    subreddit && `r/${subreddit.replace(/^r\//, "")}`,
    text(post.created_at),
    duration(post.duration_seconds),
  ]);
  if (title) {
    console.log(chalk.bold.blue(`${prefix}${row ? oneLine(title, 200) : title}`));
    if (byline) console.log(chalk.dim(byline));
  } else {
    console.log(chalk.bold.blue(`${prefix}${byline || text(post.id) || "Post"}`));
  }
  const body = text(post.text) ?? text(post.description);
  if (body) console.log(row ? oneLine(body) : body);
  const stats = counts(post);
  if (stats) console.log(stats);
  const media = Array.isArray(post.media) ? post.media.filter(isFields) : [];
  if (!row && media.length) {
    for (const item of media) {
      if (text(item.url)) console.log(`${text(item.type) ?? "media"}: ${text(item.url)}`);
    }
  }
  const link = text(post.url) ?? text(post.link_url);
  if (link) console.log(chalk.dim(link));
}

function productSummary(product: Fields): string {
  const now = price(product.price);
  const was = price(product.original_price);
  return join([
    now && was && was !== now ? `${now} (was ${was})` : now,
    rating(product),
    text(product.availability),
    Array.isArray(product.badges) && product.badges.map(text).filter(Boolean).join(", "),
  ]);
}

function printProductRow(product: Fields, index: number): void {
  const sponsored = product.sponsored === true ? chalk.dim(" [sponsored]") : "";
  const position = typeof product.position === "number" ? product.position : index + 1;
  console.log(`${chalk.bold.blue(`${position}. ${oneLine(product.title, 200) ?? text(product.id) ?? "Product"}`)}${sponsored}`);
  const summary = productSummary(product);
  if (summary) console.log(summary);
  if (text(product.url)) console.log(chalk.dim(text(product.url)));
}

function printProduct(product: Fields): void {
  console.log(chalk.bold.blue(text(product.title) ?? text(product.id) ?? "Product"));
  const summary = productSummary(product);
  if (summary) console.log(summary);
  const seller = isFields(product.seller) ? text(product.seller.name) : text(product.seller);
  const origin = join([
    text(product.brand) && `Brand: ${text(product.brand)}`,
    seller && `Seller: ${seller}`,
    Array.isArray(product.categories) && product.categories.map(text).filter(Boolean).join(" > "),
  ]);
  if (origin) console.log(origin);
  if (text(product.url)) console.log(chalk.dim(text(product.url)));
  const features = Array.isArray(product.features) ? product.features.map((f) => oneLine(f, 300)).filter(Boolean) : [];
  if (features.length) {
    console.log();
    for (const feature of features.slice(0, 10)) console.log(`- ${feature}`);
  }
  if (isFields(product.specifications)) {
    const rows = Object.entries(product.specifications).filter(([, value]) => oneLine(value));
    if (rows.length) console.log();
    for (const [key, value] of rows.slice(0, 15)) console.log(`${key}: ${oneLine(value, 200)}`);
  }
  const description = oneLine(product.description, 1000);
  if (description) {
    console.log();
    console.log(description);
  }
}

function printOfferRow(offer: Fields, index: number): void {
  const seller = isFields(offer.seller) ? offer.seller : {};
  const sellerRating = rating(seller, "ratings_count");
  const details = join([text(offer.condition), text(seller.name) ?? text(offer.seller), sellerRating]);
  console.log(
    `${chalk.bold.blue(`${index + 1}. ${price(offer.price) ?? "Offer"}`)}${details ? ` · ${details}` : ""}`
  );
  if (text(seller.url)) console.log(chalk.dim(text(seller.url)));
}

function printReviewRow(review: Fields, index: number): void {
  const stars = typeof review.rating === "number" ? `${review.rating}★ ` : "";
  console.log(chalk.bold.blue(`${index + 1}. ${stars}${oneLine(review.title, 200) ?? ""}`.trimEnd()));
  const byline = join([person(review.author), text(review.created_at), review.verified === true && "verified"]);
  if (byline) console.log(chalk.dim(byline));
  if (text(review.text)) console.log(text(review.text));
}

/** Prints one row of a list; false when the row took a single line. */
function printItem(item: unknown, index: number): boolean {
  if (!isFields(item)) {
    console.log(`${index + 1}. ${typeof item === "string" ? item : JSON.stringify(item)}`);
    return false;
  }
  const hasTitle = text(item.title) !== undefined;
  const hasText = text(item.text) !== undefined;
  if (typeof item.rating === "number" && hasText) {
    printReviewRow(item, index);
  } else if (item.price !== undefined && !hasTitle) {
    printOfferRow(item, index);
  } else if (
    hasTitle &&
    !hasText &&
    item.author === undefined &&
    ["price", "rating", "reviews_count", "image", "sponsored", "position"].some((key) => item[key] !== undefined)
  ) {
    printProductRow(item, index);
  } else if (hasTitle || hasText || text(item.description)) {
    printPost(item, index);
  } else {
    // Search suggestions carry only the phrase.
    console.log(`${index + 1}. ${text(item.query) ?? JSON.stringify(item)}`);
    return false;
  }
  return true;
}

/** Rows of several lines are separated by a blank line; one-line rows are not. */
function printItems(items: unknown[]): void {
  let tall = false;
  items.forEach((item, index) => {
    if (index > 0 && tall) console.log();
    tall = printItem(item, index);
  });
}

/** What a list says about itself next to its items: totals, the product, the category. */
function printListContext(data: Fields): boolean {
  let printed = false;
  for (const [key, value] of Object.entries(data)) {
    if (key === "items") continue;
    const label = key.replace(/_/g, " ");
    const named = (entry: unknown): string | undefined => {
      if (!isFields(entry)) return text(entry);
      const name = text(entry.title) ?? text(entry.name) ?? person(entry);
      const id = text(entry.id);
      return name && id ? `${name} (${id})` : name ?? id;
    };
    let shown: string | undefined;
    if (typeof value === "number") shown = formatNumber(value);
    else if (typeof value === "boolean") shown = String(value);
    else if (Array.isArray(value)) shown = value.slice(0, 10).map(named).filter(Boolean).join(", ");
    else shown = named(value);
    if (!shown) continue;
    printed = true;
    console.log(chalk.dim(`${label}: ${shown}`));
    if (isFields(value) && text(value.url)) console.log(chalk.dim(text(value.url)));
  }
  return printed;
}

/**
 * Prints the answer of `s1 social` or `s1 ecommerce`: one profile, post,
 * video, product or transcript, or a list with the option that fetches the
 * next page. `nextOption` is `--cursor` or `--page`.
 */
export function printVerticalResult(result: VerticalResult, nextOption = "--cursor"): void {
  const { data } = result;
  const profile = data.profile ?? data.channel;
  const post = data.post ?? data.video;
  const comments = Array.isArray(data.comments) ? data.comments : undefined;

  if (Array.isArray(data.items)) {
    if (printListContext(data)) console.log();
    if (!data.items.length) console.log(chalk.yellow("No results."));
    printItems(data.items);
  } else if (isFields(profile)) {
    printProfile(profile);
  } else if (isFields(post)) {
    printPost(post);
    if (comments?.length) {
      console.log();
      console.log(chalk.bold("Comments"));
      console.log();
      printItems(comments);
    }
  } else if (isFields(data.product)) {
    printProduct(data.product);
  } else if (isFields(data.transcript)) {
    const { transcript } = data;
    console.log(chalk.dim(join([text(transcript.url), text(transcript.language)])));
    console.log();
    console.log(text(transcript.text) ?? chalk.yellow("The transcript is empty."));
  } else {
    console.log(JSON.stringify(data, null, 2));
  }

  const footer: string[] = [];
  const next = result.pagination?.next_cursor;
  if (next) {
    // Ready to paste: quoted when the shell would read it differently, and
    // joined with "=" when it starts with a dash.
    const quoted = /^[\w.:=+/%~,@-]+$/.test(next) ? next : `'${next.replace(/'/g, `'\\''`)}'`;
    footer.push(`Next page: ${nextOption}${next.startsWith("-") ? "=" : " "}${quoted}`);
  }
  if (typeof result.credits_used === "number") {
    footer.push(
      join([
        `${result.credits_used} ${result.credits_used === 1 ? "credit" : "credits"} used`,
        result.request_id && `request ${result.request_id}`,
      ])
    );
  }
  if (footer.length) console.log();
  for (const line of footer) console.log(chalk.dim(line));
}

export function printJson(data: unknown): void {
  console.log(JSON.stringify(data, null, 2));
}
