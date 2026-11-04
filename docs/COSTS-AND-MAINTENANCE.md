# Costs & Maintenance

## What this costs: **$0 per month**

| Service | What it does | Plan | Monthly cost |
|---|---|---|---|
| **Vercel** (`lvzion` account) | Hosts the app itself | Hobby (free) | $0 |
| **Supabase** (project "lv-preaching") | Database, sign-in, live sync | Free tier | $0 |
| **GitHub** (`lovelaceaml-hub`) | Stores the code, private | Free | $0 |
| **Brevo** (once set up) | Sends the sign-in code emails | Free tier | $0 |

No credit card is on file anywhere, so nothing can accidentally start charging.

### How far the free tiers go (for a ~10-person team: very far)

- **Supabase free:** 500 MB database (a contact with full history is a few KB —
  room for tens of thousands), 50,000 monthly active users, 2 million realtime
  messages/month. A 10-person team won't come near any of these.
- **Vercel Hobby:** 100 GB bandwidth/month. The app is ~0.4 MB once, then
  cached on each phone. Not a concern.
- **Brevo free: 300 emails/day.** Emails are only sent when someone signs in
  (one code each time), and people stay signed in for a long time. Plenty.
- The app's tables live in the lv-preaching Supabase project. If other apps
  use that project too, check their table names don't clash with this app's
  (`groups`, `profiles`, `contacts`, `contact_shares`).

## The one thing that must be finished: sign-in emails

Until Brevo (or another email service) is connected, Supabase's built-in
sender is limited to **2 sign-in emails per hour** for the whole team. One or
two people are fine; 9+ people signing in on the same day will get stuck.
The steps live in the session notes / ask Claude to "finish the Brevo email
setup for the contact tracker" — it takes about 5 minutes of clicking, and
only Anthony can create the account (it needs a password).

## Routine maintenance (what, when, how)

**Honestly: almost nothing.** There are no servers to restart and updates
happen automatically. The realistic list:

1. **If the app is unused for a while** — Supabase pauses free projects after
   about a week with **zero** activity. Symptom: app says it can't connect.
   Fix: sign in at supabase.com → open the "lv-preaching" project → click
   **Restore**. Takes ~2 minutes, no data is lost. (Regular daily use by the
   team means this likely never happens.)
2. **Backups** — the free tier does **not** keep automatic database backups.
   The code is safe in GitHub, but the contact data exists only in Supabase.
   If the team's data becomes precious, ask Claude to "set up a periodic
   export of the contact tracker database" (or upgrade Supabase to Pro, $25/mo,
   which includes daily backups).
3. **Every few months (optional)** — ask Claude to "update the contact
   tracker's dependencies and redeploy" to pick up security fixes in the
   libraries it's built on.

## If something breaks — quick triage

| Symptom | Likely cause | Fix |
|---|---|---|
| "Can't connect" / endless spinner | Supabase project paused | Restore it (item 1 above) |
| Sign-in code never arrives | Email limit hit (2/hour until Brevo is set up), or spam folder | Wait an hour or finish the Brevo setup; check spam |
| Someone can't see a shared contact | They haven't signed in once yet, or weren't added as a partner | Have them sign in, then add them by their exact account email |
| App looks outdated on a phone | Old cached version | Close the app fully and reopen (the service worker auto-updates) |

## Where everything is (for reference)

- **Live app:** https://bible-study-contact-tracker.vercel.app
- **Code:** https://github.com/lovelaceaml-hub/bible-study-contact-tracker (private)
- **Hosting dashboard:** vercel.com → `lvzion` team → bible-study-contact-tracker
- **Database dashboard:** supabase.com → "lv-preaching" project (moved there on September 30, 2026)
  (tracker tables: `contacts`, `groups`, `profiles`, `contact_shares`)
- **On this Mac:** `~/Projects/bible-study-contact-tracker`
