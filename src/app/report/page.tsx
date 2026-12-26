import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { PrintButton } from "@/components/account-actions";
import { ReportView, ago } from "@/components/report-view";
import { SignedOut } from "@/components/signed-out";
import { canSee } from "@/lib/access";
import { getViewer } from "@/lib/viewer";
import { getAccountReport } from "@/lib/warmx";

async function Report({ searchParams }: { searchParams: Promise<{ account?: string; days?: string }> }) {
  await connection();
  const viewer = await getViewer();
  if (!viewer.verified) {
    return <SignedOut />;
  }
  const params = await searchParams;
  const days = params.days === "30" ? 30 : 7;
  const report = await getAccountReport(params.account ?? "", days);
  if (!report || !canSee(viewer, report.account.username)) {
    return <p className="text-[#a3a3a3]">That account is not tracked. <Link href="/" className="text-[#ff6a33]">Back to home</Link></p>;
  }
  const today = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href={`/?account=${report.account.id}&days=${days}`} className="text-sm text-[#a3a3a3] hover:text-[#f1f2f4]">← Back to home</Link>
      </div>
      <header className="flex flex-col gap-1 rounded-xl border border-[#262626] bg-[#141414] p-8 text-white border-l-0 border-t-4 border-t-[#ff4500] [print-color-adjust:exact]">
        <span className="text-[13px] font-semibold uppercase tracking-wider text-[#ff6a33]">GoHook · orca Reddit report</span>
        <h1 className="text-2xl sm:text-[32px] font-bold leading-tight tracking-tight break-words">u/{report.account.username}</h1>
        <p className="text-[15px] text-[#f1f2f4]">
          Last {days} days, to {today}. {report.lastFetched ? `Data fetched ${ago(report.lastFetched)}.` : "No data fetched yet."}
        </p>
      </header>
      <ReportView report={report} />
      <details className="group fixed right-6 bottom-6 z-40 print:hidden">
        <summary className="flex min-h-12 cursor-pointer list-none items-center rounded-lg bg-[#ff4500] px-6 font-semibold text-white shadow-lg hover:bg-[#ff6a33]">
          Export
        </summary>
        <div className="absolute right-0 bottom-14 flex w-48 flex-col gap-1 rounded-xl border border-[#262626] bg-[#141414] p-2 shadow-xl">
          <a href={`/api/report?account=${report.account.id}&days=${days}&view=daily`} className="flex min-h-10 items-center rounded-lg px-3 text-sm hover:bg-[#1f1f1f]">
            Download CSV
          </a>
          <a href={`/api/report?account=${report.account.id}&days=${days}&view=xlsx`} className="flex min-h-10 items-center rounded-lg px-3 text-sm hover:bg-[#1f1f1f]">
            Download Excel
          </a>
          <PrintButton />
        </div>
      </details>
    </div>
  );
}

export default function Page(props: { searchParams: Promise<{ account?: string; days?: string }> }) {
  return (
    <Suspense fallback={<p className="text-[#a3a3a3]">Loading…</p>}>
      <Report {...props} />
    </Suspense>
  );
}
