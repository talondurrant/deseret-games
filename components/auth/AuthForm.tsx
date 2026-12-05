"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import SectionHead from "@/components/ui/SectionHead";
import { authClient, authErrorMessage } from "@/lib/auth/client";

/**
 * Sign in and create account — one form, two modes. Guests can play without
 * an account; signing in is what carries a record between browsers.
 */
export default function AuthForm({ mode, next }: { mode: "sign-in" | "sign-up"; next: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const signUp = mode === "sign-up";

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const name = String(form.get("name") ?? "").trim();

    setBusy(true);
    setError(null);
    try {
      if (signUp) await authClient.signUp.email({ email, password, name });
      else await authClient.signIn.email({ email, password });
      router.push(next);
      router.refresh();
    } catch (err) {
      setError(authErrorMessage(err));
      setBusy(false);
    }
  };

  const google = async () => {
    setError(null);
    try {
      await authClient.signIn.social({
        provider: "google",
        callbackURL: new URL(next, window.location.origin).toString(),
      });
    } catch (err) {
      setError(authErrorMessage(err));
    }
  };

  const otherMode = signUp ? "/sign-in" : "/sign-up";
  const otherHref = next === "/" ? otherMode : `${otherMode}?next=${encodeURIComponent(next)}`;

  return (
    <div className="mx-auto w-full max-w-[440px] px-5 pt-4 pb-4 lg:mx-0 lg:px-0 lg:pt-0">
      <SectionHead title={signUp ? "Create an account" : "Sign in"} />
      <p className="deck mt-4" style={{ fontSize: 15 }}>
        {signUp
          ? "Keep your streaks and stats on every device."
          : "Pick up your streaks and stats where you left them."}
      </p>

      <form onSubmit={submit} className="mt-6 flex flex-col gap-4">
        {signUp && <Field name="name" label="Name" autoComplete="name" required />}
        <Field name="email" label="Email" type="email" autoComplete="email" required />
        <Field
          name="password"
          label="Password"
          type="password"
          autoComplete={signUp ? "new-password" : "current-password"}
          minLength={8}
          required
        />

        {error && (
          <p
            role="alert"
            style={{ fontFamily: "var(--font-ui)", fontSize: 13, color: "var(--color-true)" }}
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="btn btn-primary w-full"
          style={{ height: 48, opacity: busy ? 0.6 : 1 }}
        >
          {busy ? "One moment…" : signUp ? "Create account" : "Sign in"}
        </button>
      </form>

      <div
        className="my-5 flex items-center gap-3"
        style={{ fontFamily: "var(--font-ui)", fontSize: 11, color: "var(--color-mute)" }}
      >
        <span className="h-px flex-1" style={{ background: "var(--hair)" }} />
        OR
        <span className="h-px flex-1" style={{ background: "var(--hair)" }} />
      </div>

      <button
        type="button"
        onClick={google}
        className="btn btn-outline w-full"
        style={{ height: 48 }}
      >
        Continue with Google
      </button>

      <p
        className="mt-6 text-center"
        style={{ fontFamily: "var(--font-text)", fontSize: 14, color: "var(--color-ink-2)" }}
      >
        {signUp ? "Already have an account? " : "New here? "}
        <Link href={otherHref} className="text-ink underline">
          {signUp ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </div>
  );
}

function Field({
  label,
  ...input
}: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex flex-col gap-1.5">
      <span
        style={{
          fontFamily: "var(--font-ui)",
          fontWeight: 600,
          fontSize: 10.5,
          letterSpacing: "0.12em",
          textTransform: "uppercase",
          color: "var(--color-ink-2)",
        }}
      >
        {label}
      </span>
      <input
        {...input}
        className="w-full bg-paper"
        style={{
          height: 46,
          padding: "0 12px",
          border: "1px solid var(--hair-22)",
          borderRadius: 4,
          fontFamily: "var(--font-text)",
          fontSize: 16,
        }}
      />
    </label>
  );
}
