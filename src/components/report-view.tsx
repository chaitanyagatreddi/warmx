import type { AccountReport } from "@/lib/warmx";
import { safeHttpUrl } from "@/lib/http";

const card = "rounded-xl border border-[#262626] bg-[#141414] p-5 print:border-neutral-300 print:bg-white";
const muted = "text-[#a3a3a3] print:text-neutral-600";

export function ago(iso: string | null): string {
  if (!iso) return "never";
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 60) return `${Math.max(mins, 1)} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.round(hours / 24)} days ago`;
}

/** Orange gradient title card from the report mockup. */
export function ReportHeader({ report }: { report: AccountReport }) {
  const today = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  return (
    <header className="flex flex-col gap-1 rounded-xl bg-[linear-gradient(110deg,#241815_0%,#4a2418_45%,#ff4500_100%)] px-6 py-6 text-white [print-color-adjust:exact]">
      <span className="font-mono text-[12px] font-semibold uppercase tracking-wider text-[#ff6a33]">GoHook · orca warmup report</span>
      <h1 className="text-2xl font-bold tracking-tight break-words sm:text-[28px]">u/{report.account.username}</h1>
      <p className="text-sm text-[#f1f2f4]">
        Last {report.days} days, to {today}. Data fetched {ago(report.lastFetched)}.
      </p>
    </header>
  );
}

/** Download CSV / Excel / PDF buttons from the report mockup. PDF opens the report page and prints it. */
export function DownloadButtons({ report }: { report: AccountReport }) {
  const q = `account=${report.account.id}&days=${report.days}`;
  const ghost = "inline-flex min-h-10 items-center rounded-lg border border-[#3a3a3a] px-4 text-sm font-semibold text-[#f1f2f4] hover:border-[#f1f2f4]";
  return (
    <div className="flex flex-wrap gap-2 print:hidden">
      <a href={`/api/report?${q}&view=daily`} className={ghost}>Download CSV</a>
      <a href={`/api/report?${q}&view=xlsx`} className={ghost}>Download Excel</a>
      <a href={`/report?${q}&print=1`} className="inline-flex min-h-10 items-center rounded-lg bg-[#ff4500] px-4 text-sm font-semibold text-white hover:bg-[#ff6a33]">Download PDF</a>
    </div>
  );
}

function Tile({ label, value, note, good, warn }: { label: string; value: string; note?: string; good?: boolean; warn?: boolean }) {
  return (
    <div className={`${card} flex flex-col gap-1.5 ${warn ? "!bg-[#ff450029]" : ""}`}>
      <span className={`text-[13px] ${muted}`}>{label}</span>
      <strong className="text-4xl tracking-tight">{value}</strong>
      {note ? <span className={`text-[13px] font-semibold ${good ? "text-[#50c878]" : warn ? "text-[#ff6a33]" : muted}`}>{note}</span> : null}
    </div>
  );
}

function KarmaChart({ series }: { series: { date: string; karma: number }[] }) {
  if (series.length < 2) {
    return <p className={`text-sm ${muted}`}>The chart appears once Make has saved karma on at least 2 days. {series.length} so far.</p>;
  }
  const vals = series.map((p) => p.karma);
  const min = Math.min(...vals);
  const span = Math.max(...vals) - min || 1;
  const points = series.map((p, i) => `${(i / (series.length - 1)) * 100},${38 - ((p.karma - min) / span) * 34}`).join(" ");
  const label = (d: string) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  return (
    <figure className="flex flex-col gap-1">
      <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="h-32 w-full" role="img" aria-label={`Karma from ${vals[0]} to ${vals[vals.length - 1]}`}>
        <polyline points={points} fill="none" stroke="#ff4500" strokeWidth="2" vectorEffect="non-scaling-stroke" />
      </svg>
      <figcaption className={`flex justify-between text-xs ${muted}`}>
        <span>{label(series[0].date)} · {vals[0].toLocaleString()}</span>
        <span>{label(series[series.length - 1].date)} · {vals[vals.length - 1].toLocaleString()}</span>
      </figcaption>
    </figure>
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

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Tile label="Active days" value={`${report.activeDays} of ${days}`} note="Days with a post or comment" />
        <Tile
          label="Removed threads"
          value={String(report.removed)}
          note={report.removed ? "Removed by a moderator or deleted" : "None removed"}
          warn={report.removed > 0}
          good={report.removed === 0}
        />
        <div className={`${card} col-span-2 flex flex-col gap-1.5`}>
          <span className={`text-[13px] ${muted}`}>Top post or comment</span>
          {report.top ? (
            <>
              <a href={safeHttpUrl(report.top.permalink) ?? undefined} className="line-clamp-2 font-medium text-[#f1f2f4] hover:text-[#ff6a33] print:text-black">{report.top.title}</a>
              <span className={`text-[13px] font-semibold ${muted}`}>
                {report.top.score ?? 0} {report.top.score === 1 ? "upvote" : "upvotes"} · r/{report.top.subreddit}
              </span>
            </>
          ) : (
            <span className={`text-sm ${muted}`}>Nothing in this window.</span>
          )}
        </div>
      </section>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Tile
          label="Upvotes given"
          value={String(report.actions.filter((a) => a.kind === "upvote").length)}
          note={`${report.actions.filter((a) => a.kind === "join").length} subreddits joined · ${report.actions.filter((a) => a.kind === "share").length} shares`}
        />
      </section>

      <section className={`${card} flex flex-col gap-3`}>
        <h2 className="text-lg font-semibold">Karma over time</h2>
        <KarmaChart series={report.karmaSeries} />
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        <section className={`${card} flex flex-col gap-3`}>
          <h2 className="text-lg font-semibold">Where it was active</h2>
          {report.subreddits.length === 0 ? <p className={`text-sm ${muted}`}>No posts or comments in this window.</p> : null}
          {report.subreddits.map((s) => (
            <div key={s.name} className="flex justify-between border-t border-[#262626] pt-2 text-sm print:border-neutral-200">
              <strong>r/{s.name}</strong>
              <span className={muted}>{s.count}</span>
            </div>
          ))}
        </section>

        <section className={`${card} flex flex-col gap-3 lg:col-span-2`}>
          <h2 className="text-lg font-semibold">Recent activity</h2>
          {items.length === 0 ? <p className={`text-sm ${muted}`}>Nothing saved for this window. Run orca sync in Make.</p> : null}
          {items.map((i) => {
            const href = safeHttpUrl(i.permalink);
            return (
              <div key={i.permalink} className="flex flex-col gap-0.5 border-t border-[#262626] pt-2 text-sm print:border-neutral-200">
                {href ? (
                  <a href={href} className="font-medium text-[#f1f2f4] hover:text-[#ff6a33] print:text-black">{i.title}</a>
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
