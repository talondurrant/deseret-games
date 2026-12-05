"use client";

import { useEffect } from "react";
import Link from "next/link";
import AppShell, { PageLayout } from "@/components/chrome/AppShell";
import SectionHead from "@/components/ui/SectionHead";
import { currentPuzzleDate } from "@/lib/games/date";

/**
 * Anything that throws while rendering a page — most likely a puzzle payload
 * that fails its game's `parsePuzzle`. Readers get a way out; the details go
 * to the console and the server log.
 */
export default function ErrorPage({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <AppShell today={currentPuzzleDate()}>
      <PageLayout>
        <div className="px-5 pt-4 lg:p-0">
          <SectionHead title="Something went wrong" />
          <p className="deck mt-5" style={{ fontSize: 15, maxWidth: 420 }}>
            This puzzle didn&rsquo;t load. Try again, or pick another from today&rsquo;s
            puzzles.
          </p>
          <div className="mt-6 flex gap-2.5">
            <button
              type="button"
              onClick={() => retry()}
              className="btn btn-primary"
              style={{ height: 48, padding: "0 24px" }}
            >
              Try again
            </button>
            <Link href="/" className="btn btn-outline" style={{ height: 48, padding: "0 24px" }}>
              Today&rsquo;s puzzles
            </Link>
          </div>
        </div>
      </PageLayout>
    </AppShell>
  );
}
