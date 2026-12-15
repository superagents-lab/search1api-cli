import assert from "node:assert/strict";
import test from "node:test";

process.env.SEARCH1API_KEY = "test-key";
process.env.SEARCH1API_API_BASE = "https://api.example.test";

const { ask, crawl, deepcrawl, deepcrawlStatus, maps, news, screenshot, search, sitemap, trending } = await import(
  "../dist/sdk.js"
);

async function captureRequest(run, response, status = 200) {
  const originalFetch = globalThis.fetch;
  let captured;
  globalThis.fetch = async (input, init) => {
    captured = { input: String(input), init };
    return new Response(JSON.stringify(response), {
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

test("search maps SDK options to the Search1API request", async () => {
  const response = { results: [{ title: "A", link: "https://a.test", snippet: "B" }] };
  const { captured, result } = await captureRequest(
    () =>
      search("open source agents", {
        maxResults: 7,
        searchService: "github",
        crawlResults: 2,
        includeSites: ["github.com"],
        excludeSites: ["gist.github.com"],
        timeRange: "month",
      }),
    response
  );

  assert.deepEqual(result, response);
  assert.equal(captured.input, "https://api.example.test/search");
  assert.equal(new Headers(captured.init.headers).get("Authorization"), "Bearer test-key");
  assert.deepEqual(JSON.parse(captured.init.body), {
    query: "open source agents",
    max_results: 7,
    search_service: "github",
    crawl_results: 2,
    include_sites: ["github.com"],
    exclude_sites: ["gist.github.com"],
    time_range: "month",
  });
});

test("SDK helpers use stable endpoints and defaults", async () => {
  const cases = [
    [() => news("agents"), "/news", { query: "agents", max_results: 10, search_service: "bing", crawl_results: 0 }],
    [() => crawl("https://example.com"), "/crawl", { url: "https://example.com" }],
    [() => sitemap("https://example.com"), "/sitemap", { url: "https://example.com" }],
    [() => trending("github", { maxResults: 5 }), "/trending", { search_service: "github", max_results: 5 }],
    [() => trending("x", { maxResults: 5, country: "us" }), "/trending", { search_service: "x", max_results: 5, country: "us" }],
    [() => trending("x", { woeid: 2459115 }), "/trending", { search_service: "x", max_results: 10, woeid: 2459115 }],
  ];

  for (const [run, path, body] of cases) {
    const { captured } = await captureRequest(run, {});
    assert.equal(captured.input, `https://api.example.test${path}`);
    assert.deepEqual(JSON.parse(captured.init.body), body);
  }
});

test("search and news preserve nested metadata and top-level dates", async () => {
  const response = {
    results: [{
      title: "Thread",
      link: "https://example.com/thread",
      snippet: "Discussion",
      published_date: "2026-10-12",
      metadata: { num_comments: 0 },
    }],
  };
  for (const run of [() => search("q"), () => news("q")]) {
    const { result } = await captureRequest(run, response);
    assert.deepEqual(result, response);
    assert.equal(result.results[0].metadata.num_comments, 0);
    assert.equal("num_comments" in result.results[0], false);
  }
});

test("an explicit SDK API key overrides shared CLI credentials", async () => {
  const { captured } = await captureRequest(
    () => crawl("https://example.com", { apiKey: "plugin-key" }),
    {}
  );
  assert.equal(
    new Headers(captured.init.headers).get("Authorization"),
    "Bearer plugin-key"
  );
});

test("search sends pagination and accepts the new engines", async () => {
  for (const searchService of ["bingcn", "yandex", "grokipedia"]) {
    const { captured } = await captureRequest(
      () => search("kubernetes", { searchService, page: 2, timeRange: "week" }),
      { results: [] }
    );
    assert.deepEqual(JSON.parse(captured.init.body), {
      query: "kubernetes",
      max_results: 10,
      search_service: searchService,
      crawl_results: 0,
      page: 2,
      time_range: "week",
    });
  }
});

test("ask sends only the query to /ask", async () => {
  const response = {
    query: "recent papers on speculative decoding",
    intent: { search_query: "speculative decoding", sources: ["arxiv"], time_range: null },
    results: [],
    errors: [],
  };
  const { captured, result } = await captureRequest(
    () => ask("recent papers on speculative decoding"),
    response
  );
  assert.deepEqual(result, response);
  assert.equal(captured.input, "https://api.example.test/ask");
  assert.deepEqual(JSON.parse(captured.init.body), {
    query: "recent papers on speculative decoding",
  });
});

test("maps sends only the options that were set to /maps", async () => {
  const response = { searchParameters: { query: "coffee shops" }, results: [] };
  const { captured, result } = await captureRequest(
    () =>
      maps("coffee shops", {
        location: { latitude: 40.7455, longitude: -74.0083, zoom: 15 },
        page: 2,
        maxResults: 5,
        country: "us",
      }),
    response
  );
  assert.deepEqual(result, response);
  assert.equal(captured.input, "https://api.example.test/maps");
  assert.deepEqual(JSON.parse(captured.init.body), {
    query: "coffee shops",
    country: "us",
    location: { latitude: 40.7455, longitude: -74.0083, zoom: 15 },
    page: 2,
    max_results: 5,
  });

  const minimal = await captureRequest(() => maps("ramen in Shibuya"), response);
  assert.deepEqual(JSON.parse(minimal.captured.init.body), { query: "ramen in Shibuya" });
});

test("deepcrawl sends only the options that were set to /deepcrawl", async () => {
  const response = { taskId: "task-1", status: "queued" };
  const { captured, result } = await captureRequest(
    () =>
      deepcrawl("https://hono.dev/docs/", {
        type: "all",
        maxPages: 20,
        includePaths: ["/docs"],
        excludePaths: ["/docs/changelog"],
        format: "json",
      }),
    response,
    202
  );
  assert.deepEqual(result, response);
  assert.equal(captured.input, "https://api.example.test/deepcrawl");
  assert.equal(captured.init.method, "POST");
  assert.deepEqual(JSON.parse(captured.init.body), {
    url: "https://hono.dev/docs/",
    type: "all",
    max_pages: 20,
    include_paths: ["/docs"],
    exclude_paths: ["/docs/changelog"],
    format: "json",
  });

  const minimal = await captureRequest(
    () => deepcrawl("https://example.com", { includePaths: [] }),
    response,
    202
  );
  assert.deepEqual(JSON.parse(minimal.captured.init.body), { url: "https://example.com" });
});

test("deepcrawlStatus GETs the task and returns a failed task instead of throwing", async () => {
  const completed = { taskId: "a/b", status: "completed", format: "json", pages: [] };
  const { captured, result } = await captureRequest(() => deepcrawlStatus("a/b"), completed);
  assert.deepEqual(result, completed);
  assert.equal(captured.input, "https://api.example.test/deepcrawl/status/a%2Fb");
  assert.equal(captured.init.method, "GET");
  assert.equal(captured.init.body, undefined);
  assert.equal(new Headers(captured.init.headers).get("Authorization"), "Bearer test-key");

  const failed = { taskId: "t", status: "failed", message: "Workflow errored.", error: "boom" };
  const failure = await captureRequest(() => deepcrawlStatus("t"), failed, 500);
  assert.deepEqual(failure.result, failed);

  await assert.rejects(
    captureRequest(
      () => deepcrawlStatus("missing"),
      { taskId: "missing", status: "not_found", message: "Task not found: missing" },
      404
    ),
    /API error \(404\): .*Task not found: missing/
  );
  await assert.rejects(
    captureRequest(() => deepcrawlStatus("t"), { error: "Upstream failed" }, 502),
    /API error \(502\)/
  );
});

test("screenshot sends page and post options and returns the image bytes", async () => {
  const originalFetch = globalThis.fetch;
  let captured;
  globalThis.fetch = async (input, init) => {
    captured = { input: String(input), init };
    return new Response(new Uint8Array([1, 2, 3]), {
      headers: { "Content-Type": "image/webp", "X-Request-Id": "req_9" },
    });
  };
  try {
    const result = await screenshot("https://x.com/jack/status/20", {
      format: "webp",
      quality: 80,
      viewport: { width: 1280 },
      colorScheme: "dark",
      tweet: { background: "ocean", showMetrics: false, scale: 1 },
    });
    assert.equal(captured.input, "https://api.example.test/screenshot");
    assert.deepEqual(JSON.parse(captured.init.body), {
      url: "https://x.com/jack/status/20",
      format: "webp",
      quality: 80,
      viewport: { width: 1280 },
      color_scheme: "dark",
      tweet: { scale: 1, background: "ocean", show_metrics: false },
    });
    assert.deepEqual([...result.data], [1, 2, 3]);
    assert.equal(result.contentType, "image/webp");
    assert.equal(result.requestId, "req_9");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("screenshot throws the API error", async () => {
  const { captured } = await captureRequest(
    () => assert.rejects(screenshot("https://example.com"), /API error \(422\)/),
    { message: "Rendered image is too large" },
    422
  );
  assert.deepEqual(JSON.parse(captured.init.body), { url: "https://example.com" });
});

test("crawl sends summary in the API's shape", async () => {
  const response = { results: { title: "A", link: "https://a.test", summary: "Short." } };
  const withPrompt = await captureRequest(
    () => crawl("https://a.test", { summary: { prompt: "key points", includeContent: true } }),
    response
  );
  assert.deepEqual(JSON.parse(withPrompt.captured.init.body), {
    url: "https://a.test",
    summary: { prompt: "key points", include_content: true },
  });
  assert.equal(withPrompt.result.results.summary, "Short.");
  const plain = await captureRequest(() => crawl("https://a.test", { summary: {} }), response);
  assert.deepEqual(JSON.parse(plain.captured.init.body), { url: "https://a.test", summary: {} });
});

test("crawl sends highlights in the API's shape", async () => {
  const response = {
    results: { title: "A", link: "https://a.test", highlights: ["The answer is 42."] },
  };
  const { captured, result } = await captureRequest(
    () => crawl("https://a.test", { highlights: { query: "answer", includeContent: true } }),
    response
  );
  assert.equal(captured.input, "https://api.example.test/crawl");
  assert.deepEqual(JSON.parse(captured.init.body), {
    url: "https://a.test",
    highlights: { query: "answer", include_content: true },
  });
  assert.deepEqual(result.results.highlights, ["The answer is 42."]);

  const plain = await captureRequest(() => crawl("https://a.test"), response);
  assert.deepEqual(JSON.parse(plain.captured.init.body), { url: "https://a.test" });
});
