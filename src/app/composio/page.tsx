import { connection } from "next/server";
import { Suspense } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getComposioStatus } from "@/lib/composio";

async function ComposioStatus() {
  await connection();
  const status = getComposioStatus();

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Composio connection</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          WarmX will read Reddit through a new Composio account on gatreddi26@gmail.com. Live fetch
          stays off in this milestone.
        </p>
      </div>

      <Alert>
        <AlertTitle>Live Reddit fetch is off</AlertTitle>
        <AlertDescription>
          Create the new Composio account, connect u/{status.trackedUsername}, then add
          COMPOSIO_API_KEY in App Secrets. Do not paste the key into chat.
        </AlertDescription>
      </Alert>

      <Card>
        <CardHeader>
          <CardTitle>Current status</CardTitle>
          <CardDescription>This screen only reports whether the key is present.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Badge variant={status.apiKeyConfigured ? "secondary" : "outline"}>
              {status.apiKeyConfigured ? "COMPOSIO_API_KEY is set" : "COMPOSIO_API_KEY is missing"}
            </Badge>
            <Badge variant="outline">Live fetch disabled</Badge>
          </div>
          <ol className="list-decimal space-y-2 pl-5 text-sm text-muted-foreground">
            <li>Sign up at Composio with gatreddi26@gmail.com as a new account.</li>
            <li>Connect Reddit account u/{status.trackedUsername} in that new Composio account.</li>
            <li>Copy the project API key from Composio Settings, then add it as COMPOSIO_API_KEY in App Secrets.</li>
          </ol>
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
