import SubscribePrompt from "@/components/ui/SubscribePrompt";
import AdSlot from "@/components/ui/AdSlot";

/**
 * The desktop right rail — identical on every page: the subscribe prompt,
 * then the 300 × 600. It sticks while the column scrolls, so the ad stays in
 * view without ever overlapping content. Hidden below 1024px.
 */
export default function Rail() {
  return (
    <aside className="hidden lg:block">
      <div className="sticky flex flex-col gap-7" style={{ top: 28 }}>
        <SubscribePrompt />
        <AdSlot width={300} height={600} />
      </div>
    </aside>
  );
}
