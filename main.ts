// Boost X daily 20261217 entrypoint.
// Summarises the four quote posts handed in POSTS.json: validates their
// shape, extracts status ids, and prints a deterministic JSON summary.
// No network access; the score itself is read by make.fun from X.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const EMBEDDED_POSTS: string[] = [
  "https://x.com/srjdnn16/status/2133724763898229004",
  "https://x.com/srjdnn16/status/2133725163053326778",
  "https://x.com/srjdnn16/status/2133725534878310677",
  "https://x.com/srjdnn16/status/2133725938001252592",
];

interface PostRef {
  url: string;
  handle: string;
  statusId: string;
}

const POST_URL = /^https:\/\/(?:x\.com|twitter\.com)\/([A-Za-z0-9_]{1,15})\/status\/(\d+)$/;

function parsePost(url: string): PostRef {
  const match = POST_URL.exec(url.trim());
  if (!match) throw new Error(`not an X post url: ${url}`);
  if (match[2].length < 10) throw new Error(`status id too short: ${url}`);
  return { url: url.trim(), handle: match[1], statusId: match[2] };
}

function loadPosts(): string[] {
  const here = dirname(fileURLToPath(import.meta.url));
  for (const candidate of [join(here, "POSTS.json"), join(process.cwd(), "POSTS.json")]) {
    try {
      const parsed = JSON.parse(readFileSync(candidate, "utf8")) as { posts?: unknown };
      if (Array.isArray(parsed.posts) && parsed.posts.every((p) => typeof p === "string")) {
        return parsed.posts as string[];
      }
    } catch {
      // fall through to the next candidate / embedded list
    }
  }
  return EMBEDDED_POSTS;
}

function summarise(urls: string[]): Record<string, unknown> {
  if (urls.length < 1 || urls.length > 4) {
    throw new Error(`expected 1..4 posts, got ${urls.length}`);
  }
  const posts = urls.map(parsePost);
  const handles = new Set(posts.map((p) => p.handle.toLowerCase()));
  if (handles.size !== 1) throw new Error("posts must come from one X account");
  const ids = posts.map((p) => p.statusId);
  if (new Set(ids).size !== ids.length) throw new Error("duplicate status id");
  const sorted = [...ids].sort((a, b) => (BigInt(a) < BigInt(b) ? -1 : 1));
  return {
    competition: "boost-x-daily-20261217-2000",
    account: posts[0].handle,
    postCount: posts.length,
    posts: posts.map((p) => p.url),
    statusIds: ids,
    earliestStatusId: sorted[0],
    latestStatusId: sorted[sorted.length - 1],
    scoreFormula: "sum over posts of likes + 2*reposts + 2*quotes (read by make.fun via FxTwitter)",
  };
}

const summary = summarise(loadPosts());
const text = JSON.stringify(summary, null, 2);
console.log(text);
const outDir = process.env.MAKEFUN_OUTPUT_DIR;
if (outDir) {
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, "summary.json"), text + "\n");
}
