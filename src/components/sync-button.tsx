"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export function SyncButton({ enabled, accountId }: { enabled: boolean; accountId: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function onSync() {
    setPending(true);
    setMessage(null);
    try {
      const response = await fetch("/api/sync", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ accountId }),
      });
      const body = (await response.json()) as {
        error?: string;
        postsStored?: number;
        commentsStored?: number;
      };
      if (!response.ok) {
        setMessage(body.error ?? "Sync failed.");
        return;
      }
      setMessage(`Stored ${body.postsStored ?? 0} posts and ${body.commentsStored ?? 0} comments from the first page.`);
      router.refresh();
    } catch {
      setMessage("Sync failed.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-2">
      <Button
        type="button"
        className="min-h-11 px-4 disabled:border-border disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100"
        onClick={onSync}
        disabled={!enabled || pending}
      >
        {pending ? "Syncing first page…" : "Sync first page from Reddit"}
      </Button>
      {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}
    </div>
  );
}
