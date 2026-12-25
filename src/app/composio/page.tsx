import { connection } from "next/server";
import { Suspense } from "react";
import { SyncButton } from "@/components/sync-button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getComposioStatus, listActiveRedditAccounts } from "@/lib/composio";

async function ComposioStatus() {
  await connection();
  const status = getComposioStatus();
  let connectionNote = "COMPOSIO_API_KEY is not available to this process, so WarmX cannot list Reddit connections.";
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
        <h1 className="text-2xl font-semibold tracking-tight">Composio connection</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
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
              {status.apiKeyConfigured ? "COMPOSIO_API_KEY is set" : "COMPOSIO_API_KEY is missing"}
            </Badge>
            <Badge variant="outline">{status.liveFetchEnabled ? "First-page sync enabled" : "Live fetch disabled"}</Badge>
          </div>
          <SyncButton enabled={status.liveFetchEnabled} />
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
