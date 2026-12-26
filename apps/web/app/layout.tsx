import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { SiteNav } from "./components/site-nav";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Mini Morning Brief", template: "%s – Mini Morning Brief" },
  description: "A fact-only daily summary of the stocks you follow.",
};

export const viewport: Viewport = { themeColor: "#f5f7f6" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a href="#content" className="skip">Skip to content</a>
        <header>
          <span className="siteName">Mini Morning Brief</span>
          <SiteNav />
        </header>
        <main id="content" tabIndex={-1}>{children}</main>
        <footer>The data is fictional, and the brief is not advice.</footer>
      </body>
    </html>
  );
}
