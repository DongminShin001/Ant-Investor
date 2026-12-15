import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { Disclaimer } from "@/components/Disclaimer";
import { SiteHeader } from "@/components/SiteHeader";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono-num" });

export const metadata: Metadata = {
  title: { default: "Ant Investor", template: "%s · Ant Investor" },
  description: "Why did my stock go up or down? Simple, beginner-friendly market explanations.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${mono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <Disclaimer />
      </body>
    </html>
  );
}
