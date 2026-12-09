# Creation Guide — how this app was built and how it works

For anyone (including future Claude sessions) who needs to understand, change,
or rebuild the app.

## History

- **Designed** in Claude Design as an HTML prototype (preserved in `project/`
  and `chats/` for reference).
- **Built** as a real app: React + Vite + TypeScript, installable PWA.
- **July 2026 redesign:** originally every contact belonged to one shared team.
  Reworked to *personal-first*: each contact is owned by one member; **groups**
  are optional (members of a group see each other's contacts); **preaching
  partners** can be added per-contact across groups.

## The pieces

- **Frontend:** React 19 + Vite 7 + TypeScript, no UI framework — hand-styled
  components (warm cream/terracotta palette in `src/ui.tsx`). Installable PWA
  via `vite-plugin-pwa` (auto-updating service worker).
- **Backend:** Supabase (Postgres + Auth + Realtime). No server code of our
  own — the browser talks directly to Supabase, and **row-level security
  (RLS) in the database** enforces who sees what.
- **Hosting:** Vercel, auto-deploys from GitHub `main`.

## The data model (the part worth understanding)

Four tables (see `supabase/schema.sql`, which is safe to re-run):

- `profiles` — one per signed-in member: display name + optional `group_id`.
- `groups` — name + unique 6-char `invite_code`.
- `contacts` — **one row per person being taught**, owned by one member
  (`owner_id`). The entire rich contact object (log history, course progress,
  schedule) lives in a single `data` JSON column, so the app's nested shape
  round-trips exactly.
- `contact_shares` — the preaching partners: (contact_id, user_id) pairs.

**The one visibility rule** (function `can_see_contact` in the schema): you can
see a contact if you own it, OR you're in the owner's group, OR you're a
partner on it. Anyone who can see a contact can log on it. This rule is
enforced *in the database*, so no client bug can leak data across groups.

Sign-in is passwordless email OTP (6-digit code + magic link) via Supabase
Auth. Onboarding only asks for a display name; groups are joined later from the
Group tab (RPCs `create_group` / `join_group` / `leave_group`). Partners are
added by picking a groupmate or by exact account email (`find_member` RPC — it
returns a single match, so the member list is never exposed).

Realtime: each client subscribes to changes on `contacts`, `profiles`, and
`contact_shares` with **no filter** — Supabase applies RLS to the event stream,
so each phone only receives changes it's allowed to see, and any event just
triggers a refetch. Writes are whole-row per contact, last-write-wins.

## Code map

```
src/
  main.tsx, App.tsx        entry + top-level routing (local vs. auth vs. app)
  state.tsx                shared UI state + actions (React context)
  ui.tsx                   palette + small presentational helpers
  lib/
    types.ts               domain types (Contact, Member, LogEntry, …)
    curricula.ts           EA / SM / PA course subject lists
    seed.ts                demo contacts (single-device mode only)
    logic.ts               pure derivations (stats, badges, event text, …)
    reducer.ts             how a logged event mutates a contact (shared)
    *.test.ts              Vitest unit tests (logic, reducer, store/supabase)
    supabase.ts            Supabase client (null when not configured)
    store/
      types.ts             the Store interface every screen uses
      local.ts             localStorage backend (single-device fallback)
      supabase.ts          Postgres + Auth + realtime backend
      index.ts             picks the backend by env; React hook
  screens/                 Today, People, QuickLog, Studies, Group, ContactDetail
  components/              AppShell, TabBar, Auth (sign-in + name onboarding)
supabase/schema.sql        tables, RLS, RPCs, realtime — the source of truth
supabase/migrations/       later rule fixes, pasted once into an existing database
supabase/tests/            RLS check for a throwaway local Postgres (never live)
.github/workflows/test.yml build on every push and PR; tests only when approved
```

Design invariants to preserve when changing things:

1. **Screens never branch on the backend.** `LocalStore` and `SupabaseStore`
   implement the same `Store` interface; capability flags (`supportsAuth`,
   `supportsSharing`, `supportsSamples`) hide whole features in local mode.
2. **`lib/reducer.ts` is the only place a log entry mutates a contact** — both
   backends call it, so local and synced behave identically.
3. **Security lives in `schema.sql`, not the client.** Never rely on the app
   hiding data; RLS is the boundary.
4. The synced-only fields on `Contact` (`ownerId`, `ownerName`, `partners`) are
   stripped before writing (`toRowData` in `store/supabase.ts`) so they never
   leak into the stored JSON.

## Known gaps / future ideas

- The curriculum list omits a 6th Sermon Preaching series and the 70-subject
  "M.U. & Truth" course — add entries in `src/lib/curricula.ts` if wanted.
- No automatic database backups on the Supabase free tier (see
  COSTS-AND-MAINTENANCE.md).
- Contacts can't be deleted or transferred to another owner from the UI yet.
