import {
  boolean,
  date,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

/**
 * Puzzles are authored in the admin as drafts and go live when published. A
 * published puzzle is served on its date and in the archive afterwards; drafts
 * are only ever visible to admins.
 */
export const puzzleStatus = pgEnum("puzzle_status", ["draft", "published"]);

export const puzzles = pgTable(
  "puzzles",
  {
    id: serial("id").primaryKey(),
    /** A `GameModule` id from `games/index.ts`. */
    gameId: text("game_id").notNull(),
    /** The puzzle date in newsroom time, `YYYY-MM-DD`. */
    date: date("date", { mode: "string" }).notNull(),
    status: puzzleStatus("status").notNull().default("draft"),
    /** Game-specific; validated by the module's `parsePuzzle` on read and write. */
    payload: jsonb("payload").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    publishedAt: timestamp("published_at", { withTimezone: true }),
  },
  (t) => [uniqueIndex("puzzles_game_date").on(t.gameId, t.date)],
);

/**
 * One finished puzzle per reader per game per date — the server copy of the
 * profile store's history. `userId` is a Neon Auth user id; the auth tables
 * live in the `neon_auth` schema, which Neon manages, so there is no FK.
 */
export const results = pgTable(
  "results",
  {
    userId: text("user_id").notNull(),
    gameId: text("game_id").notNull(),
    date: date("date", { mode: "string" }).notNull(),
    won: boolean("won").notNull(),
    elapsedMs: integer("elapsed_ms").notNull(),
    moveCount: integer("move_count").notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.gameId, t.date] })],
);

export type Puzzle = typeof puzzles.$inferSelect;
export type Result = typeof results.$inferSelect;

/**
 * The daily reminder list: readers who asked to be emailed when the day's
 * puzzles drop. Nothing sends yet — this is the list a sender would read.
 * Keyed by lower-cased email so signing up twice is a no-op; `userId` is set
 * when the reader was signed in.
 */
export const reminders = pgTable("reminders", {
  email: text("email").primaryKey(),
  userId: text("user_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Reminder = typeof reminders.$inferSelect;
