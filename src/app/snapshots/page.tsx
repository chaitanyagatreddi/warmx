import { connection } from "next/server";
import { Suspense } from "react";
import { Chip, Tag } from "@/components/chip";
import { SignedOut } from "@/components/signed-out";
import { canSee } from "@/lib/access";
import { getViewer } from "@/lib/viewer";
import { accountId, listSnapshots } from "@/lib/warmx";

async function Snapshots({ searchParams }: { searchParams: Promise<{ account?: string }> }) {
  await connection();
  const viewer = await getViewer();
  if (!viewer.verified) {
    return <SignedOut />;
  }
  const { account } = await searchParams;
  const snapshots = (await listSnapshots()).filter((s) => canSee(viewer, s.username));
  const users = [...new Set(snapshots.map((s) => s.username))];
  const sel = users.find((u) => accountId(u) === account || u === account);
  const rows = snapshots.filter((s) => !sel || s.username === sel);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-[32px] font-bold tracking-tight">Daily snapshots</h1>
        <p className="text-[15px] text-[#a3a3a3]">One row per account per day Make ran. Karma change is against the day before.</p>
      </header>

      {users.length > 1 ? (
        <div className="flex flex-wrap gap-2">
          <Chip href="/snapshots" active={!sel}>All accounts</Chip>
          {users.map((u) => (
            <Chip key={u} href={`/snapshots?account=${accountId(u)}`} active={sel === u}>u/{u}</Chip>
          ))}
        </div>
      ) : null}

      <section aria-label="Snapshots" className="rounded-xl border border-[#262626] bg-[#141414]">
        {rows.length === 0 ? <p className="p-6 text-sm text-[#a3a3a3]">No snapshots yet. Run orca sync in Make to save the first one.</p> : null}
        {rows.map((s) => {
          // rows are newest first, so the previous day for this account is the next one in the list
          const prev = rows.find((r) => r.username === s.username && r.snapshot_date < s.snapshot_date);
          const change = s.karma !== null && prev?.karma != null ? s.karma - prev.karma : null;
          return (
            <article key={s.id} className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-[#262626] px-5 py-4 last:border-b-0">
              <div className="flex min-w-40 flex-col">
                <span className="font-medium">
                  {new Date(s.snapshot_date).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" })}
                </span>
                <span className="text-xs text-[#737373]">u/{s.username}</span>
              </div>
              <div className="flex items-baseline gap-2">
                <strong className="text-2xl tracking-tight">{s.karma?.toLocaleString() ?? "–"}</strong>
                <span className="text-xs text-[#a3a3a3]">karma</span>
                {change !== null ? <Tag tone={change > 0 ? "green" : change < 0 ? "orange" : undefined}>{change > 0 ? "+" : ""}{change}</Tag> : null}
              </div>
              <div className="flex flex-wrap gap-2">
                <Tag>{s.post_count} posts</Tag>
                <Tag>{s.comment_count} comments</Tag>
                <Tag>{s.score_total ?? 0} total score</Tag>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}

export default function SnapshotsPage(props: { searchParams: Promise<{ account?: string }> }) {
  return (
    <Suspense fallback={<p className="text-sm text-[#a3a3a3]">Loading snapshots…</p>}>
      <Snapshots {...props} />
    </Suspense>
  );
}
