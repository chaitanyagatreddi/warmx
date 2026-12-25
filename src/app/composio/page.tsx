import { connection } from "next/server";
import { Suspense } from "react";
import { SignedOut } from "@/components/signed-out";
import { SyncButton } from "@/components/sync-button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getComposioStatus, listActiveRedditAccounts } from "@/lib/composio";
import { getViewer } from "@/lib/viewer";
import { listAccounts } from "@/lib/warmx";

async function ComposioStatus() {
  await connection();
  const viewer = await getViewer();
  if (!viewer.verified) {
    return <SignedOut />;
  }
  const status = getComposioStatus();
  const trackedAccounts = await listAccounts();
  let connectionNote =
    "COMPOSIO_API_KEY is saved as an App Secret, but this preview cannot receive it, so WarmX cannot list Reddit connections here.";
  if (status.apiKeyConfigured) {
    try {
      const accounts = await listActiveRedditAccounts();
      if (accounts.length === 0) {
        connectionNote = "No active Reddit connection was found in Composio.";
      } else if (accounts.length > 1) {
        connectionNote = "More than one active Reddit connection was found. WarmX will not guess which one to use.";
      } else if (!accounts[0].userId) {
        connectionNote =
          "One active Reddit connection was found, but Composio did not return its user ID. WarmX will not guess that ID.";
      } else {
        connectionNote = `One active Reddit connection was found (${accounts[0].id}).`;
      }
    } catch (error) {
      connectionNote = error instanceof Error ? error.message : "Could not list Composio Reddit connections.";
    }
  }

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
        <AlertTitle>{status.liveFetchEnabled ? "Live Reddit fetch can run" : "Live Reddit fetch is off"}</AlertTitle>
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
