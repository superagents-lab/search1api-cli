import chalk from "chalk";
import { Command } from "commander";
import { writeFileSync } from "node:fs";
import {
  screenshot,
  type ScreenshotFormat,
  type ScreenshotOptions,
  type TweetBackground,
} from "../sdk.js";
import { printJson } from "../output.js";

// Limits the API enforces; checked here so a bad option costs no credits.
const FORMATS: ScreenshotFormat[] = ["png", "jpeg", "webp"];
const BACKGROUNDS: TweetBackground[] = ["none", "light", "dark", "sunset", "ocean", "forest", "candy"];
const X_POST_URL =
  /^https?:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/(?:[A-Za-z0-9_]{1,15}|i(?:\/web)?)\/status(?:es)?\/(\d{1,25})(?:[/?#]|$)/i;
const EXTENSIONS: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

function parseInteger(value: string, flag: string, min: number, max: number): number {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < min || parsed > max) {
    throw new Error(`${flag} must be an integer between ${min} and ${max}`);
  }
  return parsed;
}

function oneOf<T extends string>(value: string, allowed: readonly T[], flag: string): T {
  if (!(allowed as readonly string[]).includes(value)) {
    throw new Error(`${flag} must be one of: ${allowed.join(", ")}`);
  }
  return value as T;
}

/** tweet-<id>.png for an X post, otherwise screenshot-<host>.png. */
export function defaultFileName(url: string, extension: string): string {
  const postId = X_POST_URL.exec(url.trim())?.[1];
  if (postId) return `tweet-${postId}.${extension}`;
  let host = "page";
  try {
    host = new URL(url).hostname.replace(/^www\./, "").replace(/[^a-z0-9.-]/gi, "-") || host;
  } catch {
    // The API rejects the URL; keep the generic name.
  }
  return `screenshot-${host}.${extension}`;
}

export function registerScreenshotCommand(program: Command): void {
  program
    .command("screenshot <url>")
    .description("Screenshot a web page, or turn an X post link into an image of the post (2 credits)")
    .option("-o, --output <file>", "where to save the image (default screenshot-<host>.<ext> or tweet-<id>.<ext>)")
    .option("-f, --format <format>", `image format: ${FORMATS.join(", ")} (default png)`)
    .option("--quality <number>", "1-100, jpeg and webp only")
    .option("--full-page", "capture the whole scrollable page")
    .option("--selector <css>", "capture one element instead of the screen")
    .option("--width <pixels>", "browser window width, 320-2560 (default 1440)")
    .option("--height <pixels>", "browser window height, 200-1440 (default 900)")
    .option("--dark", "dark color scheme for the page, or a dark post card")
    .option("--background <name>", `X posts: background around the card: ${BACKGROUNDS.join(", ")} (default none)`)
    .option("--no-metrics", "X posts: hide reply, repost, like and view counts")
    .option("--card-width <pixels>", "X posts: card width, 300-1000 (default 550)")
    .option("--scale <number>", "X posts: pixel density, 1-3 (default 2)")
    .option("--browser", "X posts: capture x.com in the browser instead of drawing a post card")
    .option("--json", "print where the image was saved as JSON")
    .action(async (url: string, opts) => {
      const options: ScreenshotOptions = {};
      if (opts.format) options.format = oneOf(opts.format, FORMATS, "--format");
      if (opts.quality !== undefined) {
        if (options.format !== "jpeg" && options.format !== "webp") {
          throw new Error("--quality needs --format jpeg or webp");
        }
        options.quality = parseInteger(opts.quality, "--quality", 1, 100);
      }
      if (opts.fullPage && opts.selector) {
        throw new Error("--selector cannot be combined with --full-page");
      }
      if (opts.fullPage) options.fullPage = true;
      if (opts.selector) options.selector = opts.selector;
      if (opts.width !== undefined || opts.height !== undefined) {
        options.viewport = {
          ...(opts.width !== undefined && { width: parseInteger(opts.width, "--width", 320, 2560) }),
          ...(opts.height !== undefined && { height: parseInteger(opts.height, "--height", 200, 1440) }),
        };
      }
      if (opts.dark) options.colorScheme = "dark";

      const isPost = X_POST_URL.test(url.trim());
      const tweet: NonNullable<ScreenshotOptions["tweet"]> = {};
      if (opts.background) tweet.background = oneOf(opts.background, BACKGROUNDS, "--background");
      if (opts.metrics === false) tweet.showMetrics = false;
      if (opts.cardWidth !== undefined) tweet.width = parseInteger(opts.cardWidth, "--card-width", 300, 1000);
      if (opts.scale !== undefined) tweet.scale = parseInteger(opts.scale, "--scale", 1, 3);
      if (opts.browser) tweet.enabled = false;
      if (isPost && Object.keys(tweet).length > 0) options.tweet = tweet;

      const image = await screenshot(url, options);
      const extension = EXTENSIONS[image.contentType] ?? options.format ?? "png";
      const file = opts.output ?? defaultFileName(url, extension);
      writeFileSync(file, image.data);

      const kind = isPost && !opts.browser ? "x_post" : "page";
      if (opts.json) {
        printJson({
          file,
          kind,
          content_type: image.contentType,
          bytes: image.data.byteLength,
          ...(image.requestId && { request_id: image.requestId }),
        });
      } else {
        const size = `${(image.data.byteLength / 1024).toFixed(1)} KB`;
        console.log(`${chalk.green("Saved")} ${file} ${chalk.dim(`(${size}, ${kind === "x_post" ? "post card" : "page"})`)}`);
      }
    });
}
