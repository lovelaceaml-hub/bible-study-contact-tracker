# Handoff: Bible Study Contact Tracker

## Current status (2026-12-04)

- **Live:** https://bible-study-contact-tracker.vercel.app (auto-deployed from `main` via Vercel).
- **Backend:** Supabase (`lv-preaching` project, moved 2026-09-30); works offline in single-device mode without Supabase config.
- **Security:** the column limits from the November 3 review were applied to the live database on 2026-12-15. Members can no longer write `profiles.group_id` or `contacts.owner_id`.
- **Adding a contact works since 2026-12-15.** The read rule on `contacts` refused every new row, so no contact could ever be added. `20261215_contacts_select_own_rows.sql` is applied to the live database and was tested there with a made-up contact that was rolled back: add and save ok, owner change blocked, another member sees nothing.
- **Stack:** React 19, Vite 7, TypeScript, Vitest (`npm test`, `npm run typecheck`, `npm run build`).
- **Direction:** Planned to be folded into the LV Zion app, so keep changes here small and focused.

## Open items

- Adding someone who is already a preaching partner fails again instead of doing nothing (found 2026-12-15, not fixed).
- Sign-in email setup remaining (see [docs/COSTS-AND-MAINTENANCE.md](COSTS-AND-MAINTENANCE.md)).
- Optional courses not yet in `src/lib/curricula.ts`: 6th Sermon Preaching series and M.U. & Truth.
