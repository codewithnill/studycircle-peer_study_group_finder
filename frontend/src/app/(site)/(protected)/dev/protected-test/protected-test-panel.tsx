// "use client" must be the very first line. this panel runs in the browser,
// because it reads the shared login state.
"use client";

// borrows the hook that reads "who is logged in".
import { useAuth } from "@/hooks/use-auth";

/**
 * the panel of the protected test page. it uses plain html only (no tailwind classes), like the other dev pages.
 * the guard draws this panel only for a logged-in person, so seeing the name proves the guard let the person in.
 */
export function ProtectedTestPanel() {
  // the person from GET /auth/me. the guard has already checked that someone is logged in.
  const { user } = useAuth();

  return (
    // the same narrow column as the cookie test page, with only small inline styles for the layout.
    <div style={{ maxWidth: "40rem", margin: "0 auto", padding: "1rem", display: "flex", flexDirection: "column", gap: "1rem" }}>
      <h1>Protected test (development only)</h1>
      {/* safety: the name is shown as plain text inside {}, so react escapes it and it never runs as code.
          the "?." and "??" are only for typescript: the guard already made sure that user is not null. */}
      <p>You are logged in as {user?.name ?? "(unknown)"}.</p>
      <p>
        This page lives inside the (protected) group. A logged-out person who opens it is sent to /login,
        and comes back here after logging in.
      </p>
    </div>
  );
}
