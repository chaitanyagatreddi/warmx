"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

const MAX_RETRIES = 6; // one per 10-minute Reddit refill, so about an hour

export function SyncButton({ enabled, accountId }: { enabled: boolean; accountId: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  async function onSync(retry = 0) {
    let waiting = false;
    setPending(true);
    if (retry === 0) setMessage(null);
    try {
      const response = await fetch("/api/sync", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ accountId }),
      });
      const body = (await response.json()) as {
        error?: string;
        retryAfter?: number;
        postsStored?: number;
        commentsStored?: number;
      };
      if (response.status === 429 && body.retryAfter && retry < MAX_RETRIES) {
        const at = new Date(Date.now() + body.retryAfter * 1000);
        waiting = true;
        timer.current = setTimeout(() => void onSync(retry + 1), body.retryAfter * 1000);
        setMessage(
          `Reddit is busy. WarmX will try again by itself at ${at.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}. Keep this page open.`,
        );
        return;
      }
      if (!response.ok) {
        setMessage(body.error ?? "Sync failed.");
        return;
      }
      setMessage(`Stored ${body.postsStored ?? 0} posts and ${body.commentsStored ?? 0} comments from the first page.`);
      router.refresh();
    } catch {
      setMessage("Sync failed.");
    } finally {
      if (!waiting) setPending(false);
    }
  }

  return (
    <div className="space-y-2">
      <Button
        type="button"
        className="min-h-11 px-4 disabled:border-border disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100"
        onClick={() => void onSync()}
        disabled={!enabled || pending}
      >
        {pending ? "Syncing first page…" : "Sync first page from Reddit"}
      </Button>
      {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}
    </div>
  );
}
