"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";

/**
 * How-to-play demos, keyed by game id: a tiny example puzzle solving itself on
 * a loop, shown at the top of the how-to-play sheet and in the first-time
 * intro. Code-split like the boards. A game without one gets the sheet's text
 * rules alone.
 */
// Holds the demo's height while its chunk loads, so the sheet doesn't jump.
const loading = () => <div className="bg-tint" style={{ height: 228 + 92 }} />;

export const HOWTOS: Record<string, ComponentType> = {
  hive: dynamic(() => import("./hive/HowTo"), { loading }),
  dance: dynamic(() => import("./dance/HowTo"), { loading }),
  scout: dynamic(() => import("./scout/HowTo"), { loading }),
  buzz: dynamic(() => import("./buzz/HowTo"), { loading }),
};
