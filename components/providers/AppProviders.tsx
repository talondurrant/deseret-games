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
import HelpSheet from "@/components/ui/HelpSheet";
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
 *    button, and from the desktop "How to play" button, so it is mounted once
 *    at the shell and addressed by game id.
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
  openHelp(gameId?: string): void;
}

const HelpContext = createContext<HelpValue>({ openHelp: () => {} });

export function useHelp(): HelpValue {
  return useContext(HelpContext);
}

export default function AppProviders({ children }: { children: ReactNode }) {
  const showAds = useSyncExternalStore(subscribeShowAds, getShowAds, getShowAdsServer);
  const [helpGameId, setHelpGameId] = useState<string | null>(null);

  const openHelp = useCallback((gameId?: string) => {
    setHelpGameId(gameId ?? FEATURED_GAME_ID);
  }, []);

  const ads = useMemo(() => ({ showAds, setShowAds: writeShowAds }), [showAds]);
  const help = useMemo(() => ({ openHelp }), [openHelp]);

  return (
    <AdsContext.Provider value={ads}>
      <HelpContext.Provider value={help}>
        {children}
        <AccountSync />
        {helpGameId && (
          <HelpSheet
            gameId={helpGameId}
            onClose={() => setHelpGameId(null)}
          />
        )}
      </HelpContext.Provider>
    </AdsContext.Provider>
  );
}
