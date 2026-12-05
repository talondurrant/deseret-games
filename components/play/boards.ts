"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type { GameConfig } from "@/lib/games/registry";

/**
 * Board components are code-split per game so the hub doesn't ship every
 * runtime. Every entry currently resolves to the same placeholder canvas — the
 * point of the map is that swapping in a real engine is one line per game and
 * nothing in the chrome has to know.
 */
export const BOARDS: Record<string, ComponentType<{ config: GameConfig }>> = {
  beehive: dynamic(() => import("./PlaceholderBoard")),
  mini: dynamic(() => import("./PlaceholderBoard")),
  crossword: dynamic(() => import("./PlaceholderBoard")),
  sudoku: dynamic(() => import("./PlaceholderBoard")),
  trivia: dynamic(() => import("./PlaceholderBoard")),
};
