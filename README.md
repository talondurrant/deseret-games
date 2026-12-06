# Deseret Games

A clickable, navigable prototype of the Deseret News games section — the puzzles
hub, play, results, archive, and the reader's record — built from the `design_handoff_deseret_games`
mockups and the engine skeleton in `resources/`.

Every screen the handoff drew is here as a real route with real state, and the
section runs three original, bee-themed games: **Hive**, **Dance** and **Scout**.

```bash
pnpm install
pnpm dev        # http://localhost:3000
```

## Database

Neon Postgres via Drizzle (`db/`). Credentials come from Vercel:

```bash
vercel env pull .env.local   # DATABASE_URL, NEON_AUTH_*, …
pnpm db:generate             # after editing db/schema.ts
pnpm db:migrate              # apply to the database in .env.local
pnpm db:studio               # browse tables
```

Vercel runs `vercel-build`, which applies pending migrations before
`next build`, so production and each preview branch keep their own schema
current. Neon Auth's tables live in the `neon_auth` schema and are left alone.

| Table | |
|---|---|
| `puzzles` | One per game per date. `draft` or `published`; `payload` is game-specific JSON checked by the module's `parsePuzzle` |
| `results` | One finished puzzle per reader per game per date |

Without `DATABASE_URL` the app still runs, serving each game's generated puzzle
for the date.

## Accounts

Neon Auth (managed Better Auth): email + password, or Google via Neon's shared
credentials. Users and sessions live in the database's `neon_auth` schema.

- **Guests play without an account.** Their record stays in IndexedDB.
- **Signing in uploads it.** `AccountSync` pushes local results the account
  lacks and pulls the account's record into the local stores, so stats follow
  the reader between browsers. Finished puzzles are saved as they happen.
- **Signing out clears this browser's record**; in-progress puzzles stay.
- **Admins** have `role = 'admin'` on their user row:
  `pnpm make-admin you@example.com` (add `--revoke` to remove).

Everything goes through `lib/auth/` — `session.ts` (`currentReader`,
`requireAdmin`) on the server and `client.ts` (`useReader`) in the browser —
so replacing Neon Auth with Deseret's own login touches one folder.

Neon Auth only accepts sign-ins from trusted origins. Localhost is allowed;
add each deployed domain in the Neon console.

## Admin

`/admin` — admins only (`pnpm make-admin <email>`).

- **Overview**: per game, what readers get today, how far ahead puzzles are
  published, and upcoming drafts.
- **Calendar** (`/admin/<game>`): each day as Published, Scheduled (published,
  future), Draft, or Sample/Empty.
- **Editor** (`/admin/<game>/<date>`): the payload as JSON, or the game's own
  editor if its module names one in `games/editors.ts`. Drafts can hold any
  JSON; publishing runs the game's `parsePuzzle` and refuses what fails, with
  the game's own message. **Preview** plays the puzzle on the real board in a
  throwaway store — nothing is saved, no result is recorded.

A published puzzle for a future date goes live at midnight, Mountain time.
If a puzzle changes after a reader has started it, their saved board is
dropped and they start the new version fresh.

## Routes

| Route | Mock | Notes |
|---|---|---|
| `/` | `1a` hub / `2c` desktop hub | Two compositions over one model, swapped at 1024px |
| `/games/[game]` | `1a` play / `1b` desktop play | Today's puzzle; stable shareable URL |
| `/games/[game]/[date]` | same | Canonical dated URL; future dates 404 |
| `/games/[game]/[date]/vs/[token]` | — | A friend's challenge: same puzzle, sharer's result to beat, its own unfurl image; noindex |
| — | `1a` results | Replaces play in place on completion, same URL. A puzzle solved in this visit first plays its finale over the finished board (`Finale.tsx`); results carry links back to the hub and deseret.com |
| `/archive` | `2a` archive | Calendar scoped to one game by the filter chips |
| `/stats` | — | Public leaderboards: today's totals, today's fastest per game, longest streaks, most solved this month |
| `/you` | `2a` stats | Profile, the reader's own stats (KPIs, solve-time chart, by-game list), settings. Reached from the profile button |
| `/sign-in`, `/sign-up` | — | `?next=` returns the reader where they were |
| `/admin`, `/admin/[game]`, `/admin/[game]/[date]` | — | Puzzle authoring; admins only |

## The games

All four are daily, one puzzle per game per day. Difficulty is the puzzle's
size, which the admin picks; the generated stand-ins grow from Monday to Saturday.
Buzz is the exception: its content is words, so its stand-ins are dealt from a
hand-written bank of chains (`games/buzz/chains.ts`) rather than generated: each
chain has a key and sums at five levels, and the seed deals one per level.

| Game | Goal | Scored on |
|---|---|---|
| **Hive** (`games/hive`) | Close walls on a square grid; a cell walled on three sides closes its fourth, which can cascade. Fill every cell | Clicks against par. Par is exact: open walls − cells + components after the opening cascade, so the only wasted click is on a wall that sits on no loop |
| **Dance** (`games/dance`) | Watch a sequence of flashes (cells blocked on move 1, 2, …), then fly the bee to the centre. One move is any path of adjacent cells; entering a cell blocked in that move's flash stops the bee there. Flashes loop | Moves against par (BFS over cell × flash), plus replays of the dance, which count against you |
| **Scout** (`games/scout`) | Draw one closed loop from the hive through empty cells so each flower is touched (path cells on its four sides) exactly as many times as it has petals | Time. The payload carries the author's solution so `parsePuzzle` can prove the puzzle solvable; it's stripped before the board sees it |
| **Buzz** (`games/buzz`) | Word math as a chain: a solved key to start from (`human − adult = baby`), then five sums (`baby + cow = ?`), easiest to hardest, typed into one tile per letter. The harder sums use earlier answers as terms (`calf − cow + leg = muscle`, then `muscle − leg + arm`). Three tries each: a miss shows the hint, a second fills in the first letter, a third fills in the answer | Points: 3, 2 or 1 by try plus a level bonus (+0 on the first sum to +4 on the fifth; 25 is perfect), 0 if filled in; then time |

Each game folder has an `engine.ts` (rules, parser, solver, seeded generator;
server-safe), `index.ts` (the module), `Board.tsx`, an `Editor.tsx` for the
admin with a Generate button and live validation, and an `art.tsx` with its
cover art and mark. When nothing is published for
a date, `samplePuzzle` generates one from the date (`games/shared/random.ts`),
so every reader gets the same stand-in.

## How it's put together

```
games/
  types.ts        The GameModule contract every game implements
  index.ts        Installed games, in display order (first = featured)
  boards.ts       Board components by key, code-split (client)
  editors.ts      Admin editors by key, code-split (client)
  art.ts          Cover art and marks by game id (server-safe)
  hive/ dance/ scout/ buzz/  The games
  shared/
    random.ts     Seeded randomness for the generators
    BoardFrame.tsx The frame every board sits in: headline, stats, hint, controls
    art/          The one palette and the drawing parts every board and cover uses
lib/games/
  date.ts         Puzzle-date identity in newsroom time + every date format the chrome needs
  storage.ts      IndexedDB (idb-keyval) as a zustand storage, with an in-memory fallback
  playStore.tsx   Per-puzzle store: timing, persistence, pause-on-hidden, resume
  profileStore.ts Per-game streak and history
  registry.ts     Reads games/index.ts: configs, modules, order, cover-card fills
  puzzles.ts      Payload source — the module's sample puzzle until the database lands
  stats.ts        Streaks, totals, per-game summaries — pure functions over history
lib/leaderboard.ts Public boards from everyone's results (+ demo readers)
  record.ts       The hooks every screen reads: histories, stats, week, unfinished
  seed.ts         Editorial placeholders + the optional demo history
components/
  chrome/         Masthead, tab bar, footer, AppShell + PageLayout, Rail
  ui/             Cover card, game art, section head, ad slot, subscribe prompt, day cell, help sheet
  hub/ play/ archive/ stats/ you/
```

The seam from the original skeleton is preserved: the play store knows nothing
about streaks, the profile store knows nothing about boards, and they meet once
in `GameRuntime`'s `onFinish`.

### Adding a game

A game is a folder under `games/` and touches nothing else:

1. `games/<id>/index.ts` exports a `GameModule` (server-safe, no React):
   - `config` — titles, kicker, cadence, progress unit, canvas height
   - `rules` — `createBoard`, `applyMove`, `progress`, optional `summary`
   - `parsePuzzle` — validates a payload; `samplePuzzle` for unpublished dates
   - `help` — how-to-play rows
   - `board` — key into `games/boards.ts`
2. `games/<id>/Board.tsx` — the play area: canvas, controls, and keyboard.
   Read and write play state with `usePlay`; it receives `config` and `puzzle`.
   Wrap it in `BoardFrame` and draw with the parts in `games/shared/art` so it
   matches the other games.
3. `games/<id>/art.tsx` — a `Cover` (a 7 × 3 slice of the board) and a `Mark`
   (one tile), built from the same parts. Without one the game shows grey
   placeholders.
4. Add the module to `games/index.ts`, the board to `games/boards.ts`, and the
   art to `games/art.ts`.

The chrome never reads a board's internals. The progress strip, hub and
archive "Unfinished" lines, and results card all go through `rules.progress`
and `rules.summary`. Cover-card fills are assigned by position, and the hub
lays out correctly with any number of games, including one.

### What is genuinely working

- **Navigation** across every screen, mobile and desktop: Today, Archive and
  Stats in the nav and the mobile tab bar, and the profile button (initials, or
  Sign in) for the reader's own stats and account.
- **Leaderboards.** `/stats` ranks signed-in readers from the `results` table —
  guests' results never leave the browser, so they aren't on it. Names show as
  "First L."; the reader's own row is highlighted, and shown below the top ten
  when they're further down.
- **Daily reminder signup.** The hub, the results card and the You settings
  add readers to the `reminders` table (signed-in readers always use their
  account email). Nothing is emailed; the list is on `/admin`.
- **Play → results → next game.** Solve state, elapsed time, and move count
  persist to IndexedDB per game per day, survive a reload, resume from the
  archive, and pause when the tab is hidden.
- **Stats are the reader's own.** Streak (consecutive days with a solve), best
  streak, solved count, completion, the solve-time chart, the per-game list, the
  week strip, the archive calendar and "Jump back in" all come from real play —
  this browser's, plus the account's once signed in. A first-time reader sees
  zeros and invitations.
- **Ad-free rendering** as a first-class layout: the `Show ads` switch on `/you`
  removes every slot rather than blanking it.
- The how-to-play sheet
  (bottom sheet on mobile, modal on desktop), archive month paging and game
  filtering.
- **Challenges.** Sharing a result sends a link that opens the same puzzle with
  the sharer's time (and the game's `versus` number) to beat. The friend sees
  who challenged them above the board and a head-to-head on results, with
  "Send it back" to keep it going. The result rides in the URL
  (`lib/games/challenge.ts`), so it needs no server state and works for guests.

### What is deliberately stubbed

- **Ad creatives.** Gray-1 placeholders, as drawn. (The "Read next" and
  "done for today" stories are real: `lib/news.ts` reads deseret.com's RSS
  feed, cached for 15 minutes, and renders nothing if it's unavailable.)
- **Demo history.** Set `NEXT_PUBLIC_DEMO_HISTORY=1` to layer a fixture history
  under the real one (12-day streak, ~six months of solves), anchored to today,
  for walkthroughs, and a cast of 32 fixture readers onto the `/stats` boards.
  It is display-only: nothing is written to the database.
- **Statewide comparisons** ("faster than 92% of readers") are gone until there
  is real data behind them. `access: 'metered'` does not gate anything yet.
- **Puzzle payloads.** `fetchPuzzle` serves the published row from Neon, and
  falls back to the module's `samplePuzzle`, generated from the date.

## Decisions worth knowing

The handoff says no direction had been chosen. These are the calls this scaffold
makes; each is cheap to reverse.

- **`1a`/`2a` and `1b`/`2c` are the app**, mobile and desktop renderings of the
  same routes. The `2b` cover card is a component, not a rival direction — it is
  already the hub hero in `2c`, and `CoverCard`/`CoverStrip` implement the full
  five-fill system.
- **Fills are assigned per game in the registry**, which makes "never more than
  one yellow and one black card on screen" true by construction rather than by a
  runtime check.
- **The nav is Today, Archive and Stats.** `LEADERBOARD` (in the `2c` mock)
  became Stats, which is public; the reader's own record lives on `/you`, behind
  the profile button, and the game-name nav on play is gone.
- **One page frame everywhere.** `PageLayout` (in `AppShell.tsx`) caps every
  page at 1280px with 28px gutters; on desktop the main column sits beside the
  same 300px `Rail` — subscribe prompt on top, a sticky 300×600 ad below. Mobile
  is a single column capped at 520px, with the subscribe prompt and a 300×250
  closing it. Play has no ad during the game; the post-game slot is on the
  results card. The subscribe link is `SUBSCRIBE_URL` in `lib/site.ts`.
- **The `1c` anchored 320×50 banner is not placed.** On this hub the tab bar owns
  the bottom edge; the mobile in-feed 300×250 and the subscribe prompt carry that
  inventory instead. `AdSlot` can render it if the direction changes.
- **The solve-time chart plots speed against the median**, not against the
  fastest time — scaling off the fastest lets one freak solve flatten every other
  bar, which a quick click-through produces immediately.
- **Light-only.** The Deseret News editorial system has no dark palette, so
  `globals.css` defines no dark mode.
- **"Your week" and the week strip are computed from real dates**, so they show
  the current week rather than the mock's illustrative one.

## Design tokens

`app/globals.css` carries the handoff's tokens as CSS custom properties plus a
Tailwind v4 `@theme` block: `accent` `#FFD217`, `ink` `#1E1E1E`, `tint` `#F2F2F2`,
`ink-2` `#424242`, hairlines at 8/10/12/14/22/28% black. Radius is `0` everywhere
editorial and `4px` on inputs only. Poynter Old Style (self-hosted via
`next/font/local`) for display and body, Source Sans 3 for all UI type. Icons are
Lucide.

## Game art

Every board and every piece of game art is drawn from one kit in
`games/shared/art/`, so the games look like a set:

- **One palette** (`palette.ts`): the brand yellow, ink and Gray 1, plus a deeper
  and a paler honey and a stone grey. Plain hex, so the art also renders in
  `next/og` images.
- **One set of parts** (`parts.tsx`) on one scale (a cell is 100 units) and one
  stroke weight: the rounded tile, the hive, the bee, the flower, the stone and
  the trail. Hive draws its walls in the gutters between tiles; Dance and Scout
  put their pieces on the same tiles.
- **One frame** (`games/shared/BoardFrame.tsx`): headline and running numbers
  above the board, one line of guidance under it, controls beneath.
- **Cover art and marks** (`games/<id>/art.tsx`, registered in `games/art.ts`)
  are composed from those parts: a cover is a 7 × 3 slice of the game's own
  board, and a mark is its emblem on one tile. Covers fill the hub hero and each
  game's share image (`app/games/[game]/opengraph-image.tsx`); marks stand in
  for app icons in the hub lists, the archive, results and how-to-play. On the
  yellow hero card the art switches to its `accent` tone, where honey cells
  turn white.

Board tiles are rounded; that's game art. The editorial radius-0 rule still
holds for everything around the boards.

## Reference material

`resources/` holds the original zips and their extraction — the design canvas,
screenshots, fonts, brand assets, and the engine drop. It is git-ignored and
excluded from `tsc` and ESLint; the versions that ship live in `lib/` and
`components/`.
