import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ant Investor",
  description:
    "Why did my stock go up or down? Simple, beginner-friendly market explanations.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
