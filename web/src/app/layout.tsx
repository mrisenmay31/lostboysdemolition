import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

/**
 * Lost Boys Demolition — web app — estimate redesign, Session 18, 2026-09-08
 * (plan Task D1; spec §5 "Design system": "Type: Inter (next/font), 15px
 * body, 16px inputs (no iOS zoom)").
 *
 * Replaces the never-actually-applied Geist/Geist_Mono pair — the previous
 * `globals.css` set `font-family: Arial, Helvetica, sans-serif` on `body`
 * directly, so the Geist variables were loaded but unused. Inter is now the
 * one and only body font, wired through `--font-inter` and consumed by
 * Tailwind's `--font-sans` theme token in `globals.css`'s `@theme inline`
 * block (the same indirection the old file used for Geist, kept because it
 * is the proven-working pattern in this Turbopack + Tailwind 4 setup).
 *
 * Viewport now sets `viewportFit: "cover"` (the mockup's phone-shell layout
 * assumes safe-area insets are available — see `(app)/layout.tsx`'s bottom
 * nav) and a light/dark `theme-color` pair matching the canvas token so the
 * browser chrome matches the app shell instead of defaulting to white.
 */
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "Lost Boys Demolition",
  description: "Estimates and job profitability",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // These two hex values are the light/dark `--canvas` token from
  // globals.css, duplicated literally: the generated <meta name=
  // "theme-color"> tag is read by the OS/browser chrome outside any CSS
  // context, so it cannot reference a CSS custom property. If `--canvas`
  // ever changes, update both places.
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#edf0f3" },
    { media: "(prefers-color-scheme: dark)", color: "#0f151d" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
