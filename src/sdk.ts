import { request, send } from "./api.js";
import {
  checkVerticalRequest,
  verticalPath,
  type EcommerceParam,
  type SocialParam,
  type VerticalCategory,
  type VerticalParams,
} from "./verticals.js";

export {
  DEFAULT_CREDITS,
  VERTICALS_CATALOG,
  VERTICAL_PARAMS,
  verticalCredits,
  verticalEndpoints,
  verticalPlatforms,
} from "./verticals.js";
export type { EcommerceParam, SocialParam, VerticalCategory } from "./verticals.js";

export type TimeRange = "day" | "week" | "month" | "year";

export type SearchService =
  | "google"
  | "bing"
  | "bingcn"
  | "duckduckgo"
  | "yahoo"
  | "yandex"
  | "x"
  | "reddit"
  | "github"
  | "youtube"
  | "arxiv"
  | "wechat"
  | "bilibili"
  | "imdb"
  | "wikipedia"
  | "grokipedia";

export type NewsService =
  | "google"
  | "bing"
  | "duckduckgo"
  | "yahoo"
  | "hackernews";

export type TrendingService = "github" | "hackernews" | "x";

export interface RequestOptions {
  apiKey?: string;
  signal?: AbortSignal;
}

export interface SearchOptions extends RequestOptions {
  maxResults?: number;
  searchService?: SearchService;
  /** Native results page (1-100); only bing, bingcn, baidu, and grokipedia paginate. */
  page?: number;
  crawlResults?: number;
  includeSites?: string[];
  excludeSites?: string[];
  timeRange?: TimeRange;
}

export interface NewsOptions extends RequestOptions {
  maxResults?: number;
  searchService?: NewsService;
  crawlResults?: number;
  includeSites?: string[];
  excludeSites?: string[];
  timeRange?: TimeRange;
}

export interface SearchResultMetadata {
  /** GitHub: result type, repository stars/language, or thread comments. */
  kind?: "repo" | "issue" | "pr" | "discussion";
  stars?: number;
  language?: string;
  /** GitHub threads and Hacker News news results. */
  num_comments?: number;
  /** Hacker News: votes and submitted article URL; link is the discussion. */
  points?: number;
  story_url?: string;
  [key: string]: unknown;
}

export interface SearchResult {
  title: string;
  link: string;
  snippet: string;
  content?: string;
  /** ISO 8601, when the source exposes a date. */
  published_date?: string;
  metadata?: SearchResultMetadata;
}

export interface SearchResponse {
  results: SearchResult[];
}

export interface CrawlResult {
  title: string;
  link: string;
  /** The page as Markdown. Left out when highlights or a summary were requested, unless `includeContent` is true. */
  content?: string;
  /** With highlights: the passages that answer the query, verbatim, in page order. */
  highlights?: string[];
  /** Set when highlights could not be built; `content` then carries the full page. */
  highlights_error?: string;
  /** With summary: a short model-written summary of the page. */
  summary?: string;
  /** Set when the summary could not be written; `content` then carries the full page. */
  summary_error?: string;
}

export interface CrawlHighlights {
  /** What to look for on the page, 1-1000 characters. */
  query: string;
  /** Also return the whole page in `content`. */
  includeContent?: boolean;
}

export interface CrawlSummary {
  /** What to focus on and how the summary should read; default: overview + up to 6 key points. */
  prompt?: string;
  /** Also return the whole page in `content`. */
  includeContent?: boolean;
}

export interface CrawlOptions extends RequestOptions {
  /**
   * Return only the passages of the page that answer `highlights.query`
   * instead of the whole page. 2 extra credits per page, only when returned.
   */
  highlights?: CrawlHighlights;
  /**
   * Return a short summary of the page (`{}` for the default) instead of the
   * whole page. 2 extra credits per page, only when returned.
   */
  summary?: CrawlSummary;
}

function crawlBody(
  url: string,
  highlights?: CrawlHighlights,
  summary?: CrawlSummary
): Record<string, unknown> {
  const body: Record<string, unknown> = { url };
  if (highlights) {
    body.highlights = highlights.includeContent
      ? { query: highlights.query, include_content: true }
      : { query: highlights.query };
  }
  if (summary) {
    const options: Record<string, unknown> = {};
    if (summary.prompt) options.prompt = summary.prompt;
    if (summary.includeContent) options.include_content = true;
    body.summary = options;
  }
  return body;
}

export interface CrawlResponse {
  crawlParameters?: { url: string };
  results: CrawlResult;
}

export interface SitemapResponse {
  links: string[];
}

export type SitemapType = "sitemap" | "all";

export interface SitemapOptions extends RequestOptions {
  /** `sitemap` reads sitemap.xml; `all` follows the links found on the page. */
  type?: SitemapType;
}

export interface TrendingResult {
  title: string;
  url: string;
  description?: string;
}

export interface TrendingResponse {
  results: TrendingResult[];
}

export interface AskResult {
  title: string;
  link: string;
  snippet: string;
  published_date?: string;
  /** Engine that returned the result. */
  source: string;
  /** Relevance to the query, 0.5-1. */
  relevance: number;
}

export interface AskResponse {
  query: string;
  intent: {
    search_query: string;
    sources: string[];
    time_range: TimeRange | null;
  };
  results: AskResult[];
  errors: Array<{ source: string; message: string }>;
}

export interface MapsLocation {
  latitude: number;
  longitude: number;
  /** Map zoom, 3-30. The API defaults to 14. */
  zoom?: number;
}

export interface MapsOptions extends RequestOptions {
  /** Two-letter country code. The API defaults to `us`. */
  country?: string;
  /** Result language such as `en` or `zh-CN`. The API defaults to `en`. */
  language?: string;
  /** Search around this point. Required for page 2 and later. */
  location?: MapsLocation;
  /** Google Maps page, 1-6. Each page is billed separately. */
  page?: number;
  /** Places to return from the page, 1-20. Fewer places do not lower the price. */
  maxResults?: number;
}

export interface MapsPlace {
  position: number;
  name: string;
  place_id: string;
  maps_url: string;
  address?: string;
  phone?: string;
  website?: string;
  thumbnail?: string;
  category?: string;
  categories?: string[];
  rating?: number;
  review_count?: number;
  coordinates?: { latitude: number; longitude: number };
  opening_hours?: Partial<Record<string, string>>;
  open_state?: string;
  price?: string;
  description?: string;
}

export interface MapsResponse {
  searchParameters: Record<string, unknown>;
  results: MapsPlace[];
}

export type DeepcrawlFormat = "zip" | "json";

export interface DeepcrawlOptions extends RequestOptions {
  /** `sitemap` (the API default) reads sitemap.xml; `all` follows the links found on the page. */
  type?: SitemapType;
  /** Pages to crawl, 1-1000. The API defaults to 1000. */
  maxPages?: number;
  /**
   * Only crawl URLs whose path matches one of these rules (up to 20). Without
   * `*` a rule is a path prefix on segment boundaries (`/docs` matches
   * `/docs/api`, not `/docsearch`); with `*` it must match the whole path.
   */
  includePaths?: string[];
  /** Skip URLs whose path matches one of these rules (up to 20). Exclusion wins. */
  excludePaths?: string[];
  /** `zip` (the API default) or `json`, which returns the pages in the status response. */
  format?: DeepcrawlFormat;
}

export interface DeepcrawlTask {
  taskId: string;
  status: "queued";
}

export type DeepcrawlState =
  | "queued"
  | "waiting"
  | "processing"
  | "completed"
  | "failed"
  | "not_found";

export interface DeepcrawlStats {
  discovered: number;
  matched: number;
  /** Matched pages left out by max_pages. */
  skipped: number;
  crawled: number;
  failed: number;
}

export interface DeepcrawlPage {
  url: string;
  title: string | null;
  /** Page body as Markdown. */
  content: string;
}

export interface DeepcrawlStatusResponse {
  taskId: string;
  status?: DeepcrawlState;
  message?: string;
  error?: string | null;
  format?: DeepcrawlFormat;
  stats?: DeepcrawlStats;
  failed?: Array<{ url: string; error: string }>;
  /** format=zip: the Markdown files as one ZIP. */
  zipUrl?: string | null;
  /** format=json: the JSON result file, `{ pages, failed }`. */
  resultUrl?: string | null;
  /** format=json: the pages inline; omitted when the result is over 5 MB. */
  pages?: DeepcrawlPage[];
  [key: string]: unknown;
}

export type ScreenshotFormat = "png" | "jpeg" | "webp";
export type TweetBackground =
  | "none"
  | "light"
  | "dark"
  | "sunset"
  | "ocean"
  | "forest"
  | "candy";

/** Options for X (Twitter) post URLs, which are drawn as a post card. */
export interface TweetCardOptions {
  /** false captures x.com in the browser instead of drawing a card. */
  enabled?: boolean;
  /** Card theme; defaults to colorScheme. */
  theme?: "light" | "dark";
  /** Card width in CSS pixels, 300-1000 (default 550). */
  width?: number;
  /** Pixel density, 1-3 (default 2). */
  scale?: number;
  /** Background around the card (default none). */
  background?: TweetBackground;
  /** Show reply, repost, like and view counts (default true). */
  showMetrics?: boolean;
}

export interface ScreenshotOptions extends RequestOptions {
  format?: ScreenshotFormat;
  /** 1-100, jpeg and webp only. */
  quality?: number;
  fullPage?: boolean;
  /** CSS selector of one element to capture; not with fullPage. */
  selector?: string;
  viewport?: { width?: number; height?: number; deviceScaleFactor?: number };
  colorScheme?: "light" | "dark";
  waitUntil?: "domcontentloaded" | "load" | "networkidle";
  waitForSelector?: string;
  delayMs?: number;
  timeoutMs?: number;
  tweet?: TweetCardOptions;
}

export interface ScreenshotResult {
  data: Uint8Array;
  contentType: string;
  requestId?: string;
}

export interface TrendingOptions extends RequestOptions {
  maxResults?: number;
  /** x only: two-letter country code; worldwide when omitted. */
  country?: string;
  /** x only: Yahoo WOEID of a country or city; wins over country. */
  woeid?: number;
}

function searchBody(
  query: string,
  options: SearchOptions | NewsOptions,
  defaults: { maxResults: number; searchService: SearchService | NewsService }
): Record<string, unknown> {
  const body: Record<string, unknown> = {
    query,
    max_results: options.maxResults ?? defaults.maxResults,
    search_service: options.searchService ?? defaults.searchService,
    crawl_results: options.crawlResults ?? 0,
  };
  if ("page" in options && options.page !== undefined) body.page = options.page;
  if (options.includeSites) body.include_sites = options.includeSites;
  if (options.excludeSites) body.exclude_sites = options.excludeSites;
  if (options.timeRange) body.time_range = options.timeRange;
  return body;
}

export async function search(
  query: string,
  options: SearchOptions = {}
): Promise<SearchResponse> {
  return request<SearchResponse>(
    "/search",
    searchBody(query, options, { maxResults: 10, searchService: "google" }),
    options
  );
}

export async function news(
  query: string,
  options: NewsOptions = {}
): Promise<SearchResponse> {
  return request<SearchResponse>(
    "/news",
    searchBody(query, options, { maxResults: 10, searchService: "bing" }),
    options
  );
}

/**
 * Agentic search: Search1API picks up to five engines and a time window from a
 * natural-language query and returns at most 10 relevant results. 5 credits.
 */
export async function ask(
  query: string,
  options: RequestOptions = {}
): Promise<AskResponse> {
  return request<AskResponse>("/ask", { query }, options);
}

/**
 * Google Maps place search: one page of up to 20 businesses and places.
 * 3 credits per completed page.
 */
export async function maps(
  query: string,
  options: MapsOptions = {}
): Promise<MapsResponse> {
  const body: Record<string, unknown> = { query };
  if (options.country) body.country = options.country;
  if (options.language) body.language = options.language;
  if (options.location) body.location = options.location;
  if (options.page !== undefined) body.page = options.page;
  if (options.maxResults !== undefined) body.max_results = options.maxResults;
  return request<MapsResponse>("/maps", body, options);
}

export async function crawl(
  url: string,
  options: CrawlOptions = {}
): Promise<CrawlResponse> {
  return request<CrawlResponse>("/crawl", crawlBody(url, options.highlights, options.summary), options);
}

export async function sitemap(
  url: string,
  options: SitemapOptions = {}
): Promise<SitemapResponse> {
  const body: Record<string, unknown> = { url };
  if (options.type) body.type = options.type;
  return request<SitemapResponse>("/sitemap", body, options);
}

/**
 * Crawl several URLs in one request. Billed per URL, same as calling `crawl`
 * once per page, but with a single round trip.
 */
export async function crawlBatch(
  urls: string[],
  options: CrawlOptions = {}
): Promise<CrawlResponse[]> {
  if (!urls.length) return [];
  return request<CrawlResponse[]>(
    "/crawl",
    urls.map((url) => crawlBody(url, options.highlights, options.summary)),
    options
  );
}

/**
 * Start a whole-site crawl. Returns a task id right away; poll
 * `deepcrawlStatus` until it reports `completed` or `failed`.
 * 20 credits per task, however many pages it crawls.
 */
export async function deepcrawl(
  url: string,
  options: DeepcrawlOptions = {}
): Promise<DeepcrawlTask> {
  const body: Record<string, unknown> = { url };
  if (options.type) body.type = options.type;
  if (options.maxPages !== undefined) body.max_pages = options.maxPages;
  if (options.includePaths?.length) body.include_paths = options.includePaths;
  if (options.excludePaths?.length) body.exclude_paths = options.excludePaths;
  if (options.format) body.format = options.format;
  return request<DeepcrawlTask>("/deepcrawl", body, options);
}

/**
 * Check a deepcrawl task. Free. A task that failed is returned with
 * `status: "failed"` rather than thrown; an unknown task id throws.
 */
export async function deepcrawlStatus(
  taskId: string,
  options: RequestOptions = {}
): Promise<DeepcrawlStatusResponse> {
  const res = await send(
    `/deepcrawl/status/${encodeURIComponent(taskId)}`,
    { method: "GET" },
    options
  );
  const text = await res.text();
  if (res.ok) return JSON.parse(text) as DeepcrawlStatusResponse;

  // A failed task comes back as a 500 that still describes the task.
  let body: Partial<DeepcrawlStatusResponse> | undefined;
  try {
    body = JSON.parse(text);
  } catch {
    body = undefined;
  }
  if (body?.taskId && body.status === "failed") {
    return body as DeepcrawlStatusResponse;
  }
  throw new Error(`API error (${res.status}): ${text}`);
}

export async function trending(
  service: TrendingService,
  options: TrendingOptions = {}
): Promise<TrendingResponse> {
  return request<TrendingResponse>(
    "/trending",
    {
      search_service: service,
      max_results: options.maxResults ?? 10,
      ...(options.country ? { country: options.country } : {}),
      ...(options.woeid !== undefined ? { woeid: options.woeid } : {}),
    },
    options
  );
}

/**
 * Capture a web page, or draw an X (Twitter) post link as a post card.
 * 2 credits per image.
 */
export async function screenshot(
  url: string,
  options: ScreenshotOptions = {}
): Promise<ScreenshotResult> {
  const body: Record<string, unknown> = { url };
  if (options.format) body.format = options.format;
  if (options.quality !== undefined) body.quality = options.quality;
  if (options.fullPage !== undefined) body.full_page = options.fullPage;
  if (options.selector) body.selector = options.selector;
  if (options.viewport) {
    const { width, height, deviceScaleFactor } = options.viewport;
    body.viewport = {
      ...(width !== undefined && { width }),
      ...(height !== undefined && { height }),
      ...(deviceScaleFactor !== undefined && { device_scale_factor: deviceScaleFactor }),
    };
  }
  if (options.colorScheme) body.color_scheme = options.colorScheme;
  if (options.waitUntil) body.wait_until = options.waitUntil;
  if (options.waitForSelector) body.wait_for_selector = options.waitForSelector;
  if (options.delayMs !== undefined) body.delay_ms = options.delayMs;
  if (options.timeoutMs !== undefined) body.timeout_ms = options.timeoutMs;
  if (options.tweet) {
    const { enabled, theme, width, scale, background, showMetrics } = options.tweet;
    body.tweet = {
      ...(enabled !== undefined && { enabled }),
      ...(theme && { theme }),
      ...(width !== undefined && { width }),
      ...(scale !== undefined && { scale }),
      ...(background && { background }),
      ...(showMetrics !== undefined && { show_metrics: showMetrics }),
    };
  }

  const res = await send(
    "/screenshot",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
    options
  );
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API error (${res.status}): ${text}`);
  }
  return {
    data: new Uint8Array(await res.arrayBuffer()),
    contentType: res.headers.get("content-type")?.split(";")[0] ?? "application/octet-stream",
    requestId: res.headers.get("x-request-id") ?? undefined,
  };
}

/** Params of a Social Media API call; which ones an endpoint reads depends on the endpoint. */
export type SocialParams = Partial<Record<SocialParam, string | number>>;
/** Params of an E-commerce API call; which ones an endpoint reads depends on the endpoint. */
export type EcommerceParams = Partial<Record<EcommerceParam, string | number>>;

export interface VerticalPagination {
  /** Send as `cursor` to get the next page; null on the last page. */
  next_cursor: string | null;
  has_more: boolean;
}

/** The answer of a Social Media API or E-commerce API endpoint. */
export interface VerticalResponse<Data = Record<string, unknown>> {
  success: true;
  platform: string;
  endpoint: string;
  /** One object under its own key (`profile`, `post`, `product`, ...) or a list under `items`. */
  data: Data;
  /** Only on list endpoints. */
  pagination?: VerticalPagination;
  /** 0 for an empty list. */
  credits_used: number;
  request_id: string;
}

/**
 * A failed Social Media API or E-commerce API call. `type` is set for the
 * endpoint's own errors (`invalid_params`, `not_found`, `unknown_endpoint`,
 * `upstream_unavailable`); auth, credit and rate-limit errors only carry the
 * HTTP `status`. A failed call costs no credits.
 */
export class VerticalApiError extends Error {
  readonly status: number;
  readonly type?: string;
  /** The parsed JSON error body, when there was one. */
  readonly body?: unknown;

  constructor(message: string, status: number, type?: string, body?: unknown) {
    super(message);
    this.name = "VerticalApiError";
    this.status = status;
    this.type = type;
    this.body = body;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Reads both error shapes: the endpoint's own
 * `{ success: false, error: { type, message } }` and the API-wide
 * `{ error, message, ok: false }` used for auth, credits and rate limits.
 */
function verticalError(status: number, text: string, body: unknown): VerticalApiError {
  if (isRecord(body)) {
    const { error } = body;
    if (isRecord(error) && typeof error.message === "string") {
      const type = typeof error.type === "string" ? error.type : undefined;
      return new VerticalApiError(
        `API error (${status}${type ? ` ${type}` : ""}): ${error.message}`,
        status,
        type,
        body
      );
    }
    const message =
      typeof body.message === "string" ? body.message : typeof error === "string" ? error : undefined;
    if (message) {
      return new VerticalApiError(`API error (${status}): ${message}`, status, undefined, body);
    }
  }
  return new VerticalApiError(`API error (${status}): ${text}`, status, undefined, body);
}

async function vertical(
  category: VerticalCategory,
  platform: string,
  endpoint: string,
  params: VerticalParams,
  options: RequestOptions
): Promise<VerticalResponse> {
  // Checked against the catalog first: a wrong endpoint or param sends nothing.
  const query = new URLSearchParams(
    checkVerticalRequest(category, platform, endpoint, params)
  ).toString();
  const path = verticalPath(category, platform, endpoint);
  const res = await send(query ? `${path}?${query}` : path, { method: "GET" }, options);
  const text = await res.text();
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    body = undefined;
  }
  if (res.ok && isRecord(body) && body.success !== false && isRecord(body.data)) {
    return body as unknown as VerticalResponse;
  }
  throw verticalError(res.status, text, body);
}

/**
 * Social Media API: profiles, posts, comments, search and video transcripts
 * of one platform, e.g. `social("instagram", "user/posts", { handle: "nasa" })`.
 * `VERTICALS_CATALOG.social` lists the platforms, their endpoints and params.
 * 1 credit per call, 3 on Instagram; errors and empty lists are free.
 */
export async function social(
  platform: string,
  endpoint: string,
  params: SocialParams = {},
  options: RequestOptions = {}
): Promise<VerticalResponse> {
  return vertical("social", platform, endpoint, params, options);
}

/**
 * E-commerce API: product search, product details, offers, reviews and best
 * sellers of one store, e.g. `ecommerce("amazon", "product", { id: "B0CHX1W1XY" })`.
 * `VERTICALS_CATALOG.ecommerce` lists the platforms, their endpoints and params.
 * 1 credit per call, 2 for a Google Shopping search; errors and empty lists are free.
 */
export async function ecommerce(
  platform: string,
  endpoint: string,
  params: EcommerceParams = {},
  options: RequestOptions = {}
): Promise<VerticalResponse> {
  return vertical("ecommerce", platform, endpoint, params, options);
}
