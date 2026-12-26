import { canSee, requireViewer } from "@/lib/access";
import { dailyRows } from "@/lib/daily-csv";
import { dailyXlsx } from "@/lib/daily-xlsx";
import { getAccountReport } from "@/lib/warmx";

// leading = + - @ would run as a formula in Excel, so prefix those with a quote
const cell = (v: unknown) => `"${String(v ?? "").replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;

export async function GET(request: Request) {
  const identity = await requireViewer(request);
  if (identity instanceof Response) {
    return identity;
  }
  const params = new URL(request.url).searchParams;
  const days = Number(params.get("days")) === 30 ? 30 : 7;
  const report = await getAccountReport(params.get("account") ?? "", days);
  if (!report || !canSee(identity, report.account.username)) {
    return Response.json({ error: "That account is not tracked." }, { status: 404 });
  }
  if (params.get("view") === "xlsx") {
    return new Response(dailyXlsx(report, days), {
      headers: {
        "content-type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "content-disposition": `attachment; filename="orca-${report.account.username}-${days}d.xlsx"`,
      },
    });
  }
  const daily = params.get("view") === "daily";
  const rows = daily
    ? dailyRows(report, days)
    : [
        ["type", "subreddit", "date", "title", "upvotes", "link"],
        ...report.items.map((i) => [i.kind, i.subreddit, i.at, i.title, i.score, i.permalink]),
      ];
  return new Response(rows.map((r) => r.map(cell).join(",")).join("\n"), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="orca-${report.account.username}-${days}d${daily ? "-daily" : ""}.csv"`,
    },
  });
}
