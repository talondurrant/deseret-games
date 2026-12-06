"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { FEATURED_GAME_ID } from "@/lib/games/registry";
import HelpSheet, { type HelpMode } from "@/components/ui/HelpSheet";
import AccountSync from "./AccountSync";
import {
  getShowAds,
  getShowAdsServer,
  setShowAds as writeShowAds,
  subscribeShowAds,
} from "@/lib/prefs";

/**
 * Two pieces of app-wide state that the mocks call for and that no single
 * screen owns:
 *
 * 1. `showAds` — the handoff insists ad-free (subscriber) rendering is a
 *    first-class layout rather than a gap, so every slot reads one flag. The
 *    toggle lives on the You screen.
 * 2. The how-to-play sheet — opened from the masthead, from the play view's `?`
 *    button, from the desktop "How to play" button, and as the first-time
 *    intro when a reader opens a game they've never played, so it is mounted
 *    once at the shell and addressed by game id.
 */

interface AdsValue {
  showAds: boolean;
  setShowAds(next: boolean): void;
}

const AdsContext = createContext<AdsValue>({ showAds: true, setShowAds: () => {} });

export function useAds(): AdsValue {
  return useContext(AdsContext);
}

interface HelpValue {
  openHelp(gameId?: string, mode?: HelpMode): void;
}

const HelpContext = createContext<HelpValue>({ openHelp: () => {} });

export function useHelp(): HelpValue {
  return useContext(HelpContext);
}

export default function AppProviders({ children }: { children: ReactNode }) {
  const showAds = useSyncExternalStore(subscribeShowAds, getShowAds, getShowAdsServer);
  const [help, setHelp] = useState<{ gameId: string; mode: HelpMode } | null>(null);

  const openHelp = useCallback((gameId?: string, mode: HelpMode = "rules") => {
    setHelp({ gameId: gameId ?? FEATURED_GAME_ID, mode });
  }, []);

  const ads = useMemo(() => ({ showAds, setShowAds: writeShowAds }), [showAds]);
  const helpValue = useMemo(() => ({ openHelp }), [openHelp]);

  return (
    <AdsContext.Provider value={ads}>
      <HelpContext.Provider value={helpValue}>
        {children}
        <AccountSync />
        {help && (
          <HelpSheet
            key={`${help.gameId}:${help.mode}`}
            gameId={help.gameId}
            mode={help.mode}
            onClose={() => setHelp(null)}
          />
        )}
      </HelpContext.Provider>
    </AdsContext.Provider>
  );
}
