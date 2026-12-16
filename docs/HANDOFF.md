# Handoff: Bible Study Contact Tracker

## Current status (2026-12-04)

- **Live:** https://bible-study-contact-tracker.vercel.app (auto-deployed from `main` via Vercel).
- **Backend:** Supabase (`lv-preaching` project, moved 2026-09-30); works offline in single-device mode without Supabase config.
- **Security:** the column limits from the November 3 review were applied to the live database on 2026-12-15. Members can no longer write `profiles.group_id` or `contacts.owner_id`.
- **Stack:** React 19, Vite 7, TypeScript, Vitest (`npm test`, `npm run typecheck`, `npm run build`).
- **Direction:** Planned to be folded into the LV Zion app, so keep changes here small and focused.

## Open items

- Sign-in email setup remaining (see [docs/COSTS-AND-MAINTENANCE.md](COSTS-AND-MAINTENANCE.md)).
- Optional courses not yet in `src/lib/curricula.ts`: 6th Sermon Preaching series and M.U. & Truth.
