import Link from "next/link";

const links = [
  { href: "/", label: "Home" },
  { href: "/activity", label: "Stored activity" },
  { href: "/snapshots", label: "Daily snapshots" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-full bg-[#ffffff] text-[#1f1f1f] print:bg-white print:text-black">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-[#f0f4f9] focus:px-3 focus:py-2 focus:text-sm">
        Skip to content
      </a>
      <header className="border-b border-[#e3e3e3] bg-[#ffffff] print:hidden">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link href="/" className="flex items-center gap-2 text-lg font-bold">
            <span aria-hidden="true" className="size-7 rounded-full bg-[#0b57d0]" />
            WarmX
          </Link>
          <nav className="flex flex-wrap gap-1">
            {links.map((link) => (
              <Link key={link.href} href={link.href} className="inline-flex min-h-11 items-center rounded-full px-4 text-sm text-[#444746] hover:bg-[#e9eef6] hover:text-[#1f1f1f]">
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-6xl px-4 py-8">{children}</main>
    </div>
  );
}
