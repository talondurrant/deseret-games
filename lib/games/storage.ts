import { createJSONStorage } from "zustand/middleware";
import { get, set, del } from "idb-keyval";

/**
 * IndexedDB rather than localStorage: no 5MB ceiling, no synchronous main-thread
 * blocking, and it survives Safari's aggressive localStorage eviction for sites
 * the reader hasn't visited in a week — which is exactly the daily-game pattern.
 *
 * Falls back to an in-memory map so private-mode readers can still finish a
 * puzzle; they just won't resume it tomorrow.
 */

const memory = new Map<string, string>();

let idbAvailable: boolean | null = null;

async function canUseIdb(): Promise<boolean> {
  if (idbAvailable !== null) return idbAvailable;
  if (typeof indexedDB === "undefined") {
    idbAvailable = false;
    return false;
  }
  try {
    await set("__probe__", 1);
    await del("__probe__");
    idbAvailable = true;
  } catch {
    idbAvailable = false;
  }
  return idbAvailable;
}

export const idbStorage = createJSONStorage(() => ({
  getItem: async (name: string) => {
    if (!(await canUseIdb())) return memory.get(name) ?? null;
    return (await get<string>(name)) ?? null;
  },
  setItem: async (name: string, value: string) => {
    if (!(await canUseIdb())) {
      memory.set(name, value);
      return;
    }
    await set(name, value);
  },
  removeItem: async (name: string) => {
    if (!(await canUseIdb())) {
      memory.delete(name);
      return;
    }
    await del(name);
  },
}));

/** Persistence keys. Keep these stable — changing one wipes reader progress. */
export const playKey = (gameId: string, date: string) => `play:${gameId}:${date}`;
export const profileKey = (gameId: string) => `profile:${gameId}`;
