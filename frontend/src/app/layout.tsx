// borrows the "Metadata" and "Viewport" types from next.js, so typescript can check the two objects below.
import type { Metadata, Viewport } from "next";
// borrows two google fonts. next.js downloads them at build time and serves them from this site.
import { Inter, Sora } from "next/font/google";
// loads the global stylesheet with the theme colors and the tailwind classes.
import "./globals.css";
// borrows the "who is logged in" provider, which shares the login state with the whole app.
import { AuthProvider } from "@/components/auth-provider";
// borrows the shared header and footer.
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

// inter: the normal text font. display "swap" shows text at once in a backup font while inter loads.
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

// sora: the heading and button font.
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
    // a later page sets only its own name, and next.js puts it in place of %s.
    template: "%s · StudyCircle",
  },
  description:
    "Find and manage university study groups by subject, level, exam date, and mode.",
};

// colors the browser bar on phones with the page background.
export const viewport: Viewport = {
  themeColor: "#0b1020",
};

/**
 * the root layout: the frame around every page of the app.
 * it wraps everything in AuthProvider, so the header and every page can read "who is logged in".
 * the layout itself stays a server component. only AuthProvider runs in the browser,
 * and the pages passed through it can still be server components.
 */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${sora.variable}`}>
      <body className="flex min-h-screen flex-col antialiased">
        {/* safety: without javascript, the scroll reveal can never run, so its sections would stay invisible.
        <noscript> is used only when javascript is off. its rule shows every reveal section at once, in its real place. */}
        <noscript>
          <style>{"[data-reveal]{opacity:1 !important;translate:none !important}"}</style>
        </noscript>
        {/* the skip link: hidden until a keyboard user reaches it with Tab. */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:border focus:border-line focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-foreground focus:shadow-glow"
        >
          Skip to main content
        </a>

        {/* the provider asks GET /auth/me once and shares the answer with everything inside it. */}
        <AuthProvider>
          <SiteHeader />

          {/* the main area: the current page shows here.
              tabIndex={-1} lets the skip link move the focus here. */}
          <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
            {children}
          </main>

          <SiteFooter />
        </AuthProvider>
      </body>
    </html>
  );
}