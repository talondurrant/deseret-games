"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type { BoardProps } from "./types";

/**
 * Board components, keyed by `GameModule.board`. Kept apart from the modules
 * so `games/index.ts` stays importable on the server, and code-split per board
 * so the hub doesn't ship every engine.
 *
 * The imports are written out literally so the bundler can split them.
 */
export const BOARDS: Record<string, ComponentType<BoardProps>> = {
  hive: dynamic(() => import("./hive/Board")),
  dance: dynamic(() => import("./dance/Board")),
  scout: dynamic(() => import("./scout/Board")),
  buzz: dynamic(() => import("./buzz/Board")),
};
