"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function AddAccountForm({ remainingSlots }: { remainingSlots: number }) {
  const router = useRouter();
  const [profileUrl, setProfileUrl] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage(null);
    try {
      const response = await fetch("/api/accounts", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url: profileUrl }),
      });
      const body = (await response.json()) as {
        error?: string;
        account?: { username: string };
        synced?: boolean;
        postsStored?: number;
        commentsStored?: number;
        syncError?: string;
      };
      if (!response.ok) {
        setMessage(body.error ?? "Could not add the account.");
        return;
      }
      setProfileUrl("");
      if (body.synced) {
        setMessage(
          `Added u/${body.account?.username ?? "account"} and stored ${body.postsStored ?? 0} posts and ${body.commentsStored ?? 0} comments from the first page.`,
        );
      } else if (body.syncError) {
        setMessage(`Added u/${body.account?.username ?? "account"}. Activity sync did not run: ${body.syncError}`);
      } else {
        setMessage(
          `Added u/${body.account?.username ?? "account"}. Activity will load when live sync is available.`,
        );
      }
      router.refresh();
    } catch {
      setMessage("Could not add the account.");
    } finally {
      setPending(false);
    }
  }

  if (remainingSlots === 0) {
    return <p className="text-sm text-muted-foreground">WarmX is tracking 5 accounts, the current limit.</p>;
  }

  return (
    <form className="space-y-3" onSubmit={onSubmit}>
      <div className="space-y-2">
        <label htmlFor="reddit-profile-url" className="text-sm font-medium text-foreground">
          Reddit profile URL
        </label>
        <Input
          id="reddit-profile-url"
          name="url"
          value={profileUrl}
          onChange={(event) => setProfileUrl(event.target.value)}
          placeholder="https://www.reddit.com/user/Careful-Assistant481/"
          autoComplete="off"
          className="min-h-11"
          required
        />
      </div>
      <Button type="submit" className="min-h-11 px-4" disabled={pending || profileUrl.trim() === ""}>
        {pending ? "Adding account…" : "Add account"}
      </Button>
      <p className="text-sm text-muted-foreground">
        {remainingSlots} of 5 slots left. Paste the profile URL. WarmX then stores that account’s public
        posts, comments, and karma through the existing Composio Reddit connection.
      </p>
      {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}
    </form>
  );
}
