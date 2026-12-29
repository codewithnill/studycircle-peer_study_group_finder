// "use client" must be the very first line. this screen runs in the browser,
// because it reads the address, slides between the two forms, and measures their height.
"use client";

// borrows these react hooks: useEffect runs code after a draw, useRef keeps a value or a link to an element
// without causing a redraw, and useState remembers values.
import { useEffect, useRef, useState } from "react";
// borrows the next.js image component. it serves smaller, modern versions of the photo (for example webp).
import Image from "next/image";
// borrows the Link component, for the "Log in | Sign up" switch on phones.
import Link from "next/link";
// borrows three next.js hooks: usePathname gives the current address, useRouter moves to another address,
// and useSearchParams reads the part after "?" (for example registered=1).
import { usePathname, useRouter, useSearchParams } from "next/navigation";
// borrows the hook that reads "who is logged in".
import { useAuth } from "@/hooks/use-auth";
// borrows the shared loading state.
import { LoadingState } from "@/components/ui/loading-state";
// borrows the two forms.
import { LoginForm } from "@/components/auth/login-form";
import { RegisterForm } from "@/components/auth/register-form";
// borrows the "come back to" helpers: the safety check, the page to open after a login, and the helper
// that keeps "?next=..." on the links between the two forms.
import { addNextParam, getAfterAuthPath, NEXT_PARAM, readSafeNext } from "@/lib/safe-redirect";

// note: the address a person goes to when there is no "come back to" page (AFTER_AUTH_PATH)
// lives in src/lib/safe-redirect.ts, next to the safety check.

// the two forms of this screen.
type AuthMode = "login" | "register";

// the photo and the words of the left panel for each form.
// "sizes" tells the browser how wide each photo really shows, so it downloads a sharp enough copy:
// the photo covers the whole panel, and the sign up panel is much taller, so its photo is shown wider than the panel itself.
// "position" chooses which part stays in view when the photo is cropped. the faces sit above the middle.
// note: the alt texts describe the planned scenes. if a photo shows something different, change its alt text.
const PANEL_CONTENT: Record<
  AuthMode,
  {
    src: string;
    alt: string;
    sizes: string;
    position: string;
    title: string;
    line: string;
  }
> = {
  login: {
    src: "/images/auth-login.png",
    alt: "Three university students study together at a table in the evening, and one waves to a friend who is arriving.",
    sizes: "(min-width: 768px) 520px, 100vw",
    position: "object-[center_35%]",
    title: "Welcome back",
    line: "Pick up where your group left off.",
  },
  register: {
    src: "/images/auth-register.png",
    alt: "Three university students at a study table smile and wave hello toward the camera.",
    sizes: "(min-width: 768px) 720px, 100vw",
    position: "object-[center_30%]",
    title: "Join StudyCircle",
    line: "Find a study group for your course in a few minutes.",
  },
};

// the two forms in screen order. the photos and the phone switch are drawn from this list.
const MODES: AuthMode[] = ["login", "register"];

// the words of the phone switch.
const SWITCH_LABELS: Record<AuthMode, { href: string; label: string }> = {
  login: { href: "/login", label: "Log in" },
  register: { href: "/register", label: "Sign up" },
};

/**
 * the shared login and sign up screen. it lives in the (auth) layout, so it stays on screen
 * when the address changes between /login and /register. that is why the forms can slide instead of reloading.
 * desktop: the photo on the left (it fades between two photos), the forms on the right (they slide).
 * phones: no photo, a "Log in | Sign up" switch, and the form fades in.
 */
export function AuthScreen() {
  // the current address decides which form is shown.
  const pathname = usePathname();
  const mode: AuthMode = pathname === "/register" ? "register" : "login";
  // "registered=1" shows the "Account created. Please log in." note on the login form.
  const searchParams = useSearchParams();
  const showRegisteredNotice =
    mode === "login" && searchParams.get("registered") === "1";
  // "reset=1" shows the "Password changed" note on the login form.
  const showResetNotice = mode === "login" && searchParams.get("reset") === "1";
  // the "come back to" page from "?next=...", already checked. null when it is missing or not safe.
  // safety: the raw value is never used. readSafeNext() lets only paths of this site through (no open redirect).
  const safeNext = readSafeNext(searchParams.get(NEXT_PARAM));

  const router = useRouter();
  // the shared login state.
  const { status, user } = useAuth();
  // the forms are shown only when nobody is logged in. "error" (the server did not answer) still shows them,
  // so the student can try again when the server is back.
  const showForms = status === "logged-out" || status === "error";

  // the email is kept here, above both forms, so it stays when the student switches forms.
  const [email, setEmail] = useState("");
  // the height of the form that is on screen, in pixels. null means "not measured yet" (use the normal height).
  const [panelHeight, setPanelHeight] = useState<number | null>(null);

  // links to the two form panels, so their height can be measured.
  const loginPanelRef = useRef<HTMLDivElement>(null);
  const registerPanelRef = useRef<HTMLDivElement>(null);
  // the form of the last draw, so the focus moves only after a real switch.
  const previousModeRef = useRef<AuthMode>(mode);

  // sends a logged-in person away from this screen: after a login, after a sign up,
  // or when a logged-in person opens /login or /register.
  // after a login, the person goes back to the safe "come back to" page. without one, an admin goes to /admin
  // and a student goes to AFTER_AUTH_PATH.
  // after a sign up, "next" is ignored. a new account has no page to come back to,
  // and the saved page can belong to the person who used this browser before.
  // replace() is used instead of push(), so the Back button does not return to the form.
  useEffect(() => {
    if (status === "logged-in") {
      // "register" means the sign up form is on screen. "showRegisteredNotice" means the login
      // that follows a sign up, when the automatic login did not work.
      const isNewAccount = mode === "register" || showRegisteredNotice;
      router.replace(getAfterAuthPath(isNewAccount ? null : safeNext, user?.role));
    }
  }, [status, user, router, safeNext, mode, showRegisteredNotice]);

  // measures the form on screen and follows its height while it changes (for example when an error line appears).
  // a ResizeObserver is a browser tool that calls a function every time an element changes size.
  useEffect(() => {
    if (!showForms) return;
    const panel =
      mode === "login" ? loginPanelRef.current : registerPanelRef.current;
    if (!panel) return;

    const observer = new ResizeObserver(() =>
      setPanelHeight(panel.offsetHeight),
    );
    // observe() also measures once at the start.
    observer.observe(panel);
    // the cleanup stops the observer when the form changes or the screen closes.
    return () => observer.disconnect();
  }, [mode, showForms]);

  // after a switch, moves the focus to the new form's title, so keyboard and screen reader users know where they are.
  // safety for strictmode: react runs effects twice in development. comparing with the last form stops a focus on the first load.
  useEffect(() => {
    if (previousModeRef.current === mode) return;
    previousModeRef.current = mode;
    // preventScroll stops the page from jumping while the forms slide.
    document.getElementById(`${mode}-title`)?.focus({ preventScroll: true });
  }, [mode]);

  return (
    // overflow-x-clip: the forms slide inside a track twice as wide as the window, so nothing may stick out sideways.
    // "clip" is used instead of "hidden", because "hidden" can break sticky elements (design system, part 7).
    // the space above and below is kept small, so the login card fits on a laptop screen without scrolling.
    <div className="mx-auto w-full max-w-5xl overflow-x-clip px-4 py-6 sm:px-6 sm:py-8">
      {/* the large card. from 768px it has two columns: the photo (5 parts) and the forms (6 parts). */}
      <div className="grid overflow-hidden rounded-3xl border border-line bg-surface shadow-glow md:grid-cols-[5fr_6fr]">
        {/* the photo panel, only from 768px wide (hidden md:block). */}
        <div className="relative hidden min-h-[32rem] md:block">
          {MODES.map((photoMode) => {
            const isShown = photoMode === mode;
            return (
              <Image
                key={photoMode}
                src={PANEL_CONTENT[photoMode].src}
                // the hidden photo has no alt text and is hidden from screen readers, so only one photo is described.
                alt={isShown ? PANEL_CONTENT[photoMode].alt : ""}
                aria-hidden={!isShown}
                // "fill" makes the photo cover its whole panel, so the file size is not needed here.
                fill
                // the real display width of this photo (see PANEL_CONTENT above).
                sizes={PANEL_CONTENT[photoMode].sizes}
                // 90 instead of the default 75, so the large photo stays sharp. it must be listed in next.config.ts.
                quality={90}
                // object-cover crops the photo to fill the panel without stretching it,
                // and the position class keeps the faces in view.
                // the two photos sit on top of each other and fade between each other in 0.5 seconds.
                className={`object-cover ${PANEL_CONTENT[photoMode].position} transition-opacity duration-500 motion-reduce:transition-none ${
                  isShown ? "opacity-100" : "opacity-0"
                }`}
              />
            );
          })}

          {/* a dark shade from the bottom up, so the white words stay easy to read on any photo. */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-linear-to-t from-background via-background/50 to-transparent"
          />

          {/* the words on the photo. they change with the form. */}
          <div className="absolute inset-x-0 bottom-0 flex flex-col gap-2 p-8 lg:p-10">
            <p className="text-xs font-semibold uppercase tracking-wider text-accent">
              StudyCircle
            </p>
            <p className="font-display text-3xl font-bold tracking-tight text-foreground">
              {PANEL_CONTENT[mode].title}
            </p>
            <p className="max-w-xs text-sm leading-relaxed text-muted">
              {PANEL_CONTENT[mode].line}
            </p>
          </div>
        </div>

        {/* the form column. min-w-0 lets it shrink inside the grid, so a long word never pushes it wider. */}
        <div className="min-w-0 p-6 sm:p-8">
          {showForms ? (
            <>
              {/* the phone switch, only below 768px. both are links, so the address and the Back button stay correct. */}
              <nav
                aria-label="Log in or sign up"
                className="mb-6 grid grid-cols-2 gap-1 rounded-xl border border-line bg-background/60 p-1 md:hidden"
              >
                {MODES.map((switchMode) => {
                  const isCurrent = switchMode === mode;
                  return (
                    <Link
                      key={switchMode}
                      // the "come back to" page travels along, so a switch to the other form keeps it.
                      href={addNextParam(SWITCH_LABELS[switchMode].href, safeNext)}
                      aria-current={isCurrent ? "page" : undefined}
                      className={`rounded-lg px-3 py-2 text-center text-sm font-semibold transition ${
                        isCurrent
                          ? "bg-surface-raised text-foreground"
                          : "text-muted hover:text-foreground"
                      }`}
                    >
                      {SWITCH_LABELS[switchMode].label}
                    </Link>
                  );
                })}
              </nav>

              {/* the window: it shows one form and hides the rest (overflow-hidden).
                  its height follows the form on screen and changes smoothly in 0.5 seconds. */}
              {/* "relative" is needed together with overflow-hidden: an element with position: absolute
                  (for example the screen-reader-only texts inside the hidden form) is clipped only by a box
                  that is itself positioned. without it, those tiny texts escape and stretch the whole page. */}
              <div
                className="relative overflow-hidden transition-[height] duration-500 ease-out motion-reduce:transition-none"
                style={
                  panelHeight === null ? undefined : { height: panelHeight }
                }
              >
                {/* the track: both forms side by side. from 768px it is twice as wide as the window,
                    and it moves half its width to the left to show the sign up form.
                    items-start keeps each form at its own height, so it can be measured. */}
                <div
                  className={`flex items-start transition-transform duration-500 ease-out motion-reduce:transition-none md:w-[200%] ${
                    mode === "register" ? "md:-translate-x-1/2" : ""
                  }`}
                >
                  {MODES.map((formMode) => {
                    const isActive = formMode === mode;
                    return (
                      <div
                        key={formMode}
                        ref={
                          formMode === "login"
                            ? loginPanelRef
                            : registerPanelRef
                        }
                        // safety for keyboard users: "inert" switches the hidden form off completely.
                        // tab cannot reach it, clicks do nothing, and screen readers skip it.
                        inert={!isActive}
                        // px-1 and pb-1 leave room for the focus outline at the edges of the window.
                        // on phones the hidden form is removed from the layout (max-md:hidden),
                        // and the shown form fades in (starting:opacity-0 is its first look when it appears).
                        className={`w-full shrink-0 px-1 pb-1 md:w-1/2 ${
                          isActive
                            ? "max-md:transition-opacity max-md:duration-300 max-md:starting:opacity-0 motion-reduce:transition-none"
                            : "max-md:hidden"
                        }`}
                      >
                        {formMode === "login" ? (
                          <LoginForm
                            isActive={isActive}
                            email={email}
                            onEmailChange={setEmail}
                            showRegisteredNotice={showRegisteredNotice}
                            showResetNotice={showResetNotice}
                            next={safeNext}
                          />
                        ) : (
                          <RegisterForm
                            isActive={isActive}
                            email={email}
                            onEmailChange={setEmail}
                            next={safeNext}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            // still asking who is logged in, or the person is logged in and is being moved on.
            <LoadingState />
          )}
        </div>
      </div>
    </div>
  );
}
