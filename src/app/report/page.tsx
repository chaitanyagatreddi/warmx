import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { AutoPrint } from "@/components/account-actions";
import { DownloadButtons, ReportHeader, ReportView } from "@/components/report-view";
import { SignedOut } from "@/components/signed-out";
import { canSee } from "@/lib/access";
import { getViewer } from "@/lib/viewer";
import { getAccountReport } from "@/lib/warmx";

async function Report({ searchParams }: { searchParams: Promise<{ account?: string; days?: string; print?: string }> }) {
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
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href={`/?account=${report.account.id}&days=${days}`} className="text-sm text-[#a3a3a3] hover:text-[#f1f2f4]">← Back to home</Link>
        <DownloadButtons report={report} />
      </div>
      <ReportHeader report={report} />
      <ReportView report={report} />
      {params.print === "1" ? <AutoPrint /> : null}
    </div>
  );
}

export default function Page(props: { searchParams: Promise<{ account?: string; days?: string; print?: string }> }) {
  return (
    <Suspense fallback={<p className="text-[#a3a3a3]">Loading…</p>}>
      <Report {...props} />
    </Suspense>
  );
}
