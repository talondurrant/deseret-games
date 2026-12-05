import Link from "next/link";
import AppShell, { PageLayout } from "@/components/chrome/AppShell";
import SectionHead from "@/components/ui/SectionHead";
import { currentPuzzleDate } from "@/lib/games/date";

/**
 * Reached by a bad game slug, a malformed date, or a reader guessing at
 * tomorrow's puzzle — the last of which the play route rejects on purpose.
 */
export default function NotFound() {
  const today = currentPuzzleDate();

  return (
    <AppShell today={today}>
      <PageLayout>
        <div className="px-5 pt-4 lg:p-0">
          <SectionHead title="Not found" />
          <p className="deck mt-5" style={{ fontSize: 15, maxWidth: 420 }}>
            That puzzle isn&rsquo;t here. Tomorrow&rsquo;s drops at midnight, Mountain time —
            until then, today&rsquo;s puzzles are waiting.
          </p>
          <div className="mt-6 flex gap-2.5">
            <Link href="/" className="btn btn-primary" style={{ height: 48, padding: "0 24px" }}>
              Today&rsquo;s puzzles
            </Link>
            <Link
              href="/archive"
              className="btn btn-outline"
              style={{ height: 48, padding: "0 24px" }}
            >
              Archive
            </Link>
          </div>
        </div>
      </PageLayout>
    </AppShell>
  );
}
