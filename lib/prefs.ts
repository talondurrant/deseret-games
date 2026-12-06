/**
 * The ad-free preference, as a tiny external store.
 *
 * It has to be readable during render, writable from a click, and absent on the
 * server — which is exactly what `useSyncExternalStore` is for. Reading
 * localStorage in an effect and calling setState would work but costs a
 * cascading render on every page load.
 */

const ADS_KEY = "dn-games:show-ads";

const listeners = new Set<() => void>();
let cached: boolean | null = null;

export function getShowAds(): boolean {
  if (cached === null) {
    try {
      cached = window.localStorage.getItem(ADS_KEY) !== "off";
    } catch {
      // Private mode or storage disabled — ads on, the default layout.
      cached = true;
    }
  }
  return cached;
}

/** The server has no reader preference; it always renders the ad layout. */
export function getShowAdsServer(): boolean {
  return true;
}

export function setShowAds(next: boolean): void {
  cached = next;
  try {
    window.localStorage.setItem(ADS_KEY, next ? "on" : "off");
  } catch {
    // Non-fatal: the toggle still holds for this session.
  }
  for (const listener of listeners) listener();
}

export function subscribeShowAds(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * Whether the reader has seen a game's how-to-play, so the first-time intro
 * shows once per game per browser. Opening the sheet any way counts.
 */
const howToKey = (gameId: string) => `dn-games:seen-howto:${gameId}`;

export function hasSeenHowTo(gameId: string): boolean {
  try {
    return window.localStorage.getItem(howToKey(gameId)) !== null;
  } catch {
    // Storage disabled: don't nag on every visit.
    return true;
  }
}

export function markSeenHowTo(gameId: string): void {
  try {
    window.localStorage.setItem(howToKey(gameId), "1");
  } catch {
    // Non-fatal.
  }
}

/**
 * The name a reader signs their challenges with, remembered so it's typed
 * once. Empty means unsigned, which a friend reads as "A friend".
 */
const SHARE_NAME_KEY = "dn-games:share-name";

export function getShareName(): string | null {
  try {
    return window.localStorage.getItem(SHARE_NAME_KEY);
  } catch {
    return null;
  }
}

export function setShareName(name: string): void {
  try {
    window.localStorage.setItem(SHARE_NAME_KEY, name);
  } catch {
    // Non-fatal: the name still holds for this share.
  }
}
