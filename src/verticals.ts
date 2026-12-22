/**
 * The per-platform data endpoints behind `s1 social` and `s1 ecommerce`:
 * `GET /{social|ecommerce}/{platform}/{endpoint}`.
 *
 * VERTICALS_CATALOG is the one list of what exists. Local validation, the
 * help text of both commands and the SDK's `social()` / `ecommerce()` checks
 * are all built from it. To add or drop an endpoint, edit the constant and
 * the endpoint tables in README.md and skills/search1api/SKILL.md.
 */

export type VerticalCategory = "social" | "ecommerce";

/** Query params each family accepts; the CLI has one `--<param>` option per entry. */
export const VERTICAL_PARAMS = {
  social: ["handle", "url", "id", "query", "cursor", "sort", "time", "language", "name", "country", "woeid"],
  ecommerce: ["url", "id", "query", "country", "page", "sort", "category", "type", "language", "cursor"],
} as const;

export type SocialParam = (typeof VERTICAL_PARAMS)["social"][number];
export type EcommerceParam = (typeof VERTICAL_PARAMS)["ecommerce"][number];
export type VerticalParam = SocialParam | EcommerceParam;
export type VerticalParams = Partial<Record<VerticalParam, string | number>>;

interface EndpointSpec<Param extends string = string> {
  /** The call must carry at least one of these; empty when nothing is required. */
  needs: readonly Param[];
  /** Other params the endpoint reads. */
  optional?: readonly Param[];
  /** Params that only take these values. */
  values?: Partial<Record<Param, readonly string[]>>;
  /** Shown next to a param in help, e.g. a range or what an id is. */
  hints?: Partial<Record<Param, string>>;
  /** One line shown under the endpoint in help. */
  note?: string;
  /** Credits per call, when not the platform's price. */
  credits?: number;
}

interface PlatformSpec<Param extends string = string> {
  /** Name used in prose, such as "Google Shopping". */
  label: string;
  /** Credits per call on this platform, when not DEFAULT_CREDITS. */
  credits?: number;
  /** One line shown under the platform's endpoints in help. */
  note?: string;
  endpoints: Record<string, EndpointSpec<Param>>;
}

type Platforms<Param extends string = string> = Record<string, PlatformSpec<Param>>;

/** Credits per call unless a platform or endpoint says otherwise. */
export const DEFAULT_CREDITS = 1;

const REDDIT_TIMES = ["hour", "day", "week", "month", "year", "all"] as const;

export const VERTICALS_CATALOG = {
  social: {
    x: {
      label: "X",
      endpoints: {
        "search": { needs: ["query"], optional: ["sort", "cursor"], values: { sort: ["latest", "top"] } },
        "profile": { needs: ["handle", "url"] },
        "user/posts": { needs: ["handle", "url"], optional: ["cursor"] },
        "post": { needs: ["url", "id"] },
        "post/replies": { needs: ["url", "id"], optional: ["cursor"] },
        "post/thread": { needs: ["url", "id"] },
        "trends": { needs: [], optional: ["country", "woeid"] },
      },
    },
    instagram: {
      label: "Instagram",
      credits: 3,
      endpoints: {
        "search": { needs: ["query"], note: "Accounts by name or username, one page of up to 20." },
        "reels/search": { needs: ["query"], optional: ["cursor"] },
        "profile": { needs: ["handle", "url"] },
        "user/posts": { needs: ["handle", "url"], optional: ["cursor"] },
        "post": { needs: ["url", "id"], hints: { id: "shortcode" }, note: "Returns no media URLs." },
        "post/comments": { needs: ["url", "id"], hints: { id: "shortcode" }, note: "One page of comments." },
      },
    },
    facebook: {
      label: "Facebook",
      endpoints: {
        "profile": { needs: ["url", "id", "handle"] },
        "profile/posts": { needs: ["url", "id", "handle"], optional: ["cursor"], note: "Returns about 3 posts per page." },
      },
    },
    tiktok: {
      label: "TikTok",
      endpoints: {
        "profile": { needs: ["handle", "url"] },
        "video": { needs: ["url", "id"], optional: ["handle"] },
      },
    },
    youtube: {
      label: "YouTube",
      endpoints: {
        "search": {
          needs: ["query"],
          optional: ["time"],
          values: { time: ["day", "week", "month", "year"] },
          note: "One page of results.",
        },
        "channel": { needs: ["handle", "url", "id"] },
        "video": { needs: ["url", "id"] },
        "video/transcript": { needs: ["url", "id"], optional: ["language"], hints: { language: "default en" } },
        "video/comments": {
          needs: ["url", "id"],
          optional: ["cursor"],
          note: "Pass a comment's replies_cursor as --cursor to read its replies.",
        },
      },
    },
    reddit: {
      label: "Reddit",
      endpoints: {
        "search": {
          needs: ["query"],
          optional: ["sort", "time", "cursor"],
          values: { sort: ["relevance", "hot", "top", "new", "comments"], time: REDDIT_TIMES },
          note: "--time works with --sort top, and alone it means top.",
        },
        "subreddit": {
          needs: ["name", "url"],
          optional: ["sort", "time", "cursor"],
          values: { sort: ["hot", "new", "top", "rising"], time: REDDIT_TIMES },
          note: "--time works with --sort top, and alone it means top.",
        },
        "post": { needs: ["url"], note: "The post with its top comments." },
        "post/comments": {
          needs: ["url"],
          optional: ["sort", "cursor"],
          values: { sort: ["best", "top", "new", "controversial", "old", "qa"] },
        },
      },
    },
  },
  ecommerce: {
    amazon: {
      label: "Amazon",
      note: "Countries: us, gb (uk), ca, de, fr, it, es, nl, be, se, pl, tr, jp, in, au, mx, br, ae, sa, eg.",
      endpoints: {
        "search": {
          needs: ["query"],
          optional: ["country", "page", "sort"],
          values: { sort: ["relevance", "price_asc", "price_desc", "rating", "newest", "best_sellers"] },
          hints: { page: "1-20" },
        },
        "search/suggestions": { needs: ["query"], note: "US marketplace only." },
        "product": {
          needs: ["url", "id"],
          optional: ["country"],
          hints: { id: "ASIN" },
          note: "Carries top_reviews when the product page shows them.",
        },
        "product/offers": { needs: ["url", "id"], optional: ["country"], hints: { id: "ASIN" } },
        "bestsellers": {
          needs: ["category", "url"],
          optional: ["country", "type", "page"],
          values: {
            type: ["bestsellers", "new_releases", "movers_and_shakers", "most_wished_for", "most_gifted"],
          },
          hints: { page: "1-2" },
          note: "--category is a department (electronics), a node id or department/node; a list's subcategories carry these ids.",
        },
      },
    },
    walmart: {
      label: "Walmart",
      note: "US only.",
      endpoints: {
        "search": { needs: ["query", "url"], optional: ["page"] },
        "product": { needs: ["url", "id"] },
        "product/reviews": {
          needs: ["url", "id"],
          optional: ["page", "sort"],
          values: { sort: ["relevance", "newest"] },
        },
      },
    },
    ebay: {
      label: "eBay",
      note: "Countries: us, uk, de, fr, it, es, au, ca, ie, at, ch, nl, be, pl, hk, sg, my, ph.",
      endpoints: {
        "search": { needs: ["query", "url"], optional: ["page", "country"] },
        "product": { needs: ["url", "id"], optional: ["country"] },
      },
    },
    etsy: {
      label: "Etsy",
      endpoints: {
        "search": { needs: ["query"], optional: ["page"] },
        "product": { needs: ["url", "id"] },
      },
    },
    flipkart: {
      label: "Flipkart",
      endpoints: {
        "search": { needs: ["query", "url"], optional: ["page"] },
        "product": { needs: ["url"] },
      },
    },
    myntra: {
      label: "Myntra",
      endpoints: {
        "search": { needs: ["query", "url"], note: "One page of results." },
        "product": { needs: ["url"] },
      },
    },
    google_shopping: {
      label: "Google Shopping",
      endpoints: {
        "search": { needs: ["query"], optional: ["country", "language", "page"], credits: 2 },
      },
    },
    wayfair: {
      label: "Wayfair",
      endpoints: {
        "product": { needs: ["url"] },
      },
    },
  },
} as const satisfies {
  social: Platforms<SocialParam>;
  ecommerce: Platforms<EcommerceParam>;
};

// Everything below reads the catalog; nothing below needs editing when an
// endpoint is added or dropped.

const COMMANDS: Record<VerticalCategory, string> = {
  social: "s1 social",
  ecommerce: "s1 ecommerce",
};

function platformsOf(category: VerticalCategory): Platforms {
  return VERTICALS_CATALOG[category];
}

/** Platform ids of a category, in catalog order. */
export function verticalPlatforms(category: VerticalCategory): string[] {
  return Object.keys(platformsOf(category));
}

/** Endpoint names of one platform, in catalog order; empty for an unknown platform. */
export function verticalEndpoints(category: VerticalCategory, platform: string): string[] {
  const spec = findPlatform(category, platform);
  return spec ? Object.keys(spec.endpoints) : [];
}

function findPlatform(category: VerticalCategory, platform: string): PlatformSpec | undefined {
  const platforms = platformsOf(category);
  return Object.hasOwn(platforms, platform) ? platforms[platform] : undefined;
}

function findEndpoint(
  category: VerticalCategory,
  platform: string,
  endpoint: string
): EndpointSpec | undefined {
  const spec = findPlatform(category, platform);
  return spec && Object.hasOwn(spec.endpoints, endpoint) ? spec.endpoints[endpoint] : undefined;
}

/**
 * Params an endpoint reads, needed ones first. A paged e-commerce endpoint
 * also takes `cursor`: the `pagination.next_cursor` of a page is the next
 * page number.
 */
function acceptedParams(category: VerticalCategory, spec: EndpointSpec): string[] {
  const names = [...spec.needs, ...(spec.optional ?? [])];
  if (category === "ecommerce" && names.includes("page") && !names.includes("cursor")) {
    names.push("cursor");
  }
  return names;
}

/** Credits one call of an endpoint costs when it returns data. */
export function verticalCredits(
  category: VerticalCategory,
  platform: string,
  endpoint: string
): number {
  return (
    findEndpoint(category, platform, endpoint)?.credits ??
    findPlatform(category, platform)?.credits ??
    DEFAULT_CREDITS
  );
}

const plural = (credits: number): string => `${credits} ${credits === 1 ? "credit" : "credits"}`;

function list(words: readonly string[], conjunction: string): string {
  if (words.length <= 1) return words.join("");
  return `${words.slice(0, -1).join(", ")} ${conjunction} ${words[words.length - 1]}`;
}

/** "1 credit per call, 3 on Instagram": the prices of a category, with every exception to the default. */
export function describeVerticalCredits(category: VerticalCategory): string {
  const exceptions: string[] = [];
  for (const spec of Object.values(platformsOf(category))) {
    if (spec.credits !== undefined && spec.credits !== DEFAULT_CREDITS) {
      exceptions.push(`${spec.credits} on ${spec.label}`);
    }
    for (const [name, endpoint] of Object.entries(spec.endpoints)) {
      if (endpoint.credits !== undefined && endpoint.credits !== (spec.credits ?? DEFAULT_CREDITS)) {
        exceptions.push(`${endpoint.credits} for a ${spec.label} ${name}`);
      }
    }
  }
  return [`${plural(DEFAULT_CREDITS)} per call`, ...exceptions].join(", ");
}

/** "X, Instagram and Reddit": the platforms of a category, for prose. */
export function verticalPlatformLabels(category: VerticalCategory): string {
  return list(
    Object.values(platformsOf(category)).map((platform) => platform.label),
    "and"
  );
}

/** `--sort latest|top`, `--id <shortcode>`, `--query <query>`. */
function describeParam(spec: EndpointSpec, name: string): string {
  const values = spec.values?.[name];
  if (values) return `--${name} ${values.join("|")}`;
  const hint = spec.hints?.[name];
  return `--${name} <${hint ?? name}>`;
}

/** `--handle <handle> | --url <url>  [--cursor <cursor>]`: what one endpoint needs, then also reads. */
function describeParams(spec: EndpointSpec): string {
  const needs = spec.needs.map((name) => describeParam(spec, name)).join(" | ");
  // `cursor` as an alias of `page` is accepted but not advertised.
  const optional = (spec.optional ?? []).map((name) => `[${describeParam(spec, name)}]`).join(" ");
  return [needs, optional].filter(Boolean).join("  ") || "no options";
}

/** One line per endpoint of a platform, with its params, notes and price. */
export function describePlatform(category: VerticalCategory, platform: string): string {
  const spec = findPlatform(category, platform);
  if (!spec) return "";
  const names = Object.keys(spec.endpoints);
  const width = Math.max(...names.map((name) => name.length));
  const prices = names.map((name) => verticalCredits(category, platform, name));
  // One price for the whole platform goes in the header; otherwise each
  // endpoint that differs from the usual price says its own.
  const usual = prices.every((credits) => credits === prices[0])
    ? prices[0]
    : spec.credits ?? DEFAULT_CREDITS;
  const lines: string[] = [];
  names.forEach((name, index) => {
    const endpoint = spec.endpoints[name];
    const price = prices[index] !== usual ? `  (${plural(prices[index])})` : "";
    lines.push(`  ${name.padEnd(width)}  ${describeParams(endpoint)}${price}`);
    if (endpoint.note) lines.push(`  ${" ".repeat(width)}  ${endpoint.note}`);
  });
  const header = `${spec.label} endpoints, ${plural(usual)} per call (errors and empty lists are free):`;
  return [header, ...lines, ...(spec.note ? ["", spec.note] : [])].join("\n");
}

/** Every platform of a category with its endpoint names, and the prices. */
export function describeCategory(category: VerticalCategory): string {
  const platforms = Object.entries(platformsOf(category));
  const width = Math.max(...platforms.map(([platform]) => platform.length));
  const lines = platforms.map(
    ([platform, spec]) => `  ${platform.padEnd(width)}  ${Object.keys(spec.endpoints).join(", ")}`
  );
  return [
    "Platforms and their endpoints:",
    ...lines,
    "",
    `Credits: ${describeVerticalCredits(category)}. Errors and empty lists are free.`,
    `Run "${COMMANDS[category]} <platform> --help" for a platform's endpoints and the options each one takes.`,
  ].join("\n");
}

/**
 * Checks a call against the catalog before it is sent, so a wrong platform,
 * endpoint or option costs no request: throws an Error that names what is
 * available. Returns the params to send, without empty values.
 */
export function checkVerticalRequest(
  category: VerticalCategory,
  platform: string,
  endpoint: string,
  params: VerticalParams = {}
): Record<string, string> {
  const command = COMMANDS[category];
  const platformSpec = findPlatform(category, platform);
  if (!platformSpec) {
    throw new Error(
      `Unknown ${category} platform "${platform}". Platforms: ${verticalPlatforms(category).join(", ")}. ` +
        `Run "${command} --help" for their endpoints.`
    );
  }
  const name = endpoint.replace(/^\/+|\/+$/g, "");
  const spec = findEndpoint(category, platform, name);
  if (!spec) {
    throw new Error(
      `${platformSpec.label} has no endpoint "${endpoint}".\n\n${describePlatform(category, platform)}`
    );
  }

  const sent: Record<string, string> = {};
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue;
    const text = String(value).trim();
    if (text) sent[key] = text;
  }

  const accepted = acceptedParams(category, spec);
  const usage = `${command} ${platform} ${name} ${describeParams(spec)}`;
  const unused = Object.keys(sent).filter((key) => !accepted.includes(key));
  if (unused.length > 0) {
    throw new Error(
      `${platform} ${name} does not take ${list(unused, "or")}.\nUsage: ${usage}`
    );
  }
  if (spec.needs.length > 0 && !spec.needs.some((key) => key in sent)) {
    throw new Error(
      `${platform} ${name} needs ${list(spec.needs, "or")}.\nUsage: ${usage}`
    );
  }
  for (const [key, allowed] of Object.entries(spec.values ?? {})) {
    if (!(key in sent) || !allowed) continue;
    const value = sent[key].toLowerCase();
    if (!allowed.includes(value)) {
      throw new Error(`${key} must be one of: ${allowed.join(", ")}`);
    }
    sent[key] = value;
  }
  if ("page" in sent && !/^[1-9]\d*$/.test(sent.page)) {
    throw new Error("page must be a whole number, starting at 1");
  }
  return sent;
}

/** `/social/instagram/user/posts`: the request path of a catalog endpoint. */
export function verticalPath(category: VerticalCategory, platform: string, endpoint: string): string {
  return `/${category}/${platform}/${endpoint.replace(/^\/+|\/+$/g, "")}`;
}
