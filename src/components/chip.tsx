import Link from "next/link";

export function Chip({ href, active, children }: { href: string; active?: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3.5 text-sm ${
        active ? "border-[#ff4500] bg-[#ff450029] text-white" : "border-[#262626] text-[#a3a3a3] hover:border-[#3a3a3a] hover:text-white"
      }`}
    >
      {children}
    </Link>
  );
}

// Outlined badge, same look as GoHook's score badges
export function Tag({ children, tone }: { children: React.ReactNode; tone?: "orange" | "green" | "amber" }) {
  const color =
    tone === "orange"
      ? "border-[#ff4500] text-[#ff6a33]"
      : tone === "green"
        ? "border-[#50c878] text-[#50c878]"
        : tone === "amber"
          ? "border-[#d4a017] text-[#f0c040]"
          : "border-[#3a3a3a] text-[#d4d4d4]";
  return <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${color} print:border-neutral-400 print:text-black`}>{children}</span>;
}

// Reddit's round logo: official Simple Icons shape in Reddit orange on a white disc
export function RedditIcon() {
  return (
    <svg aria-hidden="true" viewBox="-2 -2 28 28" className="size-6 shrink-0">
      <circle cx="12" cy="12" r="14" fill="#fff" />
      <path fill="#ff4500" d="M12 0C5.373 0 0 5.373 0 12c0 3.314 1.343 6.314 3.515 8.485l-2.286 2.286C.775 23.225 1.097 24 1.738 24H12c6.627 0 12-5.373 12-12S18.627 0 12 0Zm4.388 3.199c1.104 0 1.999.895 1.999 1.999 0 1.105-.895 2-1.999 2-.946 0-1.739-.657-1.947-1.539v.002c-1.147.162-2.032 1.15-2.032 2.341v.007c1.776.067 3.4.567 4.686 1.363.473-.363 1.064-.58 1.707-.58 1.547 0 2.802 1.254 2.802 2.802 0 1.117-.655 2.081-1.601 2.531-.088 3.256-3.637 5.876-7.997 5.876-4.361 0-7.905-2.617-7.998-5.87-.954-.447-1.614-1.415-1.614-2.538 0-1.548 1.255-2.802 2.803-2.802.645 0 1.239.218 1.712.585 1.275-.79 2.881-1.291 4.64-1.365v-.01c0-1.663 1.263-3.034 2.88-3.207.188-.911.993-1.595 1.959-1.595Zm-8.085 8.376c-.784 0-1.459.78-1.506 1.797-.047 1.016.64 1.429 1.426 1.429.786 0 1.371-.369 1.418-1.385.047-1.017-.553-1.841-1.338-1.841Zm7.406 0c-.786 0-1.385.824-1.338 1.841.047 1.017.634 1.385 1.418 1.385.785 0 1.473-.413 1.426-1.429-.046-1.017-.721-1.797-1.506-1.797Zm-3.703 4.013c-.974 0-1.907.048-2.77.135-.147.015-.241.168-.183.305.483 1.154 1.622 1.964 2.953 1.964 1.33 0 2.47-.81 2.953-1.964.057-.137-.037-.29-.184-.305-.863-.087-1.795-.135-2.769-.135Z" />
    </svg>
  );
}

export const pill = "inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-black hover:bg-[#e5e5e5]";
