import Link from "next/link";

const links = [
  { href: "/", label: "Overview" },
  { href: "/activity", label: "Stored activity" },
  { href: "/snapshots", label: "Daily snapshots" },
  { href: "/composio", label: "Composio" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-full bg-background">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-card focus:px-3 focus:py-2 focus:text-sm focus:shadow"
      >
        Skip to content
      </a>
      <header className="border-b bg-card">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-baseline gap-3">
            <Link href="/" className="text-xl font-medium tracking-tight text-foreground">
              WarmX
            </Link>
            <p className="text-sm text-muted-foreground">GoHook internal</p>
          </div>
          <nav className="flex flex-wrap gap-1">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="inline-flex min-h-11 items-center rounded-full px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-6xl px-4 py-8">
        {children}
      </main>
    </div>
  );
}
