import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { AddAccount, DeleteAccount } from "@/components/account-actions";
import { ReportView, ago } from "@/components/report-view";
import { SignedOut } from "@/components/signed-out";
import { getViewer } from "@/lib/viewer";
import { MAX_ACCOUNTS, getAccountReport, listAccounts } from "@/lib/warmx";

const MAKE_URL = "https://eu1.make.com/4136685/scenarios/9408110/edit";

async function Home({ searchParams }: { searchParams: Promise<{ account?: string; days?: string }> }) {
  await connection();
  const viewer = await getViewer();
  if (!viewer.verified) {
    return <SignedOut />;
  }
  const params = await searchParams;
  const days = params.days === "30" ? 30 : 7;
  const accounts = await listAccounts();
  const selected = accounts.find((a) => a.id === params.account) ?? accounts[0];
  const report = selected ? await getAccountReport(selected.id, days) : null;

  return (
    <div className="flex flex-col gap-6">
      <p role="status" className="rounded-xl border border-[#d3e3fd] bg-[#e8f0fe] px-4 py-3 text-sm text-[#1f1f1f]">
        Data last fetched {ago(report?.lastFetched ?? null)}. To refresh, run{" "}
        <a href={MAKE_URL} className="font-semibold text-[#0842a0] underline-offset-4 hover:underline">WarmX sync in Make</a>.
      </p>

      <header className="flex flex-col gap-1">
        <h1 className="text-[32px] font-normal tracking-tight">Reddit warmup</h1>
        <p className="text-[15px] text-[#444746]">Pick an account, check the preview, then generate its report.</p>
      </header>

      <nav aria-label="Accounts" className="flex flex-wrap items-center gap-2">
        {accounts.map((a) => (
          <Link
            key={a.id}
            href={`/?account=${a.id}&days=${days}`}
            aria-current={a.id === selected?.id ? "page" : undefined}
            className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-medium ${
              a.id === selected?.id ? "border-[#0b57d0] bg-[#d3e3fd] text-[#1f1f1f]" : "border-[#dde3ea] text-[#444746] hover:text-[#1f1f1f]"
            }`}
          >
            u/{a.username}
          </Link>
        ))}
        <span className="text-[13px] text-[#444746]">{accounts.length} of {MAX_ACCOUNTS}</span>
      </nav>

      <AddAccount full={accounts.length >= MAX_ACCOUNTS} />

      {report ? (
        <>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold">u/{report.account.username}</h2>
              <div className="mt-2 flex gap-1 text-sm">
                {[7, 30].map((d) => (
                  <Link
                    key={d}
                    href={`/?account=${report.account.id}&days=${d}`}
                    aria-current={d === days ? "page" : undefined}
                    className={`inline-flex min-h-11 items-center rounded-full px-4 ${d === days ? "bg-[#e9eef6] text-[#1f1f1f]" : "text-[#444746]"}`}
                  >
                    Last {d} days
                  </Link>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <DeleteAccount id={report.account.id} username={report.account.username} />
              <Link
                href={`/report?account=${report.account.id}&days=${days}`}
                className="inline-flex min-h-11 items-center rounded-full bg-[#0b57d0] px-5 font-semibold text-white hover:bg-[#0842a0]"
              >
                Generate report
              </Link>
            </div>
          </div>
          <ReportView report={report} limit={6} />
        </>
      ) : (
        <p className="text-[#444746]">No accounts yet. Paste a Reddit profile above.</p>
      )}
    </div>
  );
}

export default function Page(props: { searchParams: Promise<{ account?: string; days?: string }> }) {
  return (
    <Suspense fallback={<p className="text-[#444746]">Loading…</p>}>
      <Home {...props} />
    </Suspense>
  );
}
