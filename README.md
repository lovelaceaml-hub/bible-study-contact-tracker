# Bible Study Contact Tracker

A mobile-first app for ministry members to keep track of the people they meet:
calls, texts, Bible studies, follow-ups and course progress. Your contacts are
yours. You can optionally join a **group**, whose members see each other's
contacts, and add **preaching partners** (even from another group) to a single
contact you work on together.

It is an installable web app (PWA) built with React, Vite and TypeScript. It
works offline on one phone with no setup, and becomes a shared team app when
connected to Supabase.

## Where it runs

- **Live app:** https://bible-study-contact-tracker.vercel.app (share this link with members)
- **Status:** live, with one setup step left (sign-in emails; see
  [Costs and Maintenance](docs/COSTS-AND-MAINTENANCE.md)).
- **Plans:** this app is due to be folded into the LV Zion app, so keep changes
  here small.

## Run it on your computer

```bash
npm install
npm run dev          # opens at http://localhost:5173
```

With no Supabase settings the app runs in single-device mode (data stays in the
browser). To try team sync locally, copy [`.env.example`](./.env.example) to
`.env.local` and fill it in. The [Setup Guide](docs/SETUP-GUIDE.md#supabase-click-by-click) walks through it.

## Tests

Unit tests cover the core logic (`src/lib/logic.ts` and `src/lib/reducer.ts`).
Run these two before pushing. GitHub no longer runs them by itself: open the
Actions tab, pick **Test**, choose **Run workflow** and tick
`full_suite_approved` (it defaults to off, so nothing runs by accident):

```bash
npm test             # unit tests (Vitest)
npm run build        # type-checks, then builds the site into dist/
```

`npm run typecheck` runs the type check on its own, and `npm run preview`
serves the built site locally.

## How it's deployed

Vercel builds and publishes the site automatically whenever `main` changes on
GitHub (it runs `npm run build` and serves `dist/`). The public Supabase
connection settings come from `.env.production`. Data lives in Supabase and is
protected by the row-level security rules in
[`supabase/schema.sql`](./supabase/schema.sql). Later fixes to those rules are
in [`supabase/migrations/`](./supabase/migrations); paste each one into the
Supabase SQL Editor once, by hand. `supabase/tests/` holds checks you can run
against a throwaway local Postgres (never the live database):
`sh supabase/tests/run-local.sh` builds a scratch database from the schema and
migrations, then walks the app's first-use path (sign in, name, add, edit,
list) and the sharing rules. Every line should say `ok`.

## Documents

- [User Manual](docs/USER-MANUAL.md): everyday guide for members
- [Setup Guide](docs/SETUP-GUIDE.md): running a copy, updating the live site, rebuilding from scratch, and step-by-step Supabase team-sync setup
- [Creation Guide](docs/CREATION-GUIDE.md): how the app was built, the data model and a code map
- [Costs and Maintenance](docs/COSTS-AND-MAINTENANCE.md): costs ($0 a month), upkeep and troubleshooting
- [`chats/`](./chats) and [`project/`](./project): the original Claude Design
  prototype, kept for reference. `project/` is generated, so don't edit it.

## Known gaps

- **Courses.** The app has Elohim Academy (50 subjects), Staff of Moses (20) and
  Preaching Academy (50), taken from the "Bible Study Tracker" spreadsheet. The
  sheet's 6th Sermon Preaching series and the "M.U. & Truth" course aren't in
  the app yet. Add them in [`src/lib/curricula.ts`](./src/lib/curricula.ts) if
  they're wanted.
- **Sync conflicts.** Each contact saves as a whole, and the latest save wins.
  That's fine for a small team, but two people editing the same contact at once
  will keep only the later save.
