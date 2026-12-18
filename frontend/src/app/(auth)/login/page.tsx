// borrows the Metadata type from next.js, so typescript can check the tab title object.
import type { Metadata } from "next";

// the tab title. the root layout turns it into "Log in · StudyCircle".
export const metadata: Metadata = {
  title: "Log in",
};

/**
 * the /login page. it draws nothing by itself: the visible screen lives in the shared (auth) layout,
 * so it stays on screen and slides when the address changes to /register.
 */
export default function LoginPage() {
  return null;
}