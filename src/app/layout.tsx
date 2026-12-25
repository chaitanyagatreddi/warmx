import type { Metadata } from "next";
import { Roboto, Roboto_Mono } from "next/font/google";
import { AppShell } from "@/components/app-shell";
import "./globals.css";

const roboto = Roboto({
  variable: "--font-roboto",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

const robotoMono = Roboto_Mono({
  variable: "--font-roboto-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "WarmX",
  description: "GoHook weekly proof-of-work report for Reddit account warmup.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${roboto.variable} ${robotoMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans bg-[#ffffff] print:bg-white">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
