import { connection } from "next/server";
import { Suspense } from "react";
import { SignedOut } from "@/components/signed-out";
import { SyncButton } from "@/components/sync-button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { describeComposioConnection, getComposioStatus } from "@/lib/composio";
import { getViewer } from "@/lib/viewer";
import { getLatestSyncRuns, listAccounts } from "@/lib/warmx";

async function ComposioStatus() {
  await connection();
  const viewer = await getViewer();
  if (!viewer.verified) {
    return <SignedOut />;
  }
  const status = getComposioStatus();
  const [trackedAccounts, latestSyncs, connectionNote] = await Promise.all([
    listAccounts(),
    getLatestSyncRuns(),
    describeComposioConnection(),
  ]);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-[1.75rem] font-normal tracking-tight text-foreground">Composio connection</h1>
        <p className="max-w-2xl text-base text-muted-foreground">
          WarmX reads Reddit through the Composio account on gatreddi26@gmail.com. The first sync
          stores one page of posts and one page of comments.
        </p>
      </div>

      <Alert>
        <AlertTitle>
          {status.liveFetchEnabled ? "Composio lookup result" : "Live Reddit fetch is off"}
        </AlertTitle>
        <AlertDescription>{connectionNote}</AlertDescription>
      </Alert>

      <Card>
        <CardHeader>
          <CardTitle>Current status</CardTitle>
          <CardDescription>WarmX discovers the dashboard Reddit connection from Composio. It does not hard-code a user ID.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Badge variant={status.apiKeyConfigured ? "secondary" : "outline"}>
              {status.apiKeyConfigured ? "COMPOSIO_API_KEY is set" : "COMPOSIO_API_KEY is saved, not available in this preview"}
            </Badge>
            <Badge variant="outline">{status.liveFetchEnabled ? "First-page sync enabled" : "Live fetch disabled"}</Badge>
          </div>
          <div className="space-y-3">
            {trackedAccounts.map((account) => (
              <div key={account.id} className="space-y-2">
                <p className="text-sm font-medium">u/{account.username}</p>
                {latestSyncs[account.id]?.status === "error" && latestSyncs[account.id]?.error ? (
                  <p className="text-sm text-destructive">Last sync failed: {latestSyncs[account.id]?.error}</p>
                ) : null}
                <SyncButton enabled={status.liveFetchEnabled} accountId={account.id} />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function ComposioPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Checking Composio status…</p>}>
      <ComposioStatus />
    </Suspense>
  );
}
