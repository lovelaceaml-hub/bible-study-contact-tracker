# Bible Study Contact Tracker

A warm, mobile-first app for ministry members to track the people they meet —
calls, texts, Bible studies, follow-ups, and course progress. Your contacts are
**yours**; optionally join a **group** whose members automatically see each
other's contacts and updates, and add **preaching partners** (even from another
group) to any single contact you work on together.

Built as an installable **PWA** (React + Vite + TypeScript). It works fully
offline on a single device out of the box, and turns into a real-time,
multi-phone team app when you connect Supabase.

> This is the production implementation of a design prototyped in Claude Design.
> The original design bundle (chat transcripts + HTML prototypes) is preserved
> under [`chats/`](./chats) and [`project/`](./project) for reference.

## Quick links

- **Website:** https://bible-study-contact-tracker.vercel.app — share this link with members
- **Status:** Live — one setup step left for Anthony
- **Docs:**
  - [User Manual](docs/USER-MANUAL.md) — everyday guide to using the app
  - [Setup Guide](docs/SETUP-GUIDE.md) — only needed if setting up again
  - [Creation Guide](docs/CREATION-GUIDE.md) — for understanding, changing, or rebuilding the app
  - [Costs and Maintenance](docs/COSTS-AND-MAINTENANCE.md) — what this costs: $0 per month
  - [All documents →](docs/)

## Features

- **Today** — greeting, weekly stats, upcoming scheduled studies, and a
  smart "follow up today" list (anyone quiet for 7+ days, with follow-ups
  pinned) with one-tap Call / Text.
- **People** — add contacts (name, phone, where you met, who was with you),
  search, and a list sorted by longest silence. "Do Not Contact" people are
  greyed out and dropped from follow-ups.
- **Quick Log** — pick a person, then what happened: Called, Texted, Studied,
  Schedule a study, Met in person, Came to church, or Mark Follow-Up / DNC.
  Calls & texts capture an outcome; studies let you tick **multiple subjects
  across multiple courses** at once; responses record a 1–5 Negative→Positive
  scale.
- **Studies** — per-person, per-course progress bars (EA / SM / PA) with the
  next lesson.
- **Group** — start or join a group any time (it's optional). Group members see
  each other's contacts and a shared activity feed; the invite code lives here.
- **Preaching partners** — on any contact, add the specific member(s) you preach
  with, even from another group; they see and can log on just that contact.
- **Contact detail** — full stats grid, per-course progress, complete history
  timeline, and a "you just called — log it?" prompt when you come back from the
  dialer.
- **Call/Text from the app** via `tel:` / `sms:` links, with prompt-on-return
  logging (the realistic pattern — phones don't let apps watch calls you make
  outside them).

Data persists locally and, when Supabase is configured, syncs across every
teammate's phone in real time.

## Run it

```bash
npm install
npm run dev          # http://localhost:5173
```

That's it — the app runs immediately in **single-device mode** (data in the
browser). No account, no backend.

Other scripts:

```bash
npm run build        # typecheck + production build into dist/
npm run preview      # serve the production build locally
npm run typecheck    # types only
```

## Turn on team sync

To let teammates on different phones share the same contacts, connect a free
Supabase project — see **[SETUP.md](./SETUP.md)** for the 5-minute walkthrough.
In short: create a project, run [`supabase/schema.sql`](./supabase/schema.sql),
and put your project URL + anon key in `.env.local` (copy from
[`.env.example`](./.env.example)). The app auto-detects them and switches on
email sign-in, teams, and live sync.

## Project structure

```
src/
  main.tsx, App.tsx        # entry + top-level routing (local vs. auth vs. app)
  state.tsx                # shared UI state + actions (React context)
  ui.tsx                   # palette + small presentational helpers
  lib/
    types.ts               # domain types
    curricula.ts           # EA / SM / PA course lists
    seed.ts                # demo contacts + team
    logic.ts               # pure derivations (stats, badges, event text, …)
    reducer.ts             # how a logged event mutates a contact
    supabase.ts            # Supabase client (null when not configured)
    store/                 # data layer
      types.ts             #   Store interface used by every screen
      local.ts             #   localStorage backend (single-device)
      supabase.ts          #   Postgres + Auth + realtime backend
      index.ts             #   picks a backend by env; React hook
  screens/                 # Today, People, QuickLog, Studies, Group, ContactDetail
  components/              # AppShell, TabBar, Auth
supabase/schema.sql        # tables, row-level security, RPCs, realtime
```

The UI never branches on which backend is active — both `LocalStore` and
`SupabaseStore` implement the same `Store` interface, and the event reducer is
shared, so local and synced data behave identically.

## Notes & known gaps

- **Course subjects.** All three courses carry their real titles, sourced from
  the user's "Bible Study Tracker" spreadsheet: Elohim Academy (50, = the
  sheet's Sermon Preaching 1-1..5-10), Staff of Moses (20), and Preaching
  Academy (50, = the sheet's Feed My Sheep). The sheet also has a 6th Sermon
  Preaching series and a 70-subject "M.U. & Truth" course that aren't in the
  app — add an entry in [`src/lib/curricula.ts`](./src/lib/curricula.ts) if
  wanted.
- **Sync conflicts.** Writes are per-contact last-write-wins, which is ample for
  a small team; simultaneous edits to the *same* contact resolve to the later
  save.
