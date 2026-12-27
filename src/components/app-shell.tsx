"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";

const icon = (d: string) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[17px] w-[17px] flex-none" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

const sections = [
  { label: "Track", links: [{ href: "/", label: "Home", d: "M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" }] },
  {
    label: "Data",
    links: [
      { href: "/activity", label: "Stored activity", d: "M4 6h16M4 12h16M4 18h10" },
      { href: "/snapshots", label: "Daily snapshots", d: "M3 3v18h18M7 15l4-4 3 3 5-6" },
    ],
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return (
    <div className="flex min-h-full flex-col bg-[#0b0b0b] text-white md:flex-row print:block print:bg-white print:text-black">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-[#141414] focus:px-3 focus:py-2 focus:text-sm">
        Skip to content
      </a>
      <nav aria-label="Main" className="flex shrink-0 flex-col border-b border-[#272a30] bg-[#101114] py-5 md:sticky md:top-0 md:h-screen md:w-60 md:border-r md:border-b-0 print:hidden">
        <Link href="/" className="mb-8 flex flex-col items-start px-5">
          <span className="flex items-center gap-2 font-heading text-[22px] leading-5 font-bold tracking-tight text-[#F1F2F4]">
            <img src="/orca.svg" alt="" className="h-8 w-8" />
            <span className="flex items-center">
              <svg aria-hidden="true" viewBox="0 0 10 24" className="mr-[1px] h-[22px] w-[9px]">
                <path d="M2 21.5L8 2.5" fill="none" stroke="#FF4500" strokeWidth="3" strokeLinecap="round" />
              </svg>
              orca
            </span>
          </span>
          <span className="mt-2 text-xs font-medium leading-snug text-white">Reddit reporting and attribution</span>
        </Link>
        <Suspense fallback={<NavLinks path={path} account={null} />}>
          <NavLinksWithAccount path={path} />
        </Suspense>
      </nav>
      <main id="main" className="mx-auto w-full max-w-6xl min-w-0 px-4 py-8 md:px-10">{children}</main>
    </div>
  );
}

// Keeps the account picked on Home when moving to Stored activity or Daily snapshots.
function NavLinksWithAccount({ path }: { path: string }) {
  return <NavLinks path={path} account={useSearchParams().get("account")} />;
}

function NavLinks({ path, account }: { path: string; account: string | null }) {
  return (
    <div className="flex flex-wrap gap-1.5 px-3 md:flex-col">
      {sections.map((s) => (
        <div key={s.label} className="flex flex-col gap-1.5 [&+&]:pt-3">
          <span className="px-3 pb-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5c616a]">{s.label}</span>
          {s.links.map((l) => (
            <Link
              key={l.href}
              href={account ? `${l.href}?account=${account}` : l.href}
              aria-current={path === l.href ? "page" : undefined}
              className={`relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                path === l.href
                  ? "bg-[#1c1e23] text-[#f7f7f8] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]"
                  : "text-[#858b95] hover:bg-[#191b1f] hover:text-[#e8eaed]"
              }`}
            >
              {path === l.href ? <span aria-hidden="true" className="absolute left-0 h-4 w-0.5 rounded-full bg-[#ff6a33]" /> : null}
              {icon(l.d)}
              {l.label}
            </Link>
          ))}
        </div>
      ))}
    </div>
  );
}
