"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { syncResults, type ResultInput } from "@/app/actions/results";
import { authClient, useReader } from "@/lib/auth/client";
import { getProfileStore, whenHydrated, type DayRecord } from "@/lib/games/profileStore";
import { GAME_ORDER } from "@/lib/games/registry";

/**
 * Keeps this browser's record and the reader's account in step. Mounted once
 * in the app providers; renders nothing.
 *
 * When a reader is signed in, once per page load: push every local result the
 * account lacks (this is how a guest's history joins the account on sign-in),
 * then pull the account's full record into the local stores, so stats and
 * streaks include play from other browsers.
 *
 * If anything was uploaded, server-rendered views (the stats boards) are
 * refreshed, so a guest who just signed up sees their streak land on the board
 * without reloading.
 */
export default function AccountSync() {
  const { reader } = useReader();
  const router = useRouter();
  const syncedFor = useRef<string | null>(null);

  useEffect(() => {
    if (!reader || syncedFor.current === reader.id) return;
    syncedFor.current = reader.id;

    void (async () => {
      const stores = GAME_ORDER.map((id) => [id, getProfileStore(id)] as const);
      await Promise.all(stores.map(([, store]) => whenHydrated(store)));

      const local: ResultInput[] = stores.flatMap(([gameId, store]) =>
        Object.entries(store.getState().history).map(([date, r]) => ({ gameId, date, ...r })),
      );

      const remote = await syncResults(local).catch(() => null);
      if (!remote) return;

      const byGame: Record<string, Record<string, DayRecord>> = {};
      for (const { gameId, date, won, elapsedMs, moveCount } of remote) {
        (byGame[gameId] ??= {})[date] = { won, elapsedMs, moveCount };
      }
      for (const [gameId, store] of stores) {
        if (byGame[gameId]) store.getState().merge(byGame[gameId]);
      }
      if (local.length > 0) router.refresh();
    })();
  }, [reader, router]);

  return null;
}

/**
 * Sign out and forget this browser's record, so the next person to sign in
 * here doesn't inherit it. In-progress puzzles are left alone.
 */
export async function signOutReader(): Promise<void> {
  await authClient.signOut();
  for (const id of GAME_ORDER) getProfileStore(id).getState().clear();
}
