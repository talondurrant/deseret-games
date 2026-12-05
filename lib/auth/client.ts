"use client";

import { useEffect, useState } from "react";
import { createAuthClient, isAuthError } from "@neon/auth/next";
import { isAdmin } from "@/app/actions/account";

/**
 * Client side of the auth layer. Components use `useReader` and the action
 * helpers below; only this file knows which provider is behind them.
 */
export const authClient = createAuthClient();

export interface ClientReader {
  id: string;
  name: string;
  email: string;
}

/** The signed-in reader in client components. `pending` until the first check. */
export function useReader(): { reader: ClientReader | null; pending: boolean } {
  const { data, isPending } = authClient.useSession();
  const user = data?.user;
  return {
    reader: user
      ? {
          id: user.id,
          name: user.name,
          email: user.email,
        }
      : null,
    pending: isPending,
  };
}

/** Whether to show admin affordances. Asks the server, which owns the role. */
export function useIsAdmin(): boolean {
  const { reader } = useReader();
  const [admin, setAdmin] = useState<{ id: string; value: boolean } | null>(null);
  const id = reader?.id ?? null;

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    void isAdmin()
      .then((value) => !cancelled && setAdmin({ id, value }))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [id]);

  return Boolean(id && admin?.id === id && admin.value);
}

/** "Jordan Miller" → "JM"; falls back to the email's first letter. */
export function initialsOf(reader: ClientReader): string {
  const parts = reader.name.trim().split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : parts[0]?.[0];
  return (letters ?? reader.email[0] ?? "?").toUpperCase();
}

/** A reader-facing message for a failed sign-in or sign-up. */
export function authErrorMessage(error: unknown): string {
  if (isAuthError(error)) {
    if (error.code === "invalid_credentials") return "Wrong email or password.";
    if (error.message) return error.message;
  }
  return "Something went wrong. Try again.";
}
