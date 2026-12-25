type Json = Record<string, unknown>;

function asRecord(value: unknown): Json | null {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? (value as Json) : null;
}

function parseMaybeJson(value: unknown): unknown {
  if (typeof value !== "string") {
    return value;
  }
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return value;
  }
}

function asString(value: unknown): string | null {
  return typeof value === "string" && value.trim() !== "" ? value : null;
}

function asNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export type ParsedPost = {
  redditId: string;
  subreddit: string;
  postedAt: string;
  title: string;
  permalink: string;
  score: number | null;
  commentCount: number | null;
};

export type ParsedComment = {
  redditId: string;
  subreddit: string;
  commentedAt: string;
  parentPostId: string | null;
  parentTitle: string | null;
  permalink: string;
  score: number | null;
  replyCount: number | null;
};

/**
 * A Monid run response, as Make passes it on. Crawl4AI's /reddit/user puts posts and comments in output.rows;
 * AnyAPI's /reddit.profile puts karma in output.data.
 */
export function parseMonidRun(payload: unknown): {
  posts: ParsedPost[];
  comments: ParsedComment[];
  karma: number | null;
  incomplete: string | null;
} {
  const run = asRecord(parseMaybeJson(payload));
  const output = asRecord(run?.output);
  if (!run || !output) {
    throw new Error("This is not a Monid run response with an output.");
  }
  if (run.status !== undefined && run.status !== "COMPLETED") {
    throw new Error(`The Monid run did not complete (status ${String(run.status)}).`);
  }
  const posts: ParsedPost[] = [];
  const comments: ParsedComment[] = [];
  for (const raw of Array.isArray(output.rows) ? output.rows : []) {
    const row = asRecord(raw);
    const id = asString(row?.id);
    const subreddit = asString(row?.subreddit);
    const created = asString(row?.created);
    const url = asString(row?.url);
    if (!row || !id || !subreddit || !created || !url || Number.isNaN(Date.parse(created))) {
      continue;
    }
    const at = new Date(created).toISOString();
    if (row.kind === "post") {
      posts.push({
        redditId: `t3_${id}`,
        subreddit,
        postedAt: at,
        title: asString(row.title) ?? "",
        permalink: url,
        score: asNumber(row.score),
        commentCount: asNumber(row.comments),
      });
    } else if (row.kind === "comment") {
      const thread = /\/comments\/([a-z0-9]+)\//i.exec(url);
      comments.push({
        redditId: `t1_${id}`,
        subreddit,
        commentedAt: at,
        parentPostId: thread ? `t3_${thread[1]}` : null,
        parentTitle: asString(row.title),
        permalink: url,
        score: asNumber(row.score),
        replyCount: null,
      });
    }
  }
  const profile = asRecord(output.data);
  const postKarma = asNumber(profile?.postKarma);
  const commentKarma = asNumber(profile?.commentKarma);
  const karma =
    asNumber(profile?.karma) ?? (postKarma !== null || commentKarma !== null ? (postKarma ?? 0) + (commentKarma ?? 0) : null);
  // Crawl4AI can come back short without an error: its notes then say a page "did not come" (seen 25 Dec 2026).
  const meta = asRecord(asRecord(output.data)?.meta);
  const warnings = Array.isArray(meta?.warnings) ? meta.warnings.filter((w): w is string => typeof w === "string") : [];
  const missing = warnings.find((w) => /did not come|without reddit's page/i.test(w));
  const incomplete = meta?.partial === true ? "Monid marked the run partial." : missing ? `A page was missing: ${missing}` : null;
  return { posts, comments, karma, incomplete };
}
