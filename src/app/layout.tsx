import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Newsreader } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const newsreader = Newsreader({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
  display: "swap",
});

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
    <html
      lang="en"
      className={`${inter.variable} ${newsreader.variable} ${jetbrainsMono.variable}`}
    >
      <body className="antialiased selection:bg-[#182D4F]/15 selection:text-[#141923]">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <div className="parchment-shell">
          <div className="parchment-grid" aria-hidden="true" />
          <div className="legal-bg-translucent" aria-hidden="true" />
          <div className="relative z-10">{children}</div>
        </div>
      </body>
    </html>
  );
}
