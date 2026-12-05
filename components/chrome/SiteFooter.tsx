import Wordmark from "@/components/ui/Wordmark";
import { FOOTER_LINKS } from "@/lib/games/seed";

/** The desktop footer strip. Mobile ends at the tab bar and has none. */
export default function SiteFooter() {
  return (
    <footer className="mt-auto hidden bg-ink lg:block" style={{ padding: "22px 28px" }}>
      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-8">
        <Wordmark variant="footer" />
        <nav className="flex items-center gap-7">
          {FOOTER_LINKS.map((label) => (
            <span
              key={label}
              style={{
                fontFamily: "var(--font-ui)",
                fontWeight: 400,
                fontSize: 12,
                color: "rgba(255,255,255,.65)",
              }}
            >
              {label}
            </span>
          ))}
        </nav>
      </div>
    </footer>
  );
}
