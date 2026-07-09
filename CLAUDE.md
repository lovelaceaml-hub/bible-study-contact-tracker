# CLAUDE.md

Guidance for AI assistants working in this repository. Read this first, then
lean on [`README.md`](./README.md) (feature tour) and [`SETUP.md`](./SETUP.md)
(Supabase walkthrough) for user-facing detail.

## What this is

A warm, mobile-first **PWA** for ministry teams to track the people they meet —
calls, texts, Bible studies, follow-ups, and course progress. It runs fully
offline on one device out of the box (data in `localStorage`) and becomes a
real-time, multi-phone team app when a Supabase project is connected. No build
step is required to try it: `npm install && npm run dev`.

Stack: **React 18 + Vite 5 + TypeScript** (strict), `@supabase/supabase-js`,
`vite-plugin-pwa`. No CSS framework, no component library, no test runner,
no router — routing is hand-rolled state (`tab` + `selId`) and styling is
inline styles keyed off a shared palette.

## Commands

```bash
npm install
npm run dev          # Vite dev server on http://localhost:5173
npm run build        # tsc -b (typecheck) then vite build -> dist/
npm run preview      # serve the production build
npm run typecheck    # tsc -b --noEmit — types only
```

There is **no test suite and no linter/formatter config**. The type checker is
the only automated gate, and `tsconfig.app.json` is strict (`noUnusedLocals`,
`noUnusedParameters`, `noFallthroughCasesInSwitch`). **Always run
`npm run typecheck` before committing** — it's the closest thing to CI here.

## Architecture — the one rule that matters

**The UI never branches on which backend is active.** Both backends implement
the same `Store` interface (`src/lib/store/types.ts`), and the event reducer is
shared, so local and synced data behave identically. When you add a feature,
add it to the `Store` interface and *both* implementations, or to the shared
pure layer — never special-case a screen for local vs. synced.

```
src/
  main.tsx              # React root
  App.tsx               # top-level routing: status 'local'|'ready' -> app, else Auth
  state.tsx             # AppProvider + useApp(): all UI state & action handlers (React context)
  ui.tsx                # palette `C` + small presentational helpers (Avatar, DayBadge, …)
  index.css             # global reset, .app-frame layout, keyframes
  lib/
    types.ts            # ALL domain types (Contact, LogEntry, Draft, …)
    curricula.ts        # EA / SM / PA course lesson lists + TRACK_KEYS
    seed.ts             # demo contacts + team (local mode only)
    logic.ts            # PURE derivations: stats, badges, event text, next lesson
    reducer.ts          # applyEntry(): the ONLY place a log entry mutates a contact
    supabase.ts         # shared client; SUPABASE_ENABLED flag; null when unconfigured
    store/
      types.ts          # Store interface + SyncStatus + StoreState
      local.ts          # LocalStore: localStorage backend (single-device)
      supabase.ts       # SupabaseStore: Postgres + Auth + realtime backend
      index.ts          # getStore() picks a backend by env; useStore() React hook
  screens/              # Today, People, QuickLog, Studies, Team, ContactDetail
  components/           # AppShell, TabBar, Auth
supabase/schema.sql     # tables, RLS, group RPCs, realtime publication (idempotent)
```

### Data flow

1. `getStore()` (in `store/index.ts`) instantiates **one** backend for the app's
   lifetime — `SupabaseStore` if both `VITE_SUPABASE_*` env vars are set, else
   `LocalStore`. It's a module-level singleton.
2. `useStore()` wires the store into React via `useSyncExternalStore`. Any
   component re-renders when the store emits. `LocalStore` keeps a
   referentially-stable snapshot (`rebuild()` only on change) so this is safe.
3. `AppProvider` (`state.tsx`) reads store state and exposes it plus all UI
   actions through `useApp()`. Screens call `useApp()`, never a store directly
   (except `App.tsx`/`Auth.tsx`, which need the raw store for the auth flow).
4. Mutations go **store method → `applyEntry` reducer → emit/persist/realtime**.

### The two pieces every data change touches

- **`lib/reducer.ts` — `applyEntry(contact, entry)`** is the single source of
  truth for how a `LogEntry` changes a `Contact` (marks subjects complete,
  appends to `scheduled`, flips `status`, prepends to `log`). Both stores call
  it, so local and synced results are identical. Put contact-mutation logic
  here, nowhere else.
- **`lib/logic.ts`** holds pure, stateless derivations (`lastDays`, `stats`,
  `badge`, `eventLine`, `nextIn`, `contactTracks`, `progressSummary`, …). No
  side effects, no store access — safe to reuse anywhere. Note it reads
  `Date.now()` directly for "days ago" math.

## Domain model (see `lib/types.ts`)

- **`Contact`** — a person: `metWith` (display names present when met, includes
  the current user), `completed` (`Record<TrackKey, number[]>` of finished
  subject numbers per course), `scheduled[]`, and a `log[]` of `LogEntry`
  **newest-first**.
- **`LogEntry`** — one event. `t` is the type (`call`/`text`/`study`/`visit`/
  `church`/`schedule`/`status`); `by` is the logger's display name. Study/
  schedule entries carry `subjects: SubjectRef[]` (`{ k: trackKey, n: number }`).
- **`ContactStatus`** — `active` | `follow_up` | `dnc`. DNC people are greyed
  out and dropped from follow-ups.
- **`Draft`** — the working state of the Quick Log flow, held in `state.tsx`.
- **Courses / tracks** — three: `ea` (Elohim Academy, 50), `som` (Staff of
  Moses, 20), `pa` (Preaching Academy, 50). `TrackKey` is `string` so new
  courses are additive — add an entry to `CURRICULA` in `curricula.ts` and
  everything (`TRACK_KEYS`, progress bars, labels) picks it up.

## Supabase backend

- One row per **contact** in `public.contacts`; the whole `Contact` object
  (minus `id`) lives in a `data` jsonb column, so the app's nested shape
  round-trips exactly. Writes are **whole-row, last-write-wins per contact** —
  fine for a small team; simultaneous edits to the *same* contact resolve to the
  later save.
- A `group` is one ministry team; each user has a `profile` (display name +
  group). **Row-level security** scopes every read/write to the caller's group.
  Group create/join go through `SECURITY DEFINER` RPCs (`create_group`,
  `join_group`); `current_group_id()` is `SECURITY DEFINER` to avoid RLS
  recursion. Auth is passwordless email OTP / magic link.
- A single realtime channel on `contacts` + `profiles` (filtered by group) calls
  `loadData()` on any change, keeping every phone live. `logEvent` also does an
  optimistic local update that realtime later reconciles.
- **`supabase/schema.sql` is idempotent** — safe to re-run. If you change the DB
  shape, update this file (users paste it into the SQL Editor) and keep it
  re-runnable. There is no migrations tool wired up.
- `me` is the display name: literally `"You"` in local mode, the account name
  when synced. `logEvent` restamps an entry's `by: 'You'` to the real name on
  write.

## Conventions

- **Styling is inline `style={{}}`** driven by the palette `C` and helpers in
  `ui.tsx`. There are no CSS classes beyond a handful in `index.css`
  (`.app-frame`, animations). Match the existing warm palette; don't introduce a
  styling library.
- **No router.** Navigation is `tab: TabKey` and `selId` in `state.tsx`; the
  selected contact renders as an overlay in `AppShell`. Add screens by extending
  `TabKey` and the switch in `AppShell`.
- Prefer adding **pure helpers to `logic.ts`** over inlining derivations in
  screens; keep contact mutation in `reducer.ts`.
- TypeScript is strict — unused locals/params fail the build. `import type` for
  type-only imports (project uses `isolatedModules`).
- The `project/` (design prototypes / HTML bundles) and `chats/` (Claude Design
  transcripts) directories are **reference artifacts**, not part of the build.
  Don't wire them into the app; consult them only to understand design intent.
  Course titles trace back to the user's "Bible Study Tracker" spreadsheet (see
  the comment atop `curricula.ts`).

## Live deployment (provisioned infrastructure)

The app is deployed and running — don't re-provision from scratch:

- **Production:** <https://bible-study-contact-tracker.vercel.app> — Vercel
  project `bible-study-contact-tracker` (team `lvzion`), framework Vite,
  deployed from a direct file upload (not yet git-connected).
- **Backend:** Supabase project **Preaching** (`hbhkvdbexlewjepwpzhz`,
  us-east-1). `supabase/schema.sql` is applied in full (migration
  `bible_study_contact_tracker_schema`); RLS, group RPCs, and realtime are
  live. The build bakes in the project URL + anon key via `.env.production`
  at deploy time (not committed — see `.env.example` for the shape).
- **Known gap:** the current production deployment omits the four PNG icons
  (`public/apple-touch-icon.png`, `public/icons/*.png`) — the SVG favicon
  works, but Add-to-Home-Screen uses a generic icon. Connecting the GitHub
  repo to the Vercel project (dashboard → project → Settings → Git) fixes
  this permanently and enables auto-deploy on push.
- Full record and team first-run checklist: `DEPLOYMENT.md`.

## Environment

Copy `.env.example` to `.env.local`. **Both** `VITE_SUPABASE_URL` and
`VITE_SUPABASE_ANON_KEY` blank ⇒ single-device/local mode; **both** set ⇒ team
sync. The anon key is safe in the browser (RLS protects the data). `.env.local`
is git-ignored.

## Gotchas

- Don't call a store implementation from a screen — go through `useApp()`.
- Any new field on `Contact`/`LogEntry` must survive the jsonb round-trip
  (it will, automatically) **and** be handled in `applyEntry` if a log event
  should set it.
- The store singleton is created once; changing env vars requires a full reload.
- No CI runs on push. `npm run typecheck` (or `npm run build`) is your gate.
