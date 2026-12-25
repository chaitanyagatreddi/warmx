import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { PrintButton } from "@/components/account-actions";
import { ReportView, ago } from "@/components/report-view";
import { SignedOut } from "@/components/signed-out";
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
  if (!report) {
    return <p className="text-[#444746]">That account is not tracked. <Link href="/" className="text-[#0842a0]">Back to home</Link></p>;
  }
  const today = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href={`/?account=${report.account.id}&days=${days}`} className="text-sm text-[#444746] hover:text-[#1f1f1f]">← Back to home</Link>
        <div className="flex gap-2">
          <a
            href={`/api/report?account=${report.account.id}&days=${days}`}
            className="inline-flex min-h-11 items-center rounded-full border border-[#dde3ea] px-5 font-semibold text-[#1f1f1f] hover:border-[#0842a0]"
          >
            Download CSV
          </a>
          <PrintButton />
        </div>
      </div>
      <header className="flex flex-col gap-1">
        <span className="text-[13px] font-semibold uppercase tracking-wider text-[#0842a0]">WarmX warmup report</span>
        <h1 className="text-[32px] font-normal tracking-tight">u/{report.account.username}</h1>
        <p className="text-[15px] text-[#444746] print:text-neutral-600">
          Last {days} days, to {today}. Data fetched {ago(report.lastFetched)}.
        </p>
      </header>
      <ReportView report={report} />
    </div>
  );
}

export default function Page(props: { searchParams: Promise<{ account?: string; days?: string }> }) {
  return (
    <Suspense fallback={<p className="text-[#444746]">Loading…</p>}>
      <Report {...props} />
    </Suspense>
  );
}
