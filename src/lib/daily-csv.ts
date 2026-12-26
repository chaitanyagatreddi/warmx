import type { AccountReport } from "@/lib/warmx";

/** One row per day, oldest first, including empty days. Karma is blank when Make saved no snapshot that day. */
export function dailyRows(report: AccountReport, days: number, today = new Date()) {
  const karma = new Map(report.karmaSeries.map((k) => [k.date.slice(0, 10), k.karma]));
  const rows: unknown[][] = [["date", "posts", "comments", "upvotes", "karma", "subreddits", "links", "upvotes_given", "joined"]];
  for (let n = days - 1; n >= 0; n--) {
    const date = new Date(today.getTime() - n * 86_400_000).toISOString().slice(0, 10);
    const items = report.items.filter((i) => i.at.slice(0, 10) === date);
    rows.push([
      date,
      items.filter((i) => i.kind === "post").length,
      items.filter((i) => i.kind === "comment").length,
      items.reduce((sum, i) => sum + (i.score ?? 0), 0),
      karma.get(date) ?? "",
      [...new Set(items.map((i) => `r/${i.subreddit}`))].join(" "),
      items.map((i) => i.permalink).join(" "),
      report.actions.filter((a) => a.kind === "upvote" && a.at.slice(0, 10) === date).length,
      report.actions.filter((a) => a.kind === "join" && a.at.slice(0, 10) === date).map((a) => `r/${a.target}`).join(" "),
    ]);
  }
  return rows;
}
