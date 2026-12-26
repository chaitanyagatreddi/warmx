import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { AddAccount, DeleteAccount, FetchNow } from "@/components/account-actions";
import { pill } from "@/components/chip";
import { ReportView, ago } from "@/components/report-view";
import { SignedOut } from "@/components/signed-out";
import { canSee, scopeOf } from "@/lib/access";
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
  const accounts = (await listAccounts()).filter((a) => canSee(viewer, a.username));
  const owner = scopeOf(viewer) === null;
  const selected = accounts.find((a) => a.id === params.account) ?? accounts[0];
  const report = selected ? await getAccountReport(selected.id, days) : null;

  return (
    <div className="flex flex-col gap-6">
      <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#ff450066] bg-[#ff450029] px-4 py-3 text-sm text-[#f1f2f4]">
        <span>
          {report?.lastFetched ? `Data last fetched ${ago(report.lastFetched)}.` : "No data fetched yet."} Backup:{" "}
          <a href={MAKE_URL} className="font-semibold text-[#f1f2f4] underline underline-offset-4">orca sync in Make</a>.
        </span>
        {owner ? <FetchNow /> : null}
      </div>

      <header className="flex flex-col gap-1">
        <h1 className="text-[32px] font-bold tracking-tight">Reddit warmup</h1>
        <p className="text-[15px] text-[#a3a3a3]">Pick an account, check the preview, then generate its report.</p>
      </header>

      <nav aria-label="Accounts" className="flex flex-wrap items-center gap-2">
        {accounts.map((a) => (
          <Link
            key={a.id}
            href={`/?account=${a.id}&days=${days}`}
            aria-current={a.id === selected?.id ? "page" : undefined}
            className={`inline-flex min-h-11 items-center rounded-lg border px-4 text-sm font-medium ${
              a.id === selected?.id ? "border-[#ff4500] bg-[#1f1f1f] text-[#f1f2f4]" : "border-[#262626] text-[#a3a3a3] hover:text-[#f1f2f4]"
            }`}
          >
            u/{a.username}
          </Link>
        ))}
        {owner ? <span className="text-[13px] text-[#a3a3a3]">{accounts.length} of {MAX_ACCOUNTS}</span> : null}
      </nav>

      {owner ? <AddAccount full={accounts.length >= MAX_ACCOUNTS} /> : null}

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
                    className={`inline-flex min-h-11 items-center rounded-lg px-3 ${d === days ? "bg-[#1f1f1f] text-[#f1f2f4]" : "text-[#a3a3a3]"}`}
                  >
                    Last {d} days
                  </Link>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {owner ? <DeleteAccount id={report.account.id} username={report.account.username} /> : null}
              <Link
                href={`/report?account=${report.account.id}&days=${days}`}
                className={pill}
              >
                Generate report
              </Link>
            </div>
          </div>
          <ReportView report={report} limit={6} />
        </>
      ) : (
        <p className="text-[#a3a3a3]">No accounts yet. Paste a Reddit profile above.</p>
      )}
    </div>
  );
}

export default function Page(props: { searchParams: Promise<{ account?: string; days?: string }> }) {
  return (
    <Suspense fallback={<p className="text-[#a3a3a3]">Loading…</p>}>
      <Home {...props} />
    </Suspense>
  );
}
