import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "KanoonDesk — Your Personal Indian Legal Desk",
  description:
    "Plain-language Indian legal notice & contract simplifier across 12 Indian languages with Read Aloud voice, statutory Q&A, dispute roadmaps, and formal notice drafting.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Newsreader:ital,opsz,wght@0,6..72,400..700;1,6..72,400..600&display=swap"
        />
      </head>
      <body className="antialiased selection:bg-[#182D4F]/15 selection:text-[#141923]">
        <div className="parchment-shell">
          <div className="parchment-grid" aria-hidden="true" />
          <div className="legal-bg-translucent" aria-hidden="true" />
          <div className="relative z-10">{children}</div>
        </div>
      </body>
    </html>
  );
}
