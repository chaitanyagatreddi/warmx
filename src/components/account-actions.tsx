"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const btn = "min-h-11 rounded-full px-6 font-semibold disabled:opacity-50";

export function AddAccount({ full }: { full: boolean }) {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage(null);
    const res = await fetch("/api/accounts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ url }),
    }).catch(() => null);
    const body = res ? ((await res.json().catch(() => ({}))) as { error?: string; account?: { id: string; username: string } }) : {};
    setPending(false);
    if (!res?.ok || !body.account) {
      setMessage(body.error ?? "Could not add the account.");
      return;
    }
    setUrl("");
    setMessage(`Added u/${body.account.username}. Run WarmX sync in Make to load its activity.`);
    router.push(`/?account=${body.account.id}`);
    router.refresh();
  }

  if (full) {
    return <p className="text-sm text-[#444746]">Tracking 5 of 5 accounts. Delete one to add another.</p>;
  }
  return (
    <div className="flex flex-col gap-2">
      <form onSubmit={onSubmit} className="flex gap-2 rounded-full bg-[#f0f4f9] p-1.5 pl-3">
        <label htmlFor="profile" className="sr-only">Reddit profile URL or username</label>
        <input
          id="profile"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="Paste a Reddit profile, like reddit.com/user/name"
          className="min-w-0 flex-1 bg-transparent px-3 text-[15px] text-[#1f1f1f] placeholder:text-[#444746] focus:outline-none"
        />
        <button type="submit" disabled={pending || !url.trim()} className={`${btn} bg-[#0b57d0] text-white`}>
          {pending ? "Adding…" : "Add account"}
        </button>
      </form>
      {message ? <p role="status" className="text-sm text-[#444746]">{message}</p> : null}
    </div>
  );
}

export function DeleteAccount({ id, username }: { id: string; username: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function onDelete() {
    if (!confirm(`Delete u/${username} and all its saved posts, comments and karma history? This can't be undone.`)) return;
    setPending(true);
    const res = await fetch(`/api/accounts?id=${encodeURIComponent(id)}`, { method: "DELETE" }).catch(() => null);
    setPending(false);
    if (!res?.ok) {
      alert("Could not delete the account.");
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={onDelete}
      disabled={pending}
      className={`${btn} border border-[#dde3ea] text-[#444746] hover:border-[#0842a0] hover:text-[#0842a0]`}
    >
      {pending ? "Deleting…" : `Delete u/${username}`}
    </button>
  );
}

export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className={`${btn} bg-[#0b57d0] text-white print:hidden`}>
      Download PDF
    </button>
  );
}
