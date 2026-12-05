"use client";

import type { ComponentType } from "react";
import type { EditorProps } from "./types";

/**
 * Purpose-built admin editors, keyed by `GameModule.editor`. A game without
 * one is authored as JSON, validated by its `parsePuzzle` — fine for a
 * prototype, and the editor can come later without touching the admin.
 */
export const EDITORS: Record<string, ComponentType<EditorProps>> = {};
