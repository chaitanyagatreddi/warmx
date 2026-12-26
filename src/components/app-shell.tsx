"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";

const icon = (d: string) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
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
      <nav aria-label="Main" className="flex shrink-0 flex-col gap-5 border-b border-[#262626] px-4 py-5 md:sticky md:top-0 md:h-screen md:w-56 md:border-r md:border-b-0 print:hidden">
        <Link href="/" className="flex flex-col px-2">
          <span className="flex w-fit items-center gap-2 rounded-lg border-2 border-[#105BFF] px-2.5 py-1 text-xl font-bold tracking-tight text-white">
            <svg viewBox="0 0 32 32" className="h-6 w-6" fill="white" aria-hidden="true">
              <path d="M5 27c1-7 5-13 11-17l1-6 3 4c4 0 7 2 8 5 1 2 0 4-2 4-3 0-5-1-7-1-4 3-7 7-9 12-1 1-3 1-5-1z" />
              <ellipse cx="22.5" cy="11.5" rx="1.8" ry="1" fill="#0b0b0b" />
            </svg>
            orca
          </span>
          <span className="text-xs text-[#a3a3a3]">Reddit reporting and attribution</span>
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
    <div className="flex flex-wrap gap-4 md:flex-col">
      {sections.map((s) => (
        <div key={s.label} className="flex flex-col gap-0.5">
          <span className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-widest text-[#737373]">{s.label}</span>
          {s.links.map((l) => (
            <Link
              key={l.href}
              href={account ? `${l.href}?account=${account}` : l.href}
              aria-current={path === l.href ? "page" : undefined}
              className={`flex min-h-10 items-center gap-2.5 rounded-lg px-2 text-sm ${
                path === l.href ? "bg-[#1f1f1f] font-semibold text-white" : "text-[#a3a3a3] hover:text-white"
              }`}
            >
              {icon(l.d)}
              {l.label}
            </Link>
          ))}
        </div>
      ))}
    </div>
  );
}
