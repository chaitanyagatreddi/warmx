import { connection } from "next/server";
import { Suspense } from "react";
import { Chip, RedditIcon, Tag } from "@/components/chip";
import { SignedOut } from "@/components/signed-out";
import { safeHttpUrl } from "@/lib/http";
import { canSee } from "@/lib/access";
import { getViewer } from "@/lib/viewer";
import { accountId, listActions, listComments, listPosts } from "@/lib/warmx";

type Params = { type?: string; account?: string; sub?: string; q?: string };

const REMOVED = /\[\s*(removed|deleted)|removed by (moderator|reddit)/i;
const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

async function Activity({ searchParams }: { searchParams: Promise<Params> }) {
  await connection();
  const viewer = await getViewer();
  if (!viewer.verified) {
    return <SignedOut />;
  }
  const p = await searchParams;
  const [posts, comments, actions] = await Promise.all([listPosts(), listComments(), listActions()]);
  const all = [
    ...posts.map((x) => ({ kind: "Post", id: x.reddit_id, user: x.username, sub: x.subreddit, at: x.posted_at, title: x.title, link: x.permalink, score: x.score })),
    ...comments.map((x) => ({ kind: "Comment", id: x.reddit_id, user: x.username, sub: x.subreddit, at: x.commented_at, title: x.parent_title ?? "Comment", link: x.permalink, score: x.score })),
    ...actions.map((x) => ({
      kind: x.kind === "upvote" ? "Upvote" : x.kind === "join" ? "Join" : "Share",
      id: `${x.username}:${x.kind}:${x.target}`,
      user: x.username,
      sub: x.subreddit ?? (x.kind === "join" ? x.target : ""),
      at: x.at,
      title: x.kind === "join" ? `Joined r/${x.target}` : `${x.kind === "upvote" ? "Upvoted" : "Shared"} ${x.target.startsWith("t1_") ? "a comment" : "a post"}`,
      link: x.link ?? "",
      score: null as number | null,
    })),
  ].filter((i) => canSee(viewer, i.user)).sort((a, b) => b.at.localeCompare(a.at));

  const users = [...new Set(all.map((i) => i.user))];
  // ?account is the id Home uses (acct_...), so the page follows the account picked on Home.
  const sel = users.find((u) => accountId(u) === p.account || u === p.account);
  const mine = sel ? all.filter((i) => i.user === sel) : all;
  const subCounts = new Map<string, number>();
  for (const i of mine) subCounts.set(i.sub, (subCounts.get(i.sub) ?? 0) + 1);
  const subs = [...subCounts].sort((a, b) => b[1] - a[1]).slice(0, 8);

  const items = mine.filter(
    (i) =>
      (!p.type || i.kind.toLowerCase() === p.type) &&
      (!sel || i.user === sel) &&
      (!p.sub || i.sub === p.sub) &&
      (!p.q || i.title.toLowerCase().includes(p.q.toLowerCase())),
  );
  const href = (change: Params) => {
    const q = new URLSearchParams(Object.entries({ ...p, ...change }).filter(([, v]) => v) as [string, string][]);
    return q.size ? `/activity?${q}` : "/activity";
  };

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-[32px] font-bold tracking-tight">Stored activity</h1>
        <p className="text-[15px] text-[#a3a3a3]">
          {mine.filter((i) => i.kind === "Post").length} posts and {mine.filter((i) => i.kind === "Comment").length} comments saved by orca{sel ? ` for u/${sel}` : ""}. Removed or deleted items are kept and marked.
        </p>
      </header>

      <div className="flex flex-col gap-3">
        <form action="/activity" className="max-w-md">
          {Object.entries(p).filter(([k, v]) => k !== "q" && v).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
          <label htmlFor="q" className="sr-only">Search titles</label>
          <input
            id="q"
            name="q"
            type="search"
            defaultValue={p.q}
            placeholder="Search titles"
            className="min-h-11 w-full rounded-lg border border-[#262626] bg-[#141414] px-4 text-[15px] text-white placeholder:text-[#737373] focus:border-[#ff4500] focus:outline-none"
          />
        </form>
        <div className="flex flex-wrap gap-2">
          <Chip href={href({ type: undefined })} active={!p.type}>All {mine.length}</Chip>
          <Chip href={href({ type: "post" })} active={p.type === "post"}>Posts {mine.filter((i) => i.kind === "Post").length}</Chip>
          <Chip href={href({ type: "comment" })} active={p.type === "comment"}>Comments {mine.filter((i) => i.kind === "Comment").length}</Chip>
          <Chip href={href({ type: "upvote" })} active={p.type === "upvote"}>Upvotes given {mine.filter((i) => i.kind === "Upvote").length}</Chip>
          <Chip href={href({ type: "join" })} active={p.type === "join"}>Joined {mine.filter((i) => i.kind === "Join").length}</Chip>
          {users.length > 1
            ? users.map((u) => (
                <Chip key={u} href={href({ account: sel === u ? undefined : accountId(u) })} active={sel === u}>u/{u}</Chip>
              ))
            : null}
        </div>
        <div className="flex flex-wrap gap-2">
          {subs.map(([s, n]) => (
            <Chip key={s} href={href({ sub: p.sub === s ? undefined : s })} active={p.sub === s}>r/{s} <span className="text-[#737373]">{n}</span></Chip>
          ))}
        </div>
      </div>

      <section aria-label="Activity" className="rounded-xl border border-[#262626] bg-[#141414]">
        {items.length === 0 ? <p className="p-6 text-sm text-[#a3a3a3]">Nothing matches these filters.</p> : null}
        {items.map((i) => {
          const link = safeHttpUrl(i.link);
          return (
            <article key={i.id} className="flex items-center gap-4 border-b border-[#262626] px-5 py-4 last:border-b-0">
              <div className="flex min-w-0 flex-1 flex-col gap-2">
              {link ? (
                <a href={link} className="font-medium text-white hover:text-[#ff6a33]">{i.title}</a>
              ) : (
                <span className="font-medium">{i.title}</span>
              )}
              <div className="flex flex-wrap items-center gap-2">
                <Tag tone={i.kind === "Post" ? "orange" : undefined}>{i.kind}</Tag>
                <Tag>r/{i.sub}</Tag>
                {i.score !== null ? <Tag>{i.score} {i.score === 1 ? "upvote" : "upvotes"}</Tag> : null}
                {REMOVED.test(i.title) ? <Tag tone="orange">Removed thread</Tag> : null}
                <span className="text-xs text-[#737373]">{day(i.at)}{users.length > 1 ? ` · u/${i.user}` : ""}</span>
              </div>
              </div>
              {link ? (
                <a href={link} className="hidden min-h-9 shrink-0 items-center gap-2 rounded-full bg-white px-4 text-xs font-semibold text-black hover:bg-[#e5e5e5] sm:inline-flex">
                  <RedditIcon />
                  Open on Reddit
                </a>
              ) : null}
            </article>
          );
        })}
      </section>
    </div>
  );
}

export default function ActivityPage(props: { searchParams: Promise<Params> }) {
  return (
    <Suspense fallback={<p className="text-sm text-[#a3a3a3]">Loading stored activity…</p>}>
      <Activity {...props} />
    </Suspense>
  );
}
