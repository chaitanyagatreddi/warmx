"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const btn = "min-h-11 rounded-lg px-5 font-semibold disabled:opacity-50";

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
    setMessage(`Added u/${body.account.username}. Run orca sync in Make to load its activity.`);
    router.push(`/?account=${body.account.id}`);
    router.refresh();
  }

  if (full) {
    return <p className="text-sm text-[#a3a3a3]">Tracking 5 of 5 accounts. Delete one to add another.</p>;
  }
  return (
    <div className="flex flex-col gap-2">
      <form onSubmit={onSubmit} className="flex gap-2 rounded-xl border border-[#262626] bg-[#141414] p-2">
        <label htmlFor="profile" className="sr-only">Reddit profile URL or username</label>
        <input
          id="profile"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="Paste a Reddit profile, like reddit.com/user/name"
          className="min-w-0 flex-1 bg-transparent px-3 text-[15px] text-[#f1f2f4] placeholder:text-[#a3a3a3] focus:outline-none"
        />
        <button type="submit" disabled={pending || !url.trim()} className={`${btn} bg-[#ff4500] text-white`}>
          {pending ? "Adding…" : "Add account"}
        </button>
      </form>
      {message ? <p role="status" className="text-sm text-[#a3a3a3]">{message}</p> : null}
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
      className={`${btn} border border-[#262626] text-[#a3a3a3] hover:border-[#ff6a33] hover:text-[#ff6a33]`}
    >
      {pending ? "Deleting…" : `Delete u/${username}`}
    </button>
  );
}

export function FetchNow() {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  async function onClick() {
    setPending(true);
    setMessage(null);
    const res = await fetch("/api/fetch-now", { method: "POST" }).catch(() => null);
    const body = res ? ((await res.json().catch(() => ({}))) as { error?: string }) : {};
    setPending(false);
    setMessage(res?.ok ? "Fetching. Reload in about a minute." : (body.error ?? "Could not start the fetch."));
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <button type="button" onClick={onClick} disabled={pending} className="min-h-9 rounded-full bg-white px-4 text-sm font-semibold text-black hover:bg-[#e5e5e5] disabled:opacity-50">
        {pending ? "Starting..." : "Fetch now"}
      </button>
      {message ? <span aria-live="polite">{message}</span> : null}
    </span>
  );
}

/** Opens the print dialog once the report has rendered (Download PDF). */
export function AutoPrint() {
  useEffect(() => {
    const t = setTimeout(() => window.print(), 400);
    return () => clearTimeout(t);
  }, []);
  return null;
}
