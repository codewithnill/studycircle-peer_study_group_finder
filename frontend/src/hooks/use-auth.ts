// borrows useContext from react. it reads the value of a shared box (a context).
import { useContext } from "react";
// borrows the shared "who is logged in" box and its type.
import { AuthContext, type AuthContextValue } from "@/components/auth-provider";

/**
 * reads "who is logged in" from anywhere inside the app.
 * example: const { status, user } = useAuth();
 * it can be used only in client components, because it reads browser-side state.
 */
export function useAuth(): AuthContextValue {
  // reads the box. it is null when this hook is used outside <AuthProvider>.
  const value = useContext(AuthContext);

  // a clear message for a common mistake, instead of a confusing "cannot read property of null" later.
  if (value === null) {
    throw new Error("useAuth() must be used inside <AuthProvider>.");
  }

  return value;
}