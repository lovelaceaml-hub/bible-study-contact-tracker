# Deployment

**Live at: https://bible-study-contact-tracker.vercel.app** (Vercel production,
project `bible-study-contact-tracker`, deployed 2026-07-09 in team-sync mode).

Live-hosting record for this app. See `SETUP.md` for the general Supabase
walkthrough; this file documents the *actual* provisioned infrastructure.

## Supabase backend (provisioned 2026-07-09)

- **Project:** `Preaching` — ref `hbhkvdbexlewjepwpzhz`, region `us-east-1`
  (org: lovelaceaml-hub's Org, free tier)
- **API URL:** `https://hbhkvdbexlewjepwpzhz.supabase.co`
- **Schema:** `supabase/schema.sql` applied in full as migration
  `bible_study_contact_tracker_schema` — tables (`groups`, `profiles`,
  `contacts`), RLS policies, `create_group` / `join_group` RPCs, and the
  realtime publication are all live.
- **Auth:** passwordless email OTP / magic link (Supabase built-in email).
  Note the free-tier built-in mailer is rate-limited (~a few emails/hour) —
  wire up a custom SMTP provider in Supabase Auth settings if the team grows.

## Hosting (Vercel)

Deployed from source with the framework auto-detected as Vite
(`npm run build` → `dist/`). Environment is baked in at build time via
`.env.production`:

```
VITE_SUPABASE_URL=https://hbhkvdbexlewjepwpzhz.supabase.co
VITE_SUPABASE_ANON_KEY=<anon key — Supabase dashboard → Project Settings → API>
```

Both set ⇒ the app boots in **team-sync mode** (sign-in screen, groups,
realtime). The anon key is a publishable key — safe in the browser, since
row-level security scopes all data access to the signed-in user's group.

## First-run checklist for the team

1. Open the production URL and sign in with your email (6-digit code).
2. First person: enter your name → **Start a team** → share the invite code
   from the Team tab.
3. Everyone else: sign in → **Join a team** with that code.
4. On a phone, use the browser's **Add to Home Screen** — the app installs
   as a PWA with the terracotta icon and works like a native app.
