/**
 * All "what day is it" logic lives here. Never call `new Date()` directly in
 * game code — puzzle identity must be stable regardless of reader timezone.
 */

export const NEWSROOM_TZ = "America/Denver";

/** A puzzle date is always an ISO calendar day: "2026-08-24". */
export type PuzzleDate = string;

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

export function isPuzzleDate(value: string): value is PuzzleDate {
  return ISO_DAY.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
}

/**
 * Today, in newsroom time. Call this on the server and pass the result down as
 * a prop — do not call it in a client component, or readers in Tokyo will get
 * a different puzzle than readers in Salt Lake.
 */
export function currentPuzzleDate(now: Date = new Date()): PuzzleDate {
  // en-CA gives YYYY-MM-DD directly.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: NEWSROOM_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** Milliseconds until the next drop, for cache revalidation and countdowns. */
export function msUntilNextDrop(now: Date = new Date()): number {
  const today = currentPuzzleDate(now);
  const tomorrow = addDays(today, 1);
  // Midnight newsroom-time expressed as a UTC instant.
  const dropUtc = zonedMidnightToUtc(tomorrow);
  return Math.max(0, dropUtc - now.getTime());
}

export function addDays(date: PuzzleDate, delta: number): PuzzleDate {
  const [y, m, d] = date.split("-").map(Number);
  const utc = Date.UTC(y, m - 1, d + delta);
  return new Date(utc).toISOString().slice(0, 10);
}

export function daysBetween(from: PuzzleDate, to: PuzzleDate): number {
  const a = Date.parse(`${from}T00:00:00Z`);
  const b = Date.parse(`${to}T00:00:00Z`);
  return Math.round((b - a) / 86_400_000);
}

/**
 * Resolve newsroom-local midnight on `date` to a UTC timestamp. Handles DST by
 * asking Intl what the offset actually was on that day rather than assuming.
 */
function zonedMidnightToUtc(date: PuzzleDate): number {
  const naive = Date.parse(`${date}T00:00:00Z`);
  const offset = tzOffsetMs(naive);
  // Apply twice: the offset can shift across the boundary on DST days.
  return naive + tzOffsetMs(naive + offset);
}

function tzOffsetMs(utcMs: number): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: NEWSROOM_TZ,
    hour12: false,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(utcMs));

  const get = (type: string) => Number(parts.find((p) => p.type === type)!.value);
  const asUtc = Date.UTC(
    get("year"),
    get("month") - 1,
    get("day"),
    get("hour") % 24,
    get("minute"),
    get("second"),
  );
  return utcMs - asUtc;
}

// --- Presentation ----------------------------------------------------------
// The chrome shows dates in four distinct shapes across the mocks. They all
// format from a PuzzleDate so nothing re-derives "today" in the view layer.

const utc = (date: PuzzleDate) => new Date(`${date}T12:00:00Z`);

/** "Monday, August 24" — the mobile hub dateline. */
export function formatDateline(date: PuzzleDate): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(utc(date));
}

/** "Monday, August 24, 2026" — the desktop utility strip. */
export function formatDatelineLong(date: PuzzleDate): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(utc(date));
}

/** "Aug 24" — the play nav bar title. */
export function formatShortDate(date: PuzzleDate): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
  }).format(utc(date));
}

/** "AUGUST 2026" — the archive month header. */
export function formatMonth(date: PuzzleDate): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    month: "long",
    year: "numeric",
  })
    .format(utc(date))
    .toUpperCase();
}

/** "Friday" — used by "Friday's Beehive" in Jump back in. */
export function formatWeekday(date: PuzzleDate): string {
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "long" }).format(
    utc(date),
  );
}

/** Day of the month as a bare number, for calendar and thumb squares. */
export function dayOfMonth(date: PuzzleDate): number {
  return Number(date.slice(8, 10));
}

/** First day of the month containing `date`. */
export function startOfMonth(date: PuzzleDate): PuzzleDate {
  return `${date.slice(0, 7)}-01`;
}

export function addMonths(date: PuzzleDate, delta: number): PuzzleDate {
  const [y, m] = date.split("-").map(Number);
  const shifted = new Date(Date.UTC(y, m - 1 + delta, 1));
  return shifted.toISOString().slice(0, 10);
}

/** Every ISO day in the month containing `date`. */
export function daysInMonth(date: PuzzleDate): PuzzleDate[] {
  const [y, m] = date.split("-").map(Number);
  const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return Array.from({ length: count }, (_, i) => addDays(startOfMonth(date), i));
}

/** 0 = Sunday. Used to pad the calendar's leading cells. */
export function weekdayIndex(date: PuzzleDate): number {
  return utc(date).getUTCDay();
}

/** The Sunday-through-Saturday week containing `date`. */
export function weekOf(date: PuzzleDate): PuzzleDate[] {
  const sunday = addDays(date, -weekdayIndex(date));
  return Array.from({ length: 7 }, (_, i) => addDays(sunday, i));
}
