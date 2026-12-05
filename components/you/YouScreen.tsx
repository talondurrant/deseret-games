"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { keys as idbKeys, del as idbDel } from "idb-keyval";
import SectionHead from "@/components/ui/SectionHead";
import AdSlot from "@/components/ui/AdSlot";
import SubscribePrompt from "@/components/ui/SubscribePrompt";
import { useReminder } from "@/components/ui/DailyReminder";
import { useAds } from "@/components/providers/AppProviders";
import { PageLayout } from "@/components/chrome/AppShell";
import ReaderRecord from "./ReaderRecord";
import { initialsOf, useIsAdmin, useReader } from "@/lib/auth/client";
import { signOutReader } from "@/components/providers/AccountSync";
import type { PuzzleDate } from "@/lib/games/date";

/**
 * Everything about the reader, behind their avatar, in three parts: who they
 * are, how they're doing, and their settings. How they rank against everyone
 * else is the public Stats page.
 */
export default function YouScreen({ today }: { today: PuzzleDate }) {
  return (
    <PageLayout>
      <div className="px-5 pt-4 lg:px-0 lg:pt-0">
        <SectionHead title="You" />
      </div>

      <Profile />
      <ReaderRecord today={today} />
      <Settings />

      {/* Mobile has no rail: the subscribe ask and the ad close the column. */}
      <div className="mt-8 flex flex-col gap-7 px-5 lg:hidden">
        <SubscribePrompt />
        <AdSlot width={300} height={250} note="below your settings" fullWidth />
      </div>
    </PageLayout>
  );
}

// --- Profile -----------------------------------------------------------------

function Profile() {
  const { reader, pending } = useReader();
  const admin = useIsAdmin();
  const [signingOut, setSigningOut] = useState(false);

  return (
    <div className="mt-5 px-5 lg:px-0">
      <div
        className="flex flex-wrap items-center gap-x-4 gap-y-3"
        style={{ border: "1px solid var(--hair-14)", padding: "16px 18px", minHeight: 82 }}
        aria-busy={pending}
      >
        {pending ? null : reader ? (
          <>
            <span
              className="flex shrink-0 items-center justify-center bg-ink"
              style={{
                width: 48,
                height: 48,
                color: "var(--color-paper)",
                fontFamily: "var(--font-ui)",
                fontWeight: 600,
                fontSize: 16,
              }}
            >
              {initialsOf(reader)}
            </span>
            <div className="min-w-0 flex-1">
              <div className="display truncate" style={{ fontSize: 21, lineHeight: 1.1 }}>
                {reader.name}
              </div>
              <div
                className="truncate"
                style={{
                  marginTop: 4,
                  fontFamily: "var(--font-ui)",
                  fontSize: 12.5,
                  color: "var(--color-ink-2)",
                }}
              >
                {reader.email}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {admin && (
                <Link
                  href="/admin"
                  className="btn btn-outline"
                  style={{ height: 34, padding: "0 14px", fontSize: 12 }}
                >
                  Admin
                </Link>
              )}
              <button
                type="button"
                disabled={signingOut}
                onClick={async () => {
                  setSigningOut(true);
                  await signOutReader().catch(() => setSigningOut(false));
                }}
                className="btn btn-outline"
                style={{ height: 34, padding: "0 14px", fontSize: 12 }}
              >
                {signingOut ? "Signing out…" : "Sign out"}
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="min-w-0 flex-1" style={{ flexBasis: 260 }}>
              <div className="display" style={{ fontSize: 21, lineHeight: 1.1 }}>
                Playing as a guest
              </div>
              <p className="deck" style={{ marginTop: 4, fontSize: 14 }}>
                Your stats live in this browser only. Sign in to keep them on every device and
                get on the leaderboards.
              </p>
            </div>
            <div className="flex w-full gap-2 sm:w-auto">
              <Link
                href="/sign-in?next=/you"
                className="btn btn-primary flex-1 sm:flex-none"
                style={{ height: 40, padding: "0 18px", fontSize: 13 }}
              >
                Sign in
              </Link>
              <Link
                href="/sign-up?next=/you"
                className="btn btn-outline flex-1 sm:flex-none"
                style={{ height: 40, padding: "0 18px", fontSize: 13 }}
              >
                Create account
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// --- Settings ----------------------------------------------------------------

function Settings() {
  const { showAds, setShowAds } = useAds();
  const reminder = useReminder();
  const [confirming, setConfirming] = useState(false);

  const resetProgress = async () => {
    try {
      const stored = await idbKeys<string>();
      await Promise.all(
        stored
          .filter((key) => key.startsWith("play:") || key.startsWith("profile:"))
          .map((key) => idbDel(key)),
      );
      // The stores hold their rehydrated copies in memory; a reload is the
      // honest way to show a clean slate.
      window.location.reload();
    } catch {
      setConfirming(false);
    }
  };

  const small = { height: 34, padding: "0 14px", fontSize: 12 };

  return (
    <section className="mt-8 px-5 lg:px-0">
      <div className="rule-strong-t pt-3">
        <span className="strap">Settings</span>
      </div>

      <SettingRow
        title="Daily reminder"
        detail={
          reminder.reader
            ? `An email to ${reminder.reader.email} when the day's puzzles drop.`
            : "An email when the day's puzzles drop. Sign in to turn it on here."
        }
      >
        {reminder.reader ? (
          <Switch
            label="Daily reminder"
            on={reminder.on === true}
            disabled={!reminder.ready || reminder.busy}
            onChange={(on) => (on ? reminder.subscribe() : reminder.unsubscribe())}
          />
        ) : (
          <Link href="/sign-in?next=/you" className="btn btn-outline" style={small}>
            Sign in
          </Link>
        )}
      </SettingRow>

      <SettingRow
        title="Show ads"
        detail="Off is the subscriber layout — every slot is removed, not blanked."
      >
        <Switch label="Show ads" on={showAds} onChange={setShowAds} />
      </SettingRow>

      <SettingRow
        title="Reset saved progress"
        detail="Clears every saved puzzle and streak in this browser."
        last
      >
        {confirming ? (
          <div className="flex gap-2">
            <button type="button" onClick={resetProgress} className="btn btn-primary" style={small}>
              Confirm
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className="btn btn-outline"
              style={small}
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="btn btn-outline"
            style={small}
          >
            Reset
          </button>
        )}
      </SettingRow>
    </section>
  );
}

function SettingRow({
  title,
  detail,
  last = false,
  children,
}: {
  title: string;
  detail: string;
  last?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={`flex items-center justify-between gap-4 py-4 ${last ? "" : "hair-b"}`}>
      <div className="min-w-0">
        <div style={{ fontFamily: "var(--font-text)", fontSize: 15 }}>{title}</div>
        <div className="deck" style={{ marginTop: 3, fontSize: 12.5, fontFamily: "var(--font-ui)" }}>
          {detail}
        </div>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function Switch({
  label,
  on,
  disabled = false,
  onChange,
}: {
  label: string;
  on: boolean;
  disabled?: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!on)}
      style={{
        display: "block",
        width: 52,
        height: 30,
        background: on ? "var(--color-ink)" : "var(--color-tint)",
        border: on ? "none" : "1px solid var(--hair-22)",
        position: "relative",
        opacity: disabled ? 0.5 : 1,
        transition: "background-color 160ms var(--ease)",
      }}
    >
      <span
        style={{
          position: "absolute",
          top: 4,
          left: on ? 26 : 4,
          width: 22,
          height: 22,
          background: on ? "var(--color-accent)" : "var(--color-ink)",
          transition: "left 160ms var(--ease)",
        }}
      />
    </button>
  );
}
