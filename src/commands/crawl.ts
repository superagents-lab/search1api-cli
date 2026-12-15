import { Command } from "commander";
import { crawl } from "../sdk.js";
import { printCrawlResult, printJson } from "../output.js";

export function registerCrawlCommand(program: Command): void {
  program
    .command("crawl <url>")
    .description("Extract content from a URL")
    .option(
      "-q, --highlights <query>",
      "return only the passages that answer this query, verbatim (+2 credits per page)"
    )
    .option(
      "-s, --summary [prompt]",
      "return a short summary of the page; optional prompt says what to focus on (+2 credits per page)"
    )
    .option("--include-content", "with --highlights or --summary, also return the whole page")
    .option("--json", "output raw JSON")
    .action(async (url: string, opts) => {
      if (opts.includeContent && !opts.highlights && !opts.summary) {
        console.error("--include-content needs --highlights <query> or --summary");
        process.exit(1);
      }
      const data = await crawl(url, {
        highlights: opts.highlights
          ? { query: opts.highlights, includeContent: Boolean(opts.includeContent) }
          : undefined,
        summary: opts.summary
          ? {
              prompt: typeof opts.summary === "string" ? opts.summary : undefined,
              includeContent: Boolean(opts.includeContent),
            }
          : undefined,
      });

      if (opts.json) {
        printJson(data);
      } else {
        printCrawlResult(data.results);
      }
    });
}
