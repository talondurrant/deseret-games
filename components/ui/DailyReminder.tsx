"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useReader } from "@/lib/auth/client";
import {
  reminderStatus,
  subscribeReminder,
  unsubscribeReminder,
} from "@/app/actions/reminders";

/**
 * The daily reminder: "email me when the puzzles drop". Signed-in readers get
 * one button that uses their account email; guests type an address.
 */

export function useReminder() {
  const { reader, pending } = useReader();
  const readerId = reader?.id ?? null;
  // The server's answer for the signed-in reader, tagged with whose it is.
  const [fetched, setFetched] = useState<{ id: string; on: boolean } | null>(null);
  // Set by this component's own subscribe/unsubscribe, for guests and readers.
  const [local, setLocal] = useState<{ id: string | null; on: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  useEffect(() => {
    if (!readerId) return;
    let live = true;
    reminderStatus()
      .then((on) => live && setFetched({ id: readerId, on }))
      .catch(() => live && setFetched({ id: readerId, on: false }));
    return () => {
      live = false;
    };
  }, [readerId]);

  // Guests are never "on" until they sign up here — the server can't tell it's them.
  const on: boolean | null = pending
    ? null
    : local?.id === readerId
      ? local.on
      : readerId
        ? fetched?.id === readerId
          ? fetched.on
          : null
        : false;

  const subscribe = async (email?: string) => {
    setBusy(true);
    setError(null);
    try {
      const result = await subscribeReminder(email);
      if (result.ok) {
        setLocal({ id: readerId, on: true });
        setSentTo(result.email);
      } else setError(result.error);
    } catch {
      setError("Something went wrong. Try again.");
    }
    setBusy(false);
  };

  const unsubscribe = async () => {
    setBusy(true);
    try {
      if (await unsubscribeReminder()) setLocal({ id: readerId, on: false });
    } catch {
      setError("Something went wrong. Try again.");
    }
    setBusy(false);
  };

  return { reader, ready: on !== null, on, busy, error, sentTo, subscribe, unsubscribe };
}

/** The card: hub, results card. `wide` sets the form beside the headline. */
export default function DailyReminder({ wide = false }: { wide?: boolean }) {
  const { reader, ready, on, busy, error, sentTo, subscribe } = useReminder();

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email") ?? "");
    void subscribe(email);
  };

  return (
    <div
      className={`bg-tint ${wide ? "flex items-center gap-10" : ""}`}
      style={{ padding: wide ? "22px 24px" : "18px 18px 20px" }}
    >
      <div className={wide ? "min-w-0 flex-1" : ""}>
        <div className="strap" style={{ fontSize: 10, letterSpacing: "0.16em" }}>
          Daily reminder
        </div>
        <p className="display" style={{ marginTop: 8, fontSize: wide ? 22 : 20, lineHeight: 1.2 }}>
          Tomorrow&rsquo;s puzzles in your inbox, first thing.
        </p>
      </div>

      <div className={wide ? "w-[380px] shrink-0" : ""}>

      {!ready ? (
        <div style={{ height: 58 }} aria-busy="true" />
      ) : on ? (
        <p role="status" className="deck" style={{ marginTop: 12, fontSize: 14 }}>
          You&rsquo;re on the list. Look for it each morning
          {sentTo || reader ? (
            <>
              {" "}at <strong className="font-semibold">{sentTo ?? reader?.email}</strong>
            </>
          ) : null}
          .
        </p>
      ) : reader ? (
        <>
          <p className="deck" style={{ marginTop: 8, fontSize: 14 }}>
            We&rsquo;ll send it to {reader.email}.
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={() => subscribe()}
            className="btn btn-primary mt-4 w-full"
            style={{ height: 44, opacity: busy ? 0.6 : 1 }}
          >
            Remind me daily
          </button>
        </>
      ) : (
        <form onSubmit={submit} className="mt-4 flex gap-2">
          <input
            name="email"
            type="email"
            required
            placeholder="you@email.com"
            aria-label="Email address"
            autoComplete="email"
            className="input min-w-0 flex-1"
          />
          <button
            type="submit"
            disabled={busy}
            className="btn btn-primary shrink-0"
            style={{ height: 42, padding: "0 16px", fontSize: 13, opacity: busy ? 0.6 : 1 }}
          >
            Remind me
          </button>
        </form>
      )}

      {error && (
        <p
          role="alert"
          style={{
            marginTop: 8,
            fontFamily: "var(--font-ui)",
            fontSize: 13,
            color: "var(--color-true)",
          }}
        >
          {error}
        </p>
      )}
      </div>
    </div>
  );
}
