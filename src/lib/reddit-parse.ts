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

function findListing(value: unknown): Json | null {
  const parsed = parseMaybeJson(value);
  const record = asRecord(parsed);
  if (!record) {
    return null;
  }
  if (Array.isArray(record.children)) {
    return record;
  }
  if (record.data) {
    const nested = findListing(record.data);
    if (nested) {
      return nested;
    }
  }
  return null;
}

function findAbout(value: unknown): Json | null {
  const parsed = parseMaybeJson(value);
  const record = asRecord(parsed);
  if (!record) {
    return null;
  }
  if (typeof record.name === "string" || typeof record.total_karma === "number" || typeof record.link_karma === "number") {
    return record;
  }
  if (record.data) {
    return findAbout(record.data);
  }
  return null;
}

function asString(value: unknown): string | null {
  return typeof value === "string" && value.trim() !== "" ? value : null;
}

function asNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function permalinkUrl(permalink: string): string {
  if (permalink.startsWith("http://") || permalink.startsWith("https://")) {
    return permalink;
  }
  return `https://www.reddit.com${permalink.startsWith("/") ? permalink : `/${permalink}`}`;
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

export type ParsedProfile = {
  username: string | null;
  karma: number | null;
  createdUtc: number | null;
};

export function parsePosts(payload: unknown): ParsedPost[] {
  const listing = findListing(payload);
  if (!listing || !Array.isArray(listing.children)) {
    throw new Error("Composio post listing did not include Reddit children.");
  }
  const posts: ParsedPost[] = [];
  for (const child of listing.children) {
    const item = asRecord(asRecord(child)?.data) ?? asRecord(child);
    if (!item) {
      continue;
    }
    const redditId = asString(item.name) ?? (asString(item.id) ? `t3_${asString(item.id)}` : null);
    const subreddit = asString(item.subreddit);
    const title = asString(item.title);
    const permalink = asString(item.permalink);
    const created = asNumber(item.created_utc);
    if (!redditId || !subreddit || !title || !permalink || created === null) {
      continue;
    }
    posts.push({
      redditId,
      subreddit,
      postedAt: new Date(created * 1000).toISOString(),
      title,
      permalink: permalinkUrl(permalink),
      score: asNumber(item.score),
      commentCount: asNumber(item.num_comments),
    });
  }
  return posts;
}

export function parseComments(payload: unknown): ParsedComment[] {
  const listing = findListing(payload);
  if (!listing || !Array.isArray(listing.children)) {
    throw new Error("Composio comment listing did not include Reddit children.");
  }
  const comments: ParsedComment[] = [];
  for (const child of listing.children) {
    const item = asRecord(asRecord(child)?.data) ?? asRecord(child);
    if (!item) {
      continue;
    }
    const redditId = asString(item.name) ?? (asString(item.id) ? `t1_${asString(item.id)}` : null);
    const subreddit = asString(item.subreddit);
    const permalink = asString(item.permalink);
    const created = asNumber(item.created_utc);
    if (!redditId || !subreddit || !permalink || created === null) {
      continue;
    }
    comments.push({
      redditId,
      subreddit,
      commentedAt: new Date(created * 1000).toISOString(),
      parentPostId: asString(item.link_id),
      parentTitle: asString(item.link_title),
      permalink: permalinkUrl(permalink),
      score: asNumber(item.score),
      replyCount: null,
    });
  }
  return comments;
}

export function parseProfile(payload: unknown): ParsedProfile {
  const about = findAbout(payload);
  if (!about) {
    throw new Error("Composio profile response did not include Reddit user fields.");
  }
  const linkKarma = asNumber(about.link_karma);
  const commentKarma = asNumber(about.comment_karma);
  const totalKarma = asNumber(about.total_karma);
  return {
    username: asString(about.name),
    karma: totalKarma ?? (linkKarma !== null || commentKarma !== null ? (linkKarma ?? 0) + (commentKarma ?? 0) : null),
    createdUtc: asNumber(about.created_utc),
  };
}
