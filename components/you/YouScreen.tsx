"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { keys as idbKeys, del as idbDel } from "idb-keyval";
import SectionHead from "@/components/ui/SectionHead";
import Newsletter from "@/components/ui/Newsletter";
import AdSlot from "@/components/ui/AdSlot";
import { useAds } from "@/components/providers/AppProviders";
import { useHubModel } from "@/components/hub/useHubModel";
import { FOOTER_LINKS } from "@/lib/games/seed";
import { initialsOf, useIsAdmin, useReader } from "@/lib/auth/client";
import { signOutReader } from "@/components/providers/AccountSync";
import type { PuzzleDate } from "@/lib/games/date";

/**
 * The fourth tab. The handoff names it in the tab bar but never draws it, so
 * this is built in the same grammar and kept to what the rest of the product
 * already implies: who you are, what's left today, and the ad-free switch the
 * handoff insists must be a first-class layout rather than a gap.
 */
export default function YouScreen({ today }: { today: PuzzleDate }) {
  const { showAds, setShowAds } = useAds();
  const { all, stats } = useHubModel(today);
  const [confirming, setConfirming] = useState(false);
  const [cleared, setCleared] = useState(false);

  const resetProgress = async () => {
    try {
      const stored = await idbKeys<string>();
      await Promise.all(
        stored
          .filter((key) => key.startsWith("play:") || key.startsWith("profile:"))
          .map((key) => idbDel(key)),
      );
      setCleared(true);
      // The stores hold their rehydrated copies in memory; a reload is the
      // honest way to show a clean slate.
      window.location.reload();
    } catch {
      setConfirming(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[520px] pb-8 lg:grid lg:max-w-[1280px] lg:grid-cols-[1fr_300px] lg:gap-7 lg:p-7">
      <div className="lg:max-w-[600px]">
        <div className="px-5 pt-4 lg:px-0 lg:pt-0">
          <SectionHead title="You" />
        </div>

        {/* Account */}
        <Account />

        <div className="mt-4 px-5 lg:px-0">
          <button type="button" className="btn btn-primary w-full" style={{ height: 48 }}>
            Subscribe
          </button>
        </div>

        {/* Today */}
        <div className="mt-7 px-5 lg:px-0">
          <div className="rule-strong-t flex items-baseline justify-between pt-3">
            <span className="strap">Today</span>
            <span
              style={{
                fontFamily: "var(--font-ui)",
                fontSize: 11.5,
                color: "var(--color-ink-2)",
              }}
            >
              {stats.solvedToday} of {stats.totalToday} solved
            </span>
          </div>
          <div className="mt-1">
            {all.map(({ config, status, gridMeta }, i) => (
              <Link
                key={config.id}
                href={`/games/${config.id}`}
                className="row-hover flex items-baseline justify-between gap-4 py-3.5"
                style={{ borderTop: i === 0 ? undefined : "1px solid var(--hair)" }}
              >
                <span style={{ fontFamily: "var(--font-text)", fontSize: 15 }}>
                  {config.title}
                </span>
                <span
                  className="shrink-0"
                  style={{
                    fontFamily: "var(--font-ui)",
                    fontSize: 12,
                    fontWeight: status === "solved" ? 600 : 400,
                    color: status === "solved" ? "var(--color-ink)" : "var(--color-ink-2)",
                  }}
                >
                  {gridMeta}
                </span>
              </Link>
            ))}
          </div>
        </div>

        {/* Settings */}
        <div className="mt-7 px-5 lg:px-0">
          <div className="rule-strong-t pt-3">
            <span className="strap">Settings</span>
          </div>

          <div className="hair-b flex items-center justify-between gap-4 py-4">
            <div className="min-w-0">
              <div style={{ fontFamily: "var(--font-text)", fontSize: 15 }}>
                Show ads
              </div>
              <div
                className="deck"
                style={{ marginTop: 3, fontSize: 12.5, fontFamily: "var(--font-ui)" }}
              >
                Off is the subscriber layout — every slot is removed, not blanked.
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={showAds}
              aria-label="Show ads"
              onClick={() => setShowAds(!showAds)}
              className="shrink-0"
              style={{
                width: 52,
                height: 30,
                background: showAds ? "var(--color-ink)" : "var(--color-tint)",
                border: showAds ? "none" : "1px solid var(--hair-22)",
                position: "relative",
                transition: "background-color 160ms var(--ease)",
              }}
            >
              <span
                style={{
                  position: "absolute",
                  top: 4,
                  left: showAds ? 26 : 4,
                  width: 22,
                  height: 22,
                  background: showAds ? "var(--color-accent)" : "var(--color-ink)",
                  transition: "left 160ms var(--ease)",
                }}
              />
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 py-4">
            <div className="min-w-0">
              <div style={{ fontFamily: "var(--font-text)", fontSize: 15 }}>
                Reset saved progress
              </div>
              <div
                className="deck"
                style={{ marginTop: 3, fontSize: 12.5, fontFamily: "var(--font-ui)" }}
              >
                Clears every saved puzzle and streak in this browser.
              </div>
            </div>
            {confirming ? (
              <div className="flex shrink-0 gap-2">
                <button
                  type="button"
                  onClick={resetProgress}
                  className="btn btn-primary"
                  style={{ height: 34, padding: "0 14px", fontSize: 12 }}
                >
                  {cleared ? "Cleared" : "Confirm"}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirming(false)}
                  className="btn btn-outline"
                  style={{ height: 34, padding: "0 14px", fontSize: 12 }}
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirming(true)}
                className="btn btn-outline shrink-0"
                style={{ height: 34, padding: "0 16px", fontSize: 12 }}
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Mobile has no footer strip, so the same links live here. */}
        <div className="mt-7 px-5 lg:hidden">
          <div className="rule-strong-t pt-3">
            <span className="strap">More</span>
          </div>
          {FOOTER_LINKS.map((label, i) => (
            <div
              key={label}
              className="flex items-center justify-between py-3.5"
              style={{ borderTop: i === 0 ? undefined : "1px solid var(--hair)" }}
            >
              <span style={{ fontFamily: "var(--font-text)", fontSize: 15 }}>{label}</span>
              <ArrowRight size={14} strokeWidth={1.8} className="text-ink-2" aria-hidden />
            </div>
          ))}
        </div>
      </div>

      <aside className="hidden lg:flex lg:flex-col lg:gap-7">
        <AdSlot width={300} height={600} />
        <Newsletter />
      </aside>
    </div>
  );
}

function Account() {
  const { reader, pending } = useReader();
  const admin = useIsAdmin();
  const [signingOut, setSigningOut] = useState(false);

  if (pending) return <div className="mt-4" style={{ height: 44 }} aria-busy="true" />;

  if (!reader) {
    return (
      <div className="mt-4 px-5 lg:px-0">
        <p className="deck" style={{ fontSize: 15 }}>
          You&rsquo;re playing as a guest. Your record lives in this browser only &mdash; sign
          in to keep it on every device.
        </p>
        <div className="mt-4 flex gap-2.5">
          <Link
            href="/sign-in?next=/you"
            className="btn btn-outline flex-1"
            style={{ height: 48 }}
          >
            Sign in
          </Link>
          <Link
            href="/sign-up?next=/you"
            className="btn btn-outline flex-1"
            style={{ height: 48 }}
          >
            Create account
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-4 flex items-center gap-4 px-5 lg:px-0">
      <span
        className="flex shrink-0 items-center justify-center"
        style={{
          width: 44,
          height: 44,
          border: "1px solid var(--hair-22)",
          fontFamily: "var(--font-ui)",
          fontWeight: 600,
          fontSize: 15,
        }}
      >
        {initialsOf(reader)}
      </span>
      <div className="min-w-0 flex-1">
        <div className="display truncate" style={{ fontSize: 20, lineHeight: 1.1 }}>
          {reader.name}
        </div>
        <div
          className="truncate"
          style={{
            marginTop: 3,
            fontFamily: "var(--font-ui)",
            fontSize: 12,
            color: "var(--color-ink-2)",
          }}
        >
          {reader.email}
        </div>
      </div>
      {admin && (
        <Link href="/admin" className="link-meta shrink-0">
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
        className="link-meta shrink-0"
      >
        {signingOut ? "Signing out…" : "Sign out"}
      </button>
    </div>
  );
}
