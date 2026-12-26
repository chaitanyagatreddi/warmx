import type { Metadata } from "next";
import { Inter, Roboto_Mono } from "next/font/google";
import { AppShell } from "@/components/app-shell";
import "./globals.css";

const inter = Inter({
  variable: "--font-roboto",
  subsets: ["latin"],
});

const robotoMono = Roboto_Mono({
  variable: "--font-roboto-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "GoWarm",
  description: "GoHook weekly proof-of-work report for Reddit account warmup.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`dark ${inter.variable} ${robotoMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans bg-[#0b0b0b] print:bg-white">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
