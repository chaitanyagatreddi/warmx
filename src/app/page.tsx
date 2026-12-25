import { connection } from "next/server";
import { Suspense } from "react";
import { AddAccountForm } from "@/components/add-account-form";
import { SignedOut } from "@/components/signed-out";
import { SyncButton } from "@/components/sync-button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { describeComposioConnection, getComposioStatus } from "@/lib/composio";
import { safeHttpUrl } from "@/lib/http";
import { getViewer } from "@/lib/viewer";
import { getLatestSyncRuns, getOverview } from "@/lib/warmx";

async function Overview() {
  await connection();
  const viewer = await getViewer();
  if (!viewer.verified) {
    return <SignedOut />;
  }
  const [{ accounts, accountCount, remainingSlots, postCount, commentCount, snapshotCount }, composio, latestSyncs, connectionNote] =
    await Promise.all([
      getOverview(),
      Promise.resolve(getComposioStatus()),
      getLatestSyncRuns(),
      describeComposioConnection(),
    ]);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-[1.75rem] font-normal tracking-tight text-foreground">Warmup capture</h1>
        <p className="max-w-2xl text-base text-muted-foreground">
          WarmX can track up to 5 Reddit accounts for now. It stores post and comment IDs, permalinks,
          timestamps, and daily snapshots. Sync stores the first page of posts and comments only.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Tracked accounts</CardTitle>
            <CardDescription>
              {accountCount} of 5 accounts. The first account is u/Careful-Assistant481.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {accounts.map((account) => {
              const profileUrl = safeHttpUrl(account.profile_url);
              return (
                <div key={account.id} className="space-y-2 rounded-lg border p-3">
                  <p className="font-medium">u/{account.username}</p>
                  {profileUrl ? (
                    <a
                      href={profileUrl}
                      className="text-sm text-muted-foreground underline-offset-4 hover:underline"
                    >
                      {account.profile_url}
                    </a>
                  ) : (
                    <p className="text-sm text-muted-foreground">{account.profile_url}</p>
                  )}
                  <p className="text-sm text-muted-foreground">
                    {account.postCount} posts, {account.commentCount} comments, {account.snapshotCount}{" "}
                    snapshots
                  </p>
                  {latestSyncs[account.id]?.status === "error" && latestSyncs[account.id]?.error ? (
                    <p className="text-sm text-destructive">Last sync failed: {latestSyncs[account.id]?.error}</p>
                  ) : null}
                  <SyncButton enabled={composio.liveFetchEnabled} accountId={account.id} />
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Add an account</CardTitle>
            <CardDescription>
              Paste a Reddit profile URL. WarmX tracks up to 5 accounts and loads public activity for
              each one.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <AddAccountForm remainingSlots={remainingSlots} />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Composio</CardTitle>
          <CardDescription>New account on gatreddi26@gmail.com.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          <Badge variant={composio.apiKeyConfigured ? "secondary" : "outline"}>
            {composio.apiKeyConfigured ? "API key present" : "API key saved, not available in this preview"}
          </Badge>
          <p className="text-sm text-muted-foreground">{connectionNote}</p>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Stored posts"
          value={postCount}
          empty="No posts stored yet. WarmX has not synced Reddit activity."
        />
        <StatCard
          label="Stored comments"
          value={commentCount}
          empty="No comments stored yet. WarmX has not synced Reddit activity."
        />
        <StatCard
          label="Daily snapshots"
          value={snapshotCount}
          empty="No snapshots stored yet. A snapshot is saved after a successful sync."
        />
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  empty,
}: {
  label: string;
  value: number;
  empty: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{label}</CardTitle>
        <CardDescription>{value === 0 ? empty : "Stored from day one as IDs, not weekly counts."}</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-3xl font-semibold">{value}</p>
      </CardContent>
    </Card>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Loading stored warmup data…</p>}>
      <Overview />
    </Suspense>
  );
}
