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

## Deployment record & verification (2026-07-09)

- Deployed via direct file upload to Vercel (deployment
  `dpl_4ZBiHxPxLgezv5dCDPMwg8qRWwfC`, team `lvzion`, region `iad1`);
  build completed clean in ~35s, framework auto-detected as Vite.
- **Verified:** site serves 200; `manifest.webmanifest` valid;
  service worker (`sw.js`, Workbox precache) live; production JS bundle
  contains the Supabase URL + anon key, deterministically confirming the
  app boots in **team-sync mode** (sign-in screen, not local mode).
- **Known gap:** the four PNG icons (`apple-touch-icon.png`,
  `icons/icon-192.png`, `icons/icon-512*.png`) are not in this deployment —
  the SVG favicon works, but Add-to-Home-Screen shows a generic icon.
- **Recommended next step (one-time, ~2 min):** connect the GitHub repo to
  the Vercel project (vercel.com → `bible-study-contact-tracker` →
  Settings → Git → connect `lovelaceaml-hub/bible-study-contact-tracker`,
  and add the two `VITE_SUPABASE_*` env vars under Settings → Environment
  Variables). This restores the icons and auto-deploys every push.
- **Optional:** add `https://bible-study-contact-tracker.vercel.app` to
  Supabase **Authentication → URL Configuration → Redirect URLs** so
  magic-link sign-in returns to the app (the 6-digit code works without it).

## First-run checklist for the team

1. Open the production URL and sign in with your email (6-digit code).
2. First person: enter your name → **Start a team** → share the invite code
   from the Team tab.
3. Everyone else: sign in → **Join a team** with that code.
4. On a phone, use the browser's **Add to Home Screen** — the app installs
   as a PWA with the terracotta icon and works like a native app.
