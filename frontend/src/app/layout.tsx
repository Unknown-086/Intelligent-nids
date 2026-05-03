import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "INIDS - Intelligent Network Intrusion Detection System",
  description: "AI-powered Network Intrusion Detection with Zero-Day Detection and Explainable AI",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased dark">
      <body className="min-h-full flex flex-col bg-[#0a0f1a] text-slate-100">
        {children}
      </body>
    </html>
  );
}
