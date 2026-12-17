// borrows the "Metadata" and "Viewport" types from next.js, so typescript can check the two objects below.
// "import type" means nothing from this line is sent to the browser.
import type { Metadata, Viewport } from "next";
// borrows two google fonts. next.js downloads them at build time and serves them from this site,
// so the browser never asks google directly. this is faster and keeps visitors' data away from google.
import { Inter, Sora } from "next/font/google";
// loads the global stylesheet with the theme colors and the tailwind classes.
import "./globals.css";
// borrows the shared header and footer.
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

// inter: the normal text font. very clear at small sizes.
// variable "--font-inter" makes the font available as a css variable, which globals.css uses.
// display "swap" shows text at once in a backup font while inter loads, so the page is never blank.
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

// sora: the heading and button font. modern, a little "tech", still easy to read.
const sora = Sora({
  subsets: ["latin"],
  variable: "--font-sora",
  display: "swap",
});

// the text for the browser tab and for search results.
export const metadata: Metadata = {
  title: {
    // the tab title on any page that sets no title of its own.
    default: "StudyCircle",
    // a later page sets only its own name (for example "Log in"), and next.js puts it in place of %s.
    template: "%s · StudyCircle",
  },
  description:
    "Find and manage university study groups by subject, level, exam date, and mode.",
};

// colors the browser bar on phones with the page background, so the app looks complete on mobile.
export const viewport: Viewport = {
  themeColor: "#0b1020",
};

/**
 * the root layout: the frame around every page of the app.
 * next.js puts each page.tsx inside this component, so the header and the footer
 * are written once here and appear on every page.
 */
export default function RootLayout({ children }: LayoutProps<"/">) {
  // "children" is the current page. LayoutProps<"/"> is a type that next.js creates by itself.

  return (
    // the two font variables are added to <html>, so every element below can use them.
    <html lang="en" className={`${inter.variable} ${sora.variable}`}>
      {/* the body is a column. min-h-screen means "at least as tall as the screen".
          together with flex-1 on <main>, this keeps the footer at the bottom on short pages.
          antialiased makes the text edges look smoother. */}
      <body className="flex min-h-screen flex-col antialiased">
        {/* the skip link: hidden (sr-only) until a keyboard user reaches it with Tab.
            then it appears as a small card in the top-left corner.
            it is a plain <a> because it jumps inside the same page. */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:border focus:border-line focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-foreground focus:shadow-glow"
        >
          Skip to main content
        </a>

        {/* TODO(F3): these two values are temporary. the "who is logged in" piece (F3) will give the real values.
            to preview the logged-in header, change user={null} to user={{ name: "Anika Rahman" }}, then change it back. */}
        <SiteHeader user={null} isLoading={false} />

        {/* the main area: the current page shows here.
            tabIndex={-1} lets the skip link move the focus here.
            focus:outline-none hides the outline on this big area, because the whole page would glow otherwise. */}
        <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
          {children}
        </main>

        <SiteFooter />
      </body>
    </html>
  );
}