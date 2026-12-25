import { connection } from "next/server";
import { Suspense } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SyncButton } from "@/components/sync-button";
import { getComposioStatus } from "@/lib/composio";
import { safeHttpUrl } from "@/lib/http";
import { getOverview } from "@/lib/warmx";

async function Overview() {
  await connection();
  const [{ account, postCount, commentCount, snapshotCount }, composio] = await Promise.all([
    getOverview(),
    Promise.resolve(getComposioStatus()),
  ]);
  const profileUrl = safeHttpUrl(account.profile_url);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Warmup capture</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Milestone 1 stores the Reddit account, post and comment IDs, permalinks, timestamps, and
          daily snapshots. Sync stores the first page of posts and comments only.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Tracked account</CardTitle>
            <CardDescription>First warmup account for this local build.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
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
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Composio</CardTitle>
            <CardDescription>New account on gatreddi26@gmail.com.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <Badge variant={composio.apiKeyConfigured ? "secondary" : "outline"}>
              {composio.apiKeyConfigured ? "API key present" : "API key not set"}
            </Badge>
            <p className="text-sm text-muted-foreground">
              {composio.liveFetchEnabled
                ? "Live fetch can run. Sync stores the first page only."
                : "Live fetch is off on this machine because COMPOSIO_API_KEY is not available here."}
            </p>
            <SyncButton enabled={composio.liveFetchEnabled} />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Stored posts" value={postCount} empty="No posts stored yet" />
        <StatCard label="Stored comments" value={commentCount} empty="No comments stored yet" />
        <StatCard label="Daily snapshots" value={snapshotCount} empty="No snapshots stored yet" />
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
