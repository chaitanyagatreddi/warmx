import type { AccountReport } from "@/lib/warmx";
import { safeHttpUrl } from "@/lib/http";

const card = "rounded-2xl bg-[#f0f4f9] p-6 print:border-neutral-300 print:bg-white";
const muted = "text-[#444746] print:text-neutral-600";

export function ago(iso: string | null): string {
  if (!iso) return "never";
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 60) return `${Math.max(mins, 1)} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.round(hours / 24)} days ago`;
}

function Tile({ label, value, note, good }: { label: string; value: string; note?: string; good?: boolean }) {
  return (
    <div className={`${card} flex flex-col gap-1.5`}>
      <span className={`text-[13px] ${muted}`}>{label}</span>
      <strong className="text-4xl tracking-tight">{value}</strong>
      {note ? <span className={`text-[13px] font-semibold ${good ? "text-[#146c2e]" : muted}`}>{note}</span> : null}
    </div>
  );
}

export function ReportView({ report, limit }: { report: AccountReport; limit?: number }) {
  const { karma, karmaChange, days } = report;
  const items = limit ? report.items.slice(0, limit) : report.items;
  return (
    <div className="flex flex-col gap-4">
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Tile
          label="Karma"
          value={karma === null ? "–" : karma.toLocaleString()}
          note={karmaChange === null ? `No karma from ${days} days ago yet` : `${karmaChange >= 0 ? "+" : ""}${karmaChange} in ${days} days`}
          good={(karmaChange ?? 0) > 0}
        />
        <Tile label="Posts" value={String(report.posts)} note={`Last ${days} days`} />
        <Tile label="Comments" value={String(report.comments)} note={`Last ${days} days`} />
        <Tile label="Upvotes on these" value={report.upvotes.toLocaleString()} />
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        <section className={`${card} flex flex-col gap-3`}>
          <h2 className="text-lg font-semibold">Where it was active</h2>
          {report.subreddits.length === 0 ? <p className={`text-sm ${muted}`}>No posts or comments in this window.</p> : null}
          {report.subreddits.map((s) => (
            <div key={s.name} className="flex justify-between border-t border-[#dde3ea] pt-2 text-sm print:border-neutral-200">
              <strong>r/{s.name}</strong>
              <span className={muted}>{s.count}</span>
            </div>
          ))}
        </section>

        <section className={`${card} flex flex-col gap-3 lg:col-span-2`}>
          <h2 className="text-lg font-semibold">Recent activity</h2>
          {items.length === 0 ? <p className={`text-sm ${muted}`}>Nothing saved for this window. Run WarmX sync in Make.</p> : null}
          {items.map((i) => {
            const href = safeHttpUrl(i.permalink);
            return (
              <div key={i.permalink} className="flex flex-col gap-0.5 border-t border-[#dde3ea] pt-2 text-sm print:border-neutral-200">
                {href ? (
                  <a href={href} className="font-medium text-[#1f1f1f] hover:text-[#0842a0] print:text-black">{i.title}</a>
                ) : (
                  <span className="font-medium">{i.title}</span>
                )}
                <span className={`text-xs ${muted}`}>
                  {i.kind === "post" ? "Post" : "Comment"} in r/{i.subreddit} · {new Date(i.at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })} · {i.score ?? 0} {i.score === 1 ? "upvote" : "upvotes"}
                </span>
              </div>
            );
          })}
          {limit && report.items.length > limit ? (
            <span className={`text-[13px] ${muted}`}>Showing {limit} of {report.items.length}. The full list is in the report.</span>
          ) : null}
        </section>
      </div>
    </div>
  );
}
