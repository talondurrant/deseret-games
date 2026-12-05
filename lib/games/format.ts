/** Clock display shared by the progress strip, results card, and stats rows. */

/** 188_000 → "03:08". Used wherever a solve time is shown. */
export function formatClock(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

/** 188_000 → "3:08". The compact form used in meta lines. */
export function formatShortClock(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

/** Parse "3:24" back to ms, so seeded averages and live times can be compared. */
export function parseClock(value: string): number {
  const [minutes, seconds] = value.split(":").map(Number);
  return (minutes * 60 + seconds) * 1000;
}
