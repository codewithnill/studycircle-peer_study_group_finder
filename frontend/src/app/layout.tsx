// borrows the "Metadata" and "Viewport" types from next.js, so typescript can check the two objects below.
import type { Metadata, Viewport } from "next";
// borrows two google fonts. next.js downloads them at build time and serves them from this site.
import { Inter, Sora } from "next/font/google";
// loads the global stylesheet with the theme colors and the tailwind classes.
import "./globals.css";
// borrows the "who is logged in" provider, which shares the login state with the whole app.
import { AuthProvider } from "@/components/auth-provider";
// borrows the thin bar that shows while the next page loads.
import { TopProgressBar } from "@/components/ui/top-progress-bar";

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
 * it holds only what every page shares: the fonts, the skip link, and the "who is logged in" provider.
 * the header, the main area, and the footer live one level lower, in the group layouts:
 * (site) has the full header and footer, and (auth) has the slim header of the login and sign up screen.
 * the layout itself stays a server component. only AuthProvider runs in the browser.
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
        {/* the skip link: hidden until a keyboard user reaches it with Tab.
            every group layout has a <main id="main-content">, so the link works on every page. */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:border focus:border-line focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-foreground focus:shadow-glow"
        >
          Skip to main content
        </a>

        {/* it sits here, so every page of students and admins gets it. */}
        <TopProgressBar />

        {/* the provider asks GET /auth/me once and shares the answer with everything inside it.
            it draws no box of its own, so the header, main, and footer of each group sit straight inside <body>. */}
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}