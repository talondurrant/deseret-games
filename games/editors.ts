"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type { EditorProps } from "./types";

/**
 * Purpose-built admin editors, keyed by `GameModule.editor`, code-split like
 * the boards. A game without one is authored as JSON, validated by its
 * `parsePuzzle`.
 */
export const EDITORS: Record<string, ComponentType<EditorProps>> = {
  hive: dynamic(() => import("./hive/Editor")),
  dance: dynamic(() => import("./dance/Editor")),
  scout: dynamic(() => import("./scout/Editor")),
  buzz: dynamic(() => import("./buzz/Editor")),
};
