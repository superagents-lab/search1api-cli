import { Command } from "commander";
import { ecommerce, social, type VerticalCategory } from "../sdk.js";
import { printJson, printVerticalResult } from "../output.js";
import {
  VERTICAL_PARAMS,
  describeCategory,
  describePlatform,
  describeVerticalCredits,
  verticalPlatformLabels,
  verticalPlatforms,
  type VerticalParams,
} from "../verticals.js";

interface CommandCopy {
  /** One line for `s1 --help`. */
  summary: string;
  /** What the command returns, before the platform names. */
  description: string;
  /** `--<param>` placeholder and description, for every param of the family. */
  options: Record<string, readonly [placeholder: string, description: string]>;
  examples: string[];
}

const COPY: Record<VerticalCategory, CommandCopy> = {
  social: {
    summary: "Profiles, posts, comments and video transcripts from social platforms",
    description: "Social Media API: profiles, posts, comments, search and video transcripts from",
    options: {
      handle: ["<handle>", "account handle, with or without @"],
      url: ["<url>", "public URL of the profile, post, video, channel or subreddit"],
      id: ["<id>", "ID of the post, video, channel or page"],
      query: ["<text>", "search phrase"],
      cursor: ["<cursor>", "next page: the cursor printed under the previous page"],
      sort: ["<order>", "sort order; the values depend on the endpoint"],
      time: ["<range>", "time window; the values depend on the endpoint"],
      language: ["<code>", "transcript language, e.g. en"],
      name: ["<name>", "subreddit name, with or without r/"],
      country: ["<code>", "X trends: two-letter country code, e.g. us (worldwide when omitted)"],
      woeid: ["<woeid>", "X trends: Yahoo WOEID of a country or city, e.g. 2459115 (New York)"],
    },
    examples: [
      "s1 social instagram profile --handle nasa",
      "s1 social x user/posts --handle nasa",
      "s1 social youtube video/transcript --url https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      's1 social reddit search --query "mechanical keyboards" --sort top --time month',
    ],
  },
  ecommerce: {
    summary: "Product search, details, offers and reviews from online stores",
    description: "E-commerce API: product search, product details, offers, reviews and best sellers from",
    options: {
      url: ["<url>", "URL of the product, search results page or best-seller list"],
      id: ["<id>", "product ID (the ASIN on Amazon)"],
      query: ["<text>", "search phrase"],
      country: ["<code>", "two-letter country of the marketplace (default us)"],
      page: ["<number>", "results page, starting at 1"],
      sort: ["<order>", "sort order; the values depend on the endpoint"],
      category: ["<id>", "Amazon best sellers: department or category, e.g. electronics"],
      type: ["<list>", "Amazon best sellers: which list, e.g. new_releases"],
      language: ["<code>", "result language, e.g. en"],
      cursor: ["<cursor>", "same as --page: the next page printed under the previous one"],
    },
    examples: [
      's1 ecommerce amazon search --query "usb-c hub" --sort rating',
      "s1 ecommerce amazon product --id B0CHX1W1XY --country de",
      "s1 ecommerce walmart product/reviews --url https://www.walmart.com/ip/123456789 --sort newest",
      's1 ecommerce google_shopping search --query "standing desk" --country gb',
    ],
  },
};

const CALLS = { social, ecommerce };

function registerVerticalCommand(program: Command, category: VerticalCategory): void {
  const copy = COPY[category];
  const command = program
    .command(`${category} <platform> <endpoint>`)
    .summary(`${copy.summary} (${describeVerticalCredits(category)})`)
    .description(
      `${copy.description} ${verticalPlatformLabels(category)}.\n` +
        `${describeVerticalCredits(category)}; errors and empty lists are free.`
    );

  for (const param of VERTICAL_PARAMS[category]) {
    const [placeholder, description] = copy.options[param];
    command.option(`--${param} ${placeholder}`, description);
  }

  command
    .option("--json", "output the raw API response")
    // A missing platform or endpoint prints the help below, which lists them.
    .showHelpAfterError(true)
    .addHelpText("after", (context) => {
      // Operands typed so far: `s1 social instagram --help` asks about Instagram.
      const platform = context.command.args.find((arg) => !arg.startsWith("-"));
      const known = platform !== undefined && verticalPlatforms(category).includes(platform);
      const catalog = known ? describePlatform(category, platform) : describeCategory(category);
      return `\n${catalog}\n\nExamples:\n${copy.examples.map((example) => `  ${example}`).join("\n")}`;
    })
    .action(async (platform: string, endpoint: string, opts) => {
      const params: VerticalParams = {};
      for (const param of VERTICAL_PARAMS[category]) {
        if (opts[param] !== undefined) params[param] = opts[param];
      }

      const data = await CALLS[category](platform.toLowerCase(), endpoint.toLowerCase(), params);

      if (opts.json) {
        printJson(data);
      } else {
        printVerticalResult(data, category === "ecommerce" ? "--page" : "--cursor");
      }
    });
}

export function registerSocialCommand(program: Command): void {
  registerVerticalCommand(program, "social");
}

export function registerEcommerceCommand(program: Command): void {
  registerVerticalCommand(program, "ecommerce");
}
