import type { Metadata } from "next";
import { Geist_Mono, Inter_Tight, Urbanist } from "next/font/google";
import { AppShell } from "@/components/app-shell";
import "./globals.css";

// Typefaces from velt.dev: Urbanist for headings, Inter Tight for body, Geist Mono for small labels.
const urbanist = Urbanist({ variable: "--font-urbanist", subsets: ["latin"] });
const interTight = Inter_Tight({ variable: "--font-inter-tight", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "orca",
  description: "GoHook weekly proof-of-work report for Reddit account warmup.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`dark ${urbanist.variable} ${interTight.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans bg-[#0b0b0b] print:bg-white">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
