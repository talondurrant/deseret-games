"use client";

import { create, type StoreApi, type UseBoundStore } from "zustand";
import { persist } from "zustand/middleware";
import { immer } from "zustand/middleware/immer";
import { idbStorage, profileKey } from "./storage";
import { addDays, daysBetween, type PuzzleDate } from "./date";
import type { PlayResult } from "./playStore";

export interface DayRecord {
  won: boolean;
  elapsedMs: number;
  moveCount: number;
}

export interface ProfileState {
  /** Sparse map of date -> result. The archive grid and streaks both read this. */
  history: Record<PuzzleDate, DayRecord>;
  currentStreak: number;
  maxStreak: number;
  lastPlayed: PuzzleDate | null;
  hydrated: boolean;
}

export interface ProfileActions {
  record(date: PuzzleDate, result: PlayResult): void;
  /**
   * Fold in records from elsewhere (the reader's account). Existing local
   * records win for the same date; streaks are recomputed from the result.
   */
  merge(records: Record<PuzzleDate, DayRecord>): void;
  /** Forget everything — on sign-out, so the next reader starts clean. */
  clear(): void;
  /** Streak decays with time even if the reader never opens the app. */
  streakAsOf(today: PuzzleDate): number;
  setHydrated(): void;
}

export type ProfileStore = UseBoundStore<StoreApi<ProfileState & ProfileActions>>;

const PROFILE_VERSION = 1;

function createProfileStore(gameId: string): ProfileStore {
  return create<ProfileState & ProfileActions>()(
    persist(
      immer((set, get) => ({
        history: {},
        currentStreak: 0,
        maxStreak: 0,
        lastPlayed: null,
        hydrated: false,

        record(date, result) {
          set((s) => {
            // Idempotent: replaying a finish (double-mount, StrictMode) must not
            // double-count a streak.
            const existing = s.history[date];
            s.history[date] = {
              won: result.won,
              elapsedMs: result.elapsedMs,
              moveCount: result.moveCount,
            };
            if (existing) return;

            if (!result.won) {
              s.currentStreak = 0;
            } else if (s.lastPlayed && daysBetween(s.lastPlayed, date) === 1) {
              s.currentStreak += 1;
            } else {
              s.currentStreak = 1;
            }

            s.maxStreak = Math.max(s.maxStreak, s.currentStreak);
            if (!s.lastPlayed || date > s.lastPlayed) s.lastPlayed = date;
          });
        },

        merge(records) {
          set((s) => {
            for (const [date, record] of Object.entries(records)) {
              if (!s.history[date]) s.history[date] = record;
            }
            Object.assign(s, streaksFrom(s.history));
          });
        },

        clear() {
          set((s) => {
            s.history = {};
            s.currentStreak = 0;
            s.maxStreak = 0;
            s.lastPlayed = null;
          });
        },

        streakAsOf(today) {
          const { lastPlayed, currentStreak, history } = get();
          if (!lastPlayed || currentStreak === 0) return 0;
          // Still alive if they won today, or if today's puzzle is the very next
          // one after their last win — the streak breaks only once a day is missed.
          if (lastPlayed === today) return currentStreak;
          if (addDays(lastPlayed, 1) === today && history[lastPlayed]?.won) {
            return currentStreak;
          }
          return 0;
        },

        setHydrated() {
          set((s) => {
            s.hydrated = true;
          });
        },
      })),
      {
        name: profileKey(gameId),
        storage: idbStorage,
        version: PROFILE_VERSION,
        skipHydration: true,
        partialize: (s) => ({
          history: s.history,
          currentStreak: s.currentStreak,
          maxStreak: s.maxStreak,
          lastPlayed: s.lastPlayed,
        }),
        onRehydrateStorage: () => (state) => {
          state?.setHydrated();
        },
      },
    ),
  );
}

/**
 * Streaks recomputed from a whole history, matching what `record` builds up
 * one day at a time: consecutive daily wins extend the run, and a loss or a
 * skipped day ends it.
 */
export function streaksFrom(
  history: Record<PuzzleDate, DayRecord>,
): Pick<ProfileState, "currentStreak" | "maxStreak" | "lastPlayed"> {
  const dates = Object.keys(history).sort();
  let run = 0;
  let maxStreak = 0;
  let previous: PuzzleDate | null = null;

  for (const date of dates) {
    if (!history[date].won) run = 0;
    else if (previous && daysBetween(previous, date) === 1 && run > 0) run += 1;
    else run = 1;
    maxStreak = Math.max(maxStreak, run);
    previous = date;
  }

  return { currentStreak: run, maxStreak, lastPlayed: previous };
}

/**
 * Wait for a store to finish reading IndexedDB, so a merge never races the
 * rehydrate and gets overwritten by it.
 */
export function whenHydrated(store: ProfileStore): Promise<void> {
  if (store.getState().hydrated) return Promise.resolve();
  return new Promise((resolve) => {
    const unsubscribe = store.subscribe((state) => {
      if (state.hydrated) {
        unsubscribe();
        resolve();
      }
    });
  });
}

/**
 * Memoized per game. Unlike the play store this one is a client-side singleton
 * on purpose: the reader's streak should still be loaded when they navigate
 * from the Mini to Spelling Bee without a full page load.
 *
 * Only ever call this from a client component after mount.
 */
const stores = new Map<string, ProfileStore>();

export function getProfileStore(gameId: string): ProfileStore {
  let store = stores.get(gameId);
  if (!store) {
    store = createProfileStore(gameId);
    void (store as unknown as { persist: { rehydrate: () => void } }).persist.rehydrate();
    stores.set(gameId, store);
  }
  return store;
}
