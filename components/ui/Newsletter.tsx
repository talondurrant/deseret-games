"use client";

import { useState } from "react";
import { NEWSLETTER } from "@/lib/games/seed";

/** The rail newsletter block. Signs nobody up — it confirms and stops. */
export default function Newsletter() {
  const [done, setDone] = useState(false);

  return (
    <div className="bg-tint" style={{ padding: 16 }}>
      <div className="strap" style={{ fontSize: 10, letterSpacing: "0.16em" }}>
        {NEWSLETTER.label}
      </div>
      <h3 className="display" style={{ marginTop: 8, fontSize: 18, lineHeight: 1.2 }}>
        {NEWSLETTER.hed}
      </h3>
      {done ? (
        <p className="deck" style={{ marginTop: 12, fontSize: 13 }}>
          You&rsquo;re on the list. Look for tomorrow&rsquo;s puzzles at 6 a.m.
        </p>
      ) : (
        <form
          className="mt-3 flex"
          onSubmit={(e) => {
            e.preventDefault();
            setDone(true);
          }}
        >
          <input
            type="email"
            required
            placeholder={NEWSLETTER.placeholder}
            aria-label="Email address"
            className="input min-w-0 flex-1"
          />
          <button
            type="submit"
            className="btn btn-primary shrink-0"
            style={{ height: 42, padding: "0 16px", fontSize: 13 }}
          >
            {NEWSLETTER.cta}
          </button>
        </form>
      )}
    </div>
  );
}
