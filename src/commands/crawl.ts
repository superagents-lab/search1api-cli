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
    .option("--include-content", "with --highlights, also return the whole page")
    .option("--json", "output raw JSON")
    .action(async (url: string, opts) => {
      if (opts.includeContent && !opts.highlights) {
        console.error("--include-content needs --highlights <query>");
        process.exit(1);
      }
      const data = await crawl(url, {
        highlights: opts.highlights
          ? { query: opts.highlights, includeContent: Boolean(opts.includeContent) }
          : undefined,
      });

      if (opts.json) {
        printJson(data);
      } else {
        printCrawlResult(data.results);
      }
    });
}
