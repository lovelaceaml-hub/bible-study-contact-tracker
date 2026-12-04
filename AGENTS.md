# Bible Study Contact Tracker (`bible-study-contact-tracker`)

Mobile-first PWA (React, Vite, TypeScript, optional Supabase team sync) for ministry members to track contacts, follow-ups, and Bible study progress.

- **Live:** https://bible-study-contact-tracker.vercel.app (auto-deployed from `main` via Vercel)
- **Scope note:** Planned to be folded into the LV Zion app; keep changes here small and focused.
- **Docs:** See `README.md`, `docs/HANDOFF.md`, `docs/SETUP-GUIDE.md`, and `docs/CREATION-GUIDE.md`.

## Commands

- Install & dev server: `npm install && npm run dev` (`http://localhost:5173`)
- Unit tests (Vitest): `npm test`
- Typecheck: `npm run typecheck`
- Production build: `npm run build`
- Local build preview: `npm run preview`

## Repo notes

- `supabase/schema.sql` holds the database schema and RLS policies.
- `project/` is generated from the original prototype; do not edit it directly.
- `.env.production` holds public Supabase connection settings; never commit secrets.
