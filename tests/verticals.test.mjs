// `s1 social` and `s1 ecommerce`: the endpoint catalog, the SDK calls and the
// commands' help, local validation and output.
import assert from "node:assert/strict";
import { execFile, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

process.env.SEARCH1API_KEY = "test-key";
process.env.SEARCH1API_API_BASE = "https://api.example.test";

const { VERTICALS_CATALOG, VERTICAL_PARAMS, VerticalApiError, ecommerce, social, verticalCredits } =
  await import("../dist/sdk.js");
const { checkVerticalRequest, describeCategory, describePlatform, describeVerticalCredits } = await import(
  "../dist/verticals.js"
);

const cliPath = fileURLToPath(new URL("../dist/index.js", import.meta.url));

function runCli(...args) {
  const { SEARCH1API_KEY: _key, SEARCH1API_API_BASE: _base, ...env } = process.env;
  return spawnSync(process.execPath, [cliPath, ...args], {
    encoding: "utf8",
    env: {
      ...env,
      NO_UPDATE_NOTIFIER: "1",
      NO_COLOR: "1",
      // No credentials: a call that reached the API would fail on auth instead.
      SEARCH1API_CONFIG_DIR: mkdtempSync(join(tmpdir(), "s1-config-")),
    },
  });
}

async function captureRequest(run, response, status = 200) {
  const originalFetch = globalThis.fetch;
  let captured;
  globalThis.fetch = async (input, init) => {
    captured = { input: String(input), init };
    return new Response(typeof response === "string" ? response : JSON.stringify(response), {
      status,
      headers: { "Content-Type": "application/json" },
    });
  };
  try {
    const result = await run();
    return { captured, result };
  } finally {
    globalThis.fetch = originalFetch;
  }
}

const envelope = (platform, endpoint, data, extra = {}) => ({
  success: true,
  platform,
  endpoint,
  data,
  credits_used: 1,
  request_id: "req_1",
  ...extra,
});

test("every catalog endpoint only uses params its command has an option for", () => {
  for (const [category, platforms] of Object.entries(VERTICALS_CATALOG)) {
    const known = VERTICAL_PARAMS[category];
    for (const [platform, spec] of Object.entries(platforms)) {
      assert.match(platform, /^[a-z][a-z0-9_]*$/);
      assert.ok(Object.keys(spec.endpoints).length > 0, `${platform} has no endpoints`);
      for (const [name, endpoint] of Object.entries(spec.endpoints)) {
        const where = `${category} ${platform} ${name}`;
        assert.match(name, /^[a-z]+(?:\/[a-z]+)*$/, where);
        const params = [...endpoint.needs, ...(endpoint.optional ?? [])];
        assert.equal(new Set(params).size, params.length, `${where} repeats a param`);
        for (const param of params) assert.ok(known.includes(param), `${where}: no --${param} option`);
        for (const param of Object.keys({ ...endpoint.values, ...endpoint.hints })) {
          assert.ok(params.includes(param), `${where} describes ${param}, which it does not take`);
        }
      }
    }
  }
});

test("credits follow the price list", () => {
  assert.equal(verticalCredits("social", "instagram", "profile"), 3);
  assert.equal(verticalCredits("social", "instagram", "post/comments"), 3);
  assert.equal(verticalCredits("social", "x", "search"), 1);
  assert.equal(verticalCredits("ecommerce", "google_shopping", "search"), 2);
  assert.equal(verticalCredits("ecommerce", "amazon", "search"), 1);
  assert.equal(describeVerticalCredits("social"), "1 credit per call, 3 on Instagram");
  assert.equal(describeVerticalCredits("ecommerce"), "1 credit per call, 2 for a Google Shopping search");
});

test("a call is checked against the catalog before anything is sent", () => {
  assert.deepEqual(checkVerticalRequest("social", "instagram", "user/posts", { handle: " @nasa ", cursor: "" }), {
    handle: "@nasa",
  });
  assert.deepEqual(checkVerticalRequest("social", "x", "search", { query: "ai", sort: "TOP" }), {
    query: "ai",
    sort: "top",
  });
  assert.deepEqual(checkVerticalRequest("ecommerce", "amazon", "bestsellers", { category: "electronics", type: "new_releases" }), {
    category: "electronics",
    type: "new_releases",
  });
  // A paged e-commerce endpoint takes the next page as --page or --cursor.
  assert.deepEqual(checkVerticalRequest("ecommerce", "amazon", "search", { query: "hub", cursor: "2" }), {
    query: "hub",
    cursor: "2",
  });
  assert.deepEqual(checkVerticalRequest("ecommerce", "walmart", "search", { query: "tv", page: 3 }), {
    query: "tv",
    page: "3",
  });

  const fails = (args, pattern) => assert.throws(() => checkVerticalRequest(...args), pattern);
  fails(["social", "myspace", "profile", { handle: "a" }], /Unknown social platform "myspace"\. Platforms: x, instagram/);
  fails(["social", "instagram", "reels", { handle: "a" }], /Instagram has no endpoint "reels"[\s\S]*user\/posts\s+--handle <handle> \| --url <url>/);
  fails(["ecommerce", "wayfair", "search", { query: "sofa" }], /Wayfair has no endpoint "search"[\s\S]*product\s+--url <url>/);
  fails(["social", "instagram", "profile", {}], /instagram profile needs handle or url\.\nUsage: s1 social instagram profile --handle <handle> \| --url <url>/);
  fails(["social", "instagram", "post/comments", { id: "abc", cursor: "x" }], /instagram post\/comments does not take cursor/);
  fails(["social", "youtube", "search", { query: "a", cursor: "x" }], /youtube search does not take cursor/);
  fails(["ecommerce", "myntra", "search", { query: "a", page: 2 }], /myntra search does not take page/);
  fails(["ecommerce", "amazon", "search/suggestions", { query: "a", country: "de" }], /does not take country/);
  fails(["social", "reddit", "post/comments", { url: "https://reddit.com/x", sort: "hot" }], /sort must be one of: best, top, new, controversial, old, qa/);
  fails(["ecommerce", "amazon", "bestsellers", { category: "electronics", type: "trending" }], /type must be one of: bestsellers, new_releases/);
  fails(["ecommerce", "amazon", "bestsellers", { country: "de" }], /amazon bestsellers needs category or url/);
  fails(["ecommerce", "amazon", "search", { query: "a", page: "two" }], /page must be a whole number/);
  // Names that exist on Object.prototype are not platforms or endpoints.
  fails(["social", "constructor", "profile", {}], /Unknown social platform/);
  fails(["social", "x", "toString", {}], /X has no endpoint/);
});

test("help text lists platforms, endpoints, params and prices", () => {
  const all = describeCategory("social");
  assert.match(all, /^ {2}instagram\s+search, reels\/search, profile, user\/posts, post, post\/comments$/m);
  assert.match(all, /Credits: 1 credit per call, 3 on Instagram\. Errors and empty lists are free\./);

  const reddit = describePlatform("social", "reddit");
  assert.match(reddit, /^Reddit endpoints, 1 credit per call \(errors and empty lists are free\):/);
  assert.match(reddit, /search\s+--query <query> {2}\[--sort relevance\|hot\|top\|new\|comments\] \[--time hour\|day\|week\|month\|year\|all\] \[--cursor <cursor>\]/);
  assert.match(describePlatform("social", "instagram"), /^Instagram endpoints, 3 credits per call/);
  assert.match(describePlatform("ecommerce", "google_shopping"), /^Google Shopping endpoints, 2 credits per call/);
  assert.match(describePlatform("ecommerce", "amazon"), /product\s+--url <url> \| --id <ASIN> {2}\[--country <country>\]/);
  assert.equal(describePlatform("ecommerce", "nowhere"), "");
});

test("social sends a GET with the params in the query string", async () => {
  const response = envelope("instagram", "user/posts", { items: [{ id: "1" }] }, {
    pagination: { next_cursor: "abc", has_more: true },
    credits_used: 3,
  });
  const { captured, result } = await captureRequest(
    () => social("instagram", "user/posts", { handle: "nasa", cursor: "a b&c" }),
    response
  );
  assert.deepEqual(result, response);
  assert.equal(captured.input, "https://api.example.test/social/instagram/user/posts?handle=nasa&cursor=a+b%26c");
  assert.equal(captured.init.method, "GET");
  assert.equal(captured.init.body, undefined);
  assert.equal(new Headers(captured.init.headers).get("Authorization"), "Bearer test-key");
});

test("ecommerce sends a GET with the params in the query string", async () => {
  const response = envelope("amazon", "product", { product: { id: "B0CHX1W1XY" } });
  const { captured, result } = await captureRequest(
    () => ecommerce("amazon", "product", { id: "B0CHX1W1XY", country: "de" }, { apiKey: "other-key" }),
    response
  );
  assert.deepEqual(result, response);
  assert.equal(captured.input, "https://api.example.test/ecommerce/amazon/product?id=B0CHX1W1XY&country=de");
  assert.equal(new Headers(captured.init.headers).get("Authorization"), "Bearer other-key");

});

test("a call the catalog rejects sends no request", async () => {
  const { captured } = await captureRequest(
    () => assert.rejects(social("instagram", "profile", {}), /needs handle or url/),
    {}
  );
  assert.equal(captured, undefined);
});

test("both API error shapes become a VerticalApiError", async () => {
  // The endpoint's own errors.
  const notFound = { success: false, error: { type: "not_found", message: "account not found" }, credits_used: 0 };
  await captureRequest(
    () =>
      assert.rejects(social("instagram", "profile", { handle: "nobody" }), (error) => {
        assert.ok(error instanceof VerticalApiError);
        assert.equal(error.message, "API error (404 not_found): account not found");
        assert.equal(error.status, 404);
        assert.equal(error.type, "not_found");
        assert.deepEqual(error.body, notFound);
        return true;
      }),
    notFound,
    404
  );
  await captureRequest(
    () =>
      assert.rejects(
        ecommerce("amazon", "search", { query: "hub" }),
        /^VerticalApiError: API error \(502 upstream_unavailable\): The data source did not answer\./
      ),
    { success: false, error: { type: "upstream_unavailable", message: "The data source did not answer." }, credits_used: 0 },
    502
  );

  // Auth, credit and rate-limit errors, shared by the whole API.
  for (const [status, message] of [[401, "Invalid API key"], [402, "Insufficient credits"], [429, "Too many requests"]]) {
    await captureRequest(
      () =>
        assert.rejects(social("x", "profile", { handle: "nasa" }), (error) => {
          assert.ok(error instanceof VerticalApiError);
          assert.equal(error.message, `API error (${status}): ${message}`);
          assert.equal(error.status, status);
          assert.equal(error.type, undefined);
          return true;
        }),
      { error: message, message, ok: false },
      status
    );
  }

  // Anything else keeps the response text.
  await captureRequest(
    () => assert.rejects(social("x", "profile", { handle: "nasa" }), /API error \(503\): <html>down<\/html>/),
    "<html>down</html>",
    503
  );
  // A 200 that is not an answer is an error too.
  await captureRequest(
    () => assert.rejects(social("x", "profile", { handle: "nasa" }), /API error \(200 not_found\): gone/),
    { success: false, error: { type: "not_found", message: "gone" }, credits_used: 0 }
  );
});

test("the endpoint tables in the README and the agent skill match the catalog", () => {
  const flag = (spec, name) => {
    const values = spec.values?.[name];
    const hint = spec.hints?.[name];
    const detail = values ? ` (${values.map((value) => `\`${value}\``).join(", ")})` : hint ? ` (${hint})` : "";
    return `\`--${name}\`${detail}`;
  };
  for (const file of ["README.md", "skills/search1api/SKILL.md"]) {
    const text = readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
    const documented = new Set(
      [...text.matchAll(/^\| `([a-z_]+)` \| `([a-z/]+)` \|.*$/gm)].map((row) => row[0])
    );
    const expected = [];
    for (const platforms of Object.values(VERTICALS_CATALOG)) {
      for (const [platform, { endpoints }] of Object.entries(platforms)) {
        for (const [name, spec] of Object.entries(endpoints)) {
          const needs = spec.needs.map((param) => flag(spec, param)).join(" or ");
          const optional = (spec.optional ?? []).map((param) => flag(spec, param)).join(", ");
          expected.push(`| \`${platform}\` | \`${name}\` | ${needs} | ${optional} |`);
        }
      }
    }
    for (const row of expected) assert.ok(documented.has(row), `${file} is missing or has an outdated row:\n${row}`);
    for (const row of documented) assert.ok(expected.includes(row), `${file} documents a row the catalog does not have:\n${row}`);
  }
});

test("s1 --help and each command's help show the catalog", () => {
  const top = runCli("--help");
  assert.equal(top.status, 0, top.stderr);
  assert.match(top.stdout, /social \[options\] <platform> <endpoint>\s+.*\(1 credit per call, 3 on Instagram\)/);
  assert.match(top.stdout, /ecommerce \[options\] <platform> <endpoint>\s+.*\(1 credit per call, 2 for a Google Shopping search\)/);

  const socialHelp = runCli("social", "--help");
  assert.equal(socialHelp.status, 0, socialHelp.stderr);
  for (const param of VERTICAL_PARAMS.social) assert.match(socialHelp.stdout, new RegExp(`--${param} <`));
  assert.match(socialHelp.stdout, /--json/);
  assert.match(socialHelp.stdout, /Platforms and their endpoints:/);
  for (const platform of Object.keys(VERTICALS_CATALOG.social)) {
    assert.match(socialHelp.stdout, new RegExp(`^  ${platform}\\s`, "m"));
  }
  assert.match(socialHelp.stdout, /errors and empty lists are\s+free/i);

  const ecommerceHelp = runCli("ecommerce", "--help");
  assert.equal(ecommerceHelp.status, 0, ecommerceHelp.stderr);
  for (const param of VERTICAL_PARAMS.ecommerce) assert.match(ecommerceHelp.stdout, new RegExp(`--${param} <`));
  for (const platform of Object.keys(VERTICALS_CATALOG.ecommerce)) {
    assert.match(ecommerceHelp.stdout, new RegExp(`^  ${platform}\\s`, "m"));
  }

  const instagram = runCli("social", "instagram", "--help");
  assert.equal(instagram.status, 0, instagram.stderr);
  assert.match(instagram.stdout, /Instagram endpoints, 3 credits per call/);
  assert.match(instagram.stdout, /user\/posts\s+--handle <handle> \| --url <url> {2}\[--cursor <cursor>\]/);
  assert.doesNotMatch(instagram.stdout, /Platforms and their endpoints:/);

  const amazon = runCli("ecommerce", "amazon", "product", "--help");
  assert.equal(amazon.status, 0, amazon.stderr);
  assert.match(amazon.stdout, /Amazon endpoints, 1 credit per call/);
  assert.match(amazon.stdout, /bestsellers\s+--category <category> \| --url <url>/);
});

test("a wrong platform, endpoint or option fails before the API is called", () => {
  const cases = [
    [["social", "instagram"], /missing required argument 'endpoint'[\s\S]*Instagram endpoints, 3 credits per call/],
    [["ecommerce"], /missing required argument 'platform'[\s\S]*Platforms and their endpoints:/],
    [["social", "instagram", "reels", "--handle", "nasa"], /Error: Instagram has no endpoint "reels"\.[\s\S]*post\/comments/],
    [["social", "myspace", "profile", "--handle", "tom"], /Error: Unknown social platform "myspace"\. Platforms: x, instagram, facebook/],
    [["ecommerce", "amazon", "product"], /Error: amazon product needs url or id\.\nUsage: s1 ecommerce amazon product --url <url> \| --id <ASIN>/],
    [["social", "youtube", "search", "--query", "cats", "--cursor", "abc"], /Error: youtube search does not take cursor\./],
    [["social", "x", "search", "--query", "cats", "--sort", "oldest"], /Error: sort must be one of: latest, top/],
    [["social", "instagram", "profile", "--country", "us"], /Error: instagram profile does not take country\./],
    [["social", "instagram", "profile", "--bogus", "us"], /unknown option '--bogus'/],
  ];
  for (const [args, pattern] of cases) {
    const result = runCli(...args);
    assert.equal(result.status, 1, args.join(" "));
    assert.match(result.stderr, pattern, args.join(" "));
    assert.doesNotMatch(result.stderr, /API error|s1 login|API key/i, args.join(" "));
  }
});

// The commands against a local server that answers like the API.
const author = { id: "11", handle: "nasa", name: "NASA", verified: true };
const ANSWERS = {
  "/social/instagram/profile": envelope("instagram", "profile", {
    profile: {
      id: "528817151", handle: "nasa", name: "NASA", bio: "Exploring the universe.", verified: true,
      url: "https://www.instagram.com/nasa/", followers_count: 97000000, following_count: 77, posts_count: 4321,
    },
  }, { credits_used: 3 }),
  "/social/x/user/posts": envelope("x", "user/posts", {
    items: [
      { id: "1", url: "https://x.com/nasa/status/1", text: `Liftoff!\n\nArtemis is on its way. ${"x".repeat(400)}`,
        created_at: "2026-12-01T10:00:00Z", author, like_count: 12000, comment_count: 340, view_count: 1500000 },
      { id: "2", url: "https://x.com/nasa/status/2", text: "Second post", author, like_count: 0 },
    ],
  }, { pagination: { next_cursor: "abc:DEF_123", has_more: true } }),
  "/social/youtube/video/transcript": envelope("youtube", "video/transcript", {
    transcript: {
      video_id: "abc12345678", url: "https://www.youtube.com/watch?v=abc12345678", language: "en",
      text: "Hello and welcome. Today we look at rockets.",
      items: [{ start_seconds: 0, duration_seconds: 2, text: "Hello and welcome." }],
    },
  }),
  "/social/reddit/post": envelope("reddit", "post", {
    post: { id: "abc", url: "https://www.reddit.com/r/test/comments/abc/x/", title: "A question", text: "Body text",
      subreddit: "test", author: { handle: "alice" }, like_count: 10, comment_count: 2 },
    comments: [{ id: "c1", text: "First!", author: { handle: "bob" }, like_count: 3, reply_count: 0 }],
  }),
  "/ecommerce/amazon/search": envelope("amazon", "search", {
    total_results: 20000,
    items: [
      { position: 1, id: "B0CHX1W1XY", url: "https://www.amazon.com/dp/B0CHX1W1XY", title: "USB-C Hub, 7-in-1",
        price: { amount: 19.99, currency: "USD", raw: "$19.99" }, original_price: { amount: 29.99, currency: "USD", raw: "$29.99" },
        rating: 4.6, reviews_count: 51234, sponsored: true, badges: ["Overall Pick"] },
      { position: 2, id: "B000000002", url: "https://www.amazon.com/dp/B000000002", title: "Other hub",
        price: { amount: 9.5, currency: "USD" }, sponsored: false },
    ],
  }, { pagination: { next_cursor: "2", has_more: true } }),
  "/ecommerce/amazon/product": envelope("amazon", "product", {
    product: { id: "B0CHX1W1XY", url: "https://www.amazon.com/dp/B0CHX1W1XY", title: "USB-C Hub, 7-in-1", brand: "Acme",
      price: { amount: 19.99, currency: "USD", raw: "$19.99" }, rating: 4.6, reviews_count: 51234, availability: "In Stock",
      seller: { name: "Acme Direct" }, features: ["7 ports", "4K HDMI"], specifications: { Color: "Gray" } },
  }),
  "/ecommerce/amazon/product/offers": envelope("amazon", "product/offers", {
    product: { id: "B0CHX1W1XY", url: "https://www.amazon.com/dp/B0CHX1W1XY", title: "USB-C Hub" },
    items: [{ position: 1, price: { amount: 19.99, currency: "USD", raw: "$19.99" }, condition: "New",
      seller: { id: "A1", name: "Acme Direct", rating: 4.8, ratings_count: 1200 } }],
  }, { pagination: { next_cursor: null, has_more: false } }),
  "/ecommerce/walmart/product/reviews": envelope("walmart", "product/reviews", {
    items: [{ id: "r1", title: "Great", text: "Works well.", rating: 5, author: "Sam", verified: true }],
  }, { pagination: { next_cursor: "2", has_more: true } }),
  "/ecommerce/amazon/search/suggestions": envelope("amazon", "search/suggestions", {
    items: [{ query: "usb c hub" }, { query: "usb c cable" }],
  }, { pagination: { next_cursor: null, has_more: false } }),
  "/ecommerce/etsy/search": envelope("etsy", "search", { items: [] }, {
    pagination: { next_cursor: null, has_more: false },
    credits_used: 0,
  }),
};

async function withApi(run) {
  const requests = [];
  const server = createServer((req, res) => {
    const url = new URL(req.url, "http://localhost");
    requests.push({ method: req.method, path: url.pathname, query: Object.fromEntries(url.searchParams), auth: req.headers.authorization });
    const reply = (status, body) => {
      res.writeHead(status, { "Content-Type": "application/json" });
      res.end(JSON.stringify(body));
    };
    if (url.searchParams.get("handle") === "nobody") {
      return reply(404, { success: false, error: { type: "not_found", message: "account not found" }, credits_used: 0 });
    }
    if (url.searchParams.get("handle") === "broke") {
      return reply(402, { error: "Insufficient credits", message: "Insufficient credits", ok: false });
    }
    const answer = ANSWERS[url.pathname];
    return answer ? reply(200, answer) : reply(404, { success: false, error: { type: "unknown_endpoint", message: "This endpoint does not exist." }, credits_used: 0 });
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const s1 = (...args) =>
    new Promise((resolve) => {
      execFile(
        process.execPath,
        [cliPath, ...args],
        {
          encoding: "utf8",
          env: {
            ...process.env,
            NO_UPDATE_NOTIFIER: "1",
            NO_COLOR: "1",
            SEARCH1API_KEY: "test-key",
            SEARCH1API_API_BASE: base,
            SEARCH1API_CONFIG_DIR: mkdtempSync(join(tmpdir(), "s1-config-")),
          },
        },
        (error, stdout, stderr) => resolve({ status: error ? error.code : 0, stdout, stderr })
      );
    });
  try {
    await run(s1, requests);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test("s1 social prints profiles, post lists with the next cursor, and transcripts", async () => {
  await withApi(async (s1, requests) => {
    const profile = await s1("social", "instagram", "profile", "--handle", "nasa");
    assert.equal(profile.status, 0, profile.stderr);
    assert.deepEqual(requests.at(-1), {
      method: "GET",
      path: "/social/instagram/profile",
      query: { handle: "nasa" },
      auth: "Bearer test-key",
    });
    assert.match(profile.stdout, /^NASA \(@nasa\) ✓\nExploring the universe\.\n97,000,000 followers · 77 following · 4,321 posts\nhttps:\/\/www\.instagram\.com\/nasa\/\n\n3 credits used · request req_1\n$/);

    // Platform and endpoint are case-insensitive; options go out as query params.
    const posts = await s1("social", "X", "User/Posts", "--handle", "nasa", "--cursor", "prev page");
    assert.equal(posts.status, 0, posts.stderr);
    assert.deepEqual(requests.at(-1).path, "/social/x/user/posts");
    assert.deepEqual(requests.at(-1).query, { handle: "nasa", cursor: "prev page" });
    assert.match(posts.stdout, /^1\. NASA \(@nasa\) ✓ · 2026-12-01T10:00:00Z\nLiftoff! Artemis is on its way\. x+…\n12,000 likes · 340 comments · 1,500,000 views\nhttps:\/\/x\.com\/nasa\/status\/1\n\n2\. NASA \(@nasa\) ✓\nSecond post\n0 likes\n/);
    assert.match(posts.stdout, /\n\nNext page: --cursor abc:DEF_123\n1 credit used · request req_1\n$/);

    const transcript = await s1("social", "youtube", "video/transcript", "--id", "abc12345678", "--language", "en");
    assert.equal(transcript.status, 0, transcript.stderr);
    assert.deepEqual(requests.at(-1).query, { id: "abc12345678", language: "en" });
    assert.match(transcript.stdout, /^https:\/\/www\.youtube\.com\/watch\?v=abc12345678 · en\n\nHello and welcome\. Today we look at rockets\.\n/);

    const post = await s1("social", "reddit", "post", "--url", "https://www.reddit.com/r/test/comments/abc/x/");
    assert.equal(post.status, 0, post.stderr);
    assert.match(post.stdout, /^A question\n@alice · r\/test\nBody text\n10 likes · 2 comments\n[^\n]+\n\nComments\n\n1\. @bob\nFirst!\n3 likes · 0 replies\n\n1 credit used/);
  });
});

test("s1 ecommerce prints product lists with the next page, products, offers and reviews", async () => {
  await withApi(async (s1, requests) => {
    const search = await s1("ecommerce", "amazon", "search", "--query", "usb-c hub", "--country", "de", "--sort", "rating");
    assert.equal(search.status, 0, search.stderr);
    assert.deepEqual(requests.at(-1), {
      method: "GET",
      path: "/ecommerce/amazon/search",
      query: { query: "usb-c hub", country: "de", sort: "rating" },
      auth: "Bearer test-key",
    });
    assert.match(search.stdout, /^total results: 20,000\n\n1\. USB-C Hub, 7-in-1 \[sponsored\]\n\$19\.99 \(was \$29\.99\) · 4\.6★ \(51,234\) · Overall Pick\nhttps:\/\/www\.amazon\.com\/dp\/B0CHX1W1XY\n\n2\. Other hub\n9\.5 USD\n/);
    assert.match(search.stdout, /\n\nNext page: --page 2\n1 credit used · request req_1\n$/);

    const product = await s1("ecommerce", "amazon", "product", "--id", "B0CHX1W1XY");
    assert.equal(product.status, 0, product.stderr);
    assert.match(product.stdout, /^USB-C Hub, 7-in-1\n\$19\.99 · 4\.6★ \(51,234\) · In Stock\nBrand: Acme · Seller: Acme Direct\nhttps:\/\/www\.amazon\.com\/dp\/B0CHX1W1XY\n\n- 7 ports\n- 4K HDMI\n\nColor: Gray\n/);

    const offers = await s1("ecommerce", "amazon", "product/offers", "--id", "B0CHX1W1XY");
    assert.match(offers.stdout, /^product: USB-C Hub \(B0CHX1W1XY\)\n[^\n]+\n\n1\. \$19\.99 · New · Acme Direct · 4\.8★ \(1,200\)\n/);
    assert.doesNotMatch(offers.stdout, /Next page/);

    const reviews = await s1("ecommerce", "walmart", "product/reviews", "--id", "123", "--page", "1");
    assert.match(reviews.stdout, /^1\. 5★ Great\nSam · verified\nWorks well\.\n\nNext page: --page 2\n/);

    const suggestions = await s1("ecommerce", "amazon", "search/suggestions", "--query", "usb");
    assert.match(suggestions.stdout, /^1\. usb c hub\n2\. usb c cable\n\n1 credit used/);

    const empty = await s1("ecommerce", "etsy", "search", "--query", "nothing like this");
    assert.equal(empty.status, 0, empty.stderr);
    assert.match(empty.stdout, /^No results\.\n\n0 credits used/);
  });
});

test("--json prints the raw response, and API errors end the command", async () => {
  await withApi(async (s1) => {
    const json = await s1("social", "x", "user/posts", "--handle", "nasa", "--json");
    assert.equal(json.status, 0, json.stderr);
    assert.deepEqual(JSON.parse(json.stdout), ANSWERS["/social/x/user/posts"]);

    const missing = await s1("social", "instagram", "profile", "--handle", "nobody");
    assert.equal(missing.status, 1);
    assert.equal(missing.stdout, "");
    assert.match(missing.stderr, /^Error: API error \(404 not_found\): account not found\n/);

    const broke = await s1("social", "instagram", "profile", "--handle", "broke", "--json");
    assert.equal(broke.status, 1);
    assert.match(broke.stderr, /^Error: API error \(402\): Insufficient credits\n/);
  });
});
