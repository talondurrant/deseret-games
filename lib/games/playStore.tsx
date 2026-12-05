"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { createStore, useStore, type StoreApi } from "zustand";
import { persist } from "zustand/middleware";
import { immer } from "zustand/middleware/immer";
import { idbStorage, playKey } from "./storage";
import type { PuzzleDate } from "./date";

export type PlayStatus = "unstarted" | "playing" | "won" | "lost";

export interface PlayResult {
  won: boolean;
  elapsedMs: number;
  moveCount: number;
}

/**
 * The only thing each game implements. Everything else — timing, persistence,
 * status transitions, resume — is shared. Board and Move are game-specific and
 * must be JSON-serializable.
 */
export interface GameRules<Puzzle, Board, Move> {
  gameId: string;
  /** Fresh board from the puzzle payload. Must be pure. */
  createBoard(puzzle: Puzzle): Board;
  /**
   * Apply one move. Mutate `board` freely — it's an Immer draft.
   * Return an outcome to end the game, or nothing to keep playing.
   */
  applyMove(board: Board, move: Move, puzzle: Puzzle): "won" | "lost" | void;
  /** Bump when board shape changes incompatibly; invalidates stale saves. */
  version: number;
}

export interface PlayState<Board, Move> {
  status: PlayStatus;
  board: Board;
  moves: Move[];
  /** Accumulated active play time. Excludes time with the tab hidden. */
  elapsedMs: number;
  resumedAt: number | null;
  hydrated: boolean;
}

export interface PlayActions<Move> {
  start(): void;
  play(move: Move): void;
  pause(): void;
  resume(): void;
  reset(): void;
  result(): PlayResult | null;
  setHydrated(): void;
}

export type PlayStore<Board, Move> = StoreApi<PlayState<Board, Move> & PlayActions<Move>>;

/** The slice of zustand's persist middleware API we drive by hand. */
type Rehydratable = { persist: { rehydrate: () => Promise<void> | void } };

/**
 * `Board` and `Move` are unconstrained generics, and immer maps them through
 * `Draft<T>` inside the producer. TypeScript can't prove `Draft<Board>` and
 * `Board` are the same type for an arbitrary `Board`, so the casts below are
 * load-bearing at the type level only — the values are exactly what they claim.
 */
export function createPlayStore<Puzzle, Board, Move>(
  rules: GameRules<Puzzle, Board, Move>,
  puzzle: Puzzle,
  date: PuzzleDate,
  onFinish?: (result: PlayResult) => void,
): PlayStore<Board, Move> {
  const store = createStore<PlayState<Board, Move> & PlayActions<Move>>()(
    persist(
      immer((set, get) => ({
        status: "unstarted",
        board: rules.createBoard(puzzle),
        moves: [],
        elapsedMs: 0,
        resumedAt: null,
        hydrated: false,

        start() {
          if (get().status !== "unstarted") return;
          set((s) => {
            s.status = "playing";
            s.resumedAt = Date.now();
          });
        },

        play(move) {
          if (get().status === "unstarted") get().start();
          if (get().status !== "playing") return;

          let finished: "won" | "lost" | undefined;
          set((s) => {
            const outcome = rules.applyMove(s.board as Board, move, puzzle);
            (s.moves as Move[]).push(move);
            if (outcome) {
              s.status = outcome;
              s.elapsedMs += s.resumedAt ? Date.now() - s.resumedAt : 0;
              s.resumedAt = null;
              finished = outcome;
            }
          });

          if (finished) {
            const s = get();
            onFinish?.({
              won: finished === "won",
              elapsedMs: s.elapsedMs,
              moveCount: s.moves.length,
            });
          }
        },

        pause() {
          set((s) => {
            if (s.status !== "playing" || !s.resumedAt) return;
            s.elapsedMs += Date.now() - s.resumedAt;
            s.resumedAt = null;
          });
        },

        resume() {
          set((s) => {
            if (s.status !== "playing" || s.resumedAt) return;
            s.resumedAt = Date.now();
          });
        },

        reset() {
          set((s) => {
            s.status = "unstarted";
            s.board = rules.createBoard(puzzle) as typeof s.board;
            s.moves = [];
            s.elapsedMs = 0;
            s.resumedAt = null;
          });
        },

        result() {
          const s = get();
          if (s.status !== "won" && s.status !== "lost") return null;
          return { won: s.status === "won", elapsedMs: s.elapsedMs, moveCount: s.moves.length };
        },

        setHydrated() {
          set((s) => {
            s.hydrated = true;
          });
        },
      })),
      {
        name: playKey(rules.gameId, date),
        storage: idbStorage,
        version: rules.version,
        // Critical in App Router: the store is constructed during SSR too.
        // Hydrating from IndexedDB there is impossible and hydrating during
        // render causes a mismatch, so we rehydrate explicitly in an effect.
        skipHydration: true,
        partialize: (s) => ({
          status: s.status,
          board: s.board,
          moves: s.moves,
          elapsedMs: s.elapsedMs,
        }),
        // A stored game is never "in progress" across a reload — treat resume
        // as a fresh timer segment so a reader who closed the tab overnight
        // doesn't come back to a 9-hour solve time.
        merge: (persisted, current) => ({
          ...current,
          ...(persisted as object),
          resumedAt: null,
        }),
        onRehydrateStorage: () => (state) => {
          state?.setHydrated?.();
        },
      },
    ),
  );

  return store as unknown as PlayStore<Board, Move>;
}

// --- React wiring -----------------------------------------------------------

const PlayStoreContext = createContext<PlayStore<unknown, unknown> | null>(null);

/**
 * The store is created once per mount, from a lazy `useState` initializer. A
 * module-level singleton would leak state between requests on the server and
 * between games during client navigation.
 */
export function PlayStoreProvider<Puzzle, Board, Move>({
  rules,
  puzzle,
  date,
  onFinish,
  children,
}: {
  rules: GameRules<Puzzle, Board, Move>;
  puzzle: Puzzle;
  date: PuzzleDate;
  onFinish?: (result: PlayResult) => void;
  children: ReactNode;
}) {
  const [store] = useState(() => createPlayStore(rules, puzzle, date, onFinish));

  useEffect(() => {
    void (store as unknown as Rehydratable).persist.rehydrate();
  }, [store]);

  // Stop the clock when the reader tabs away or backgrounds the app.
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "hidden") store.getState().pause();
      else store.getState().resume();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [store]);

  return (
    <PlayStoreContext.Provider value={store as PlayStore<unknown, unknown>}>
      {children}
    </PlayStoreContext.Provider>
  );
}

export function usePlay<Board, Move, T>(
  selector: (state: PlayState<Board, Move> & PlayActions<Move>) => T,
): T {
  const store = useContext(PlayStoreContext);
  if (!store) throw new Error("usePlay must be used inside <PlayStoreProvider>");
  return useStore(store as PlayStore<Board, Move>, selector);
}

/**
 * Live elapsed time for the progress strip. The store only banks time at pause
 * and finish, so the running segment has to be added here — and it ticks in the
 * view rather than in the store to avoid a write per second.
 *
 * The clock is sampled in the interval callback rather than during render, so
 * render stays pure. `now` starts unset, which makes the first render after a
 * resume show the banked total until the first tick lands — sub-second, and the
 * honest alternative to reading the clock mid-render.
 */
export function useElapsedMs(): number {
  const banked = usePlay<unknown, unknown, number>((s) => s.elapsedMs);
  const resumedAt = usePlay<unknown, unknown, number | null>((s) => s.resumedAt);
  const [now, setNow] = useState(0);

  useEffect(() => {
    if (!resumedAt) return;
    // Twice a second: mm:ss never visibly skips or repeats a second.
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [resumedAt]);

  if (!resumedAt) return banked;
  return banked + Math.max(0, now - resumedAt);
}
