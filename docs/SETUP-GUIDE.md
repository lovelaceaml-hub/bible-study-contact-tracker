# Setup Guide — running this app from scratch on a Mac

Written for a non-technical reader. You'd only need this if the app ever had to
be set up again on a new computer, or you want to run a test copy locally.
**Normally you never need any of this — the app is already live at
https://bible-study-contact-tracker.vercel.app.**

---

## The three pieces, in plain terms

| Piece | What it is | Where it lives |
|---|---|---|
| **The app** | The screens you tap — a website that installs like an app | Vercel (project `bible-study-contact-tracker`, account `lvzion`) |
| **The database** | Where all the contacts, groups, and history are stored | Supabase (project "Preaching") |
| **The code** | The source files the app is built from | GitHub (`lovelaceaml-hub/bible-study-contact-tracker`, private) + this folder on the Mac |

They're already connected: pushing code to GitHub makes Vercel rebuild and
update the live site automatically, and the built app talks to the Supabase
database.

## Running a copy on this Mac (for testing changes)

1. Open the **Terminal** app.
2. Type these two lines, pressing Return after each:

   ```
   cd ~/Projects/bible-study-contact-tracker
   npm run dev
   ```

3. It prints a link — open **http://localhost:5173** in your browser. This is
   a live test copy talking to the *same real database* as the live site.
4. To stop it: click in the Terminal and press **Control + C**.

If `npm` complains about missing packages, run `npm install` once first.

The file `.env.local` in the project folder tells the test copy which database
to use. It's already set up and is deliberately *not* stored in GitHub.

## Updating the live site

You don't do this by hand. Ask Claude to make the change; the flow is:

1. Code is edited in this folder.
2. `npm run build` checks that everything compiles.
3. The change is committed and pushed to GitHub.
4. Vercel notices the push and updates the live site by itself (~1 minute).

## Setting it up somewhere new (full rebuild from nothing)

Only if everything had to be recreated:

1. **Get the code:** it's on GitHub (`lovelaceaml-hub/bible-study-contact-tracker`).
2. **Database:** create a free project at supabase.com, then run the whole file
   `supabase/schema.sql` in its SQL Editor (this rebuilds all tables and rules —
   see `SETUP.md` in the project root for click-by-click steps).
3. **Email sign-in:** in Supabase, Authentication → Sign In / Providers →
   Email is on by default. Connect an email service under Authentication →
   Emails → SMTP (see COSTS-AND-MAINTENANCE.md — the built-in sender only
   allows 2 emails/hour).
4. **Keys:** copy the project URL and "publishable" key from Supabase
   (Project Settings → API) into `.env.production` and `.env.local`.
5. **Hosting:** import the GitHub repo at vercel.com (free Hobby plan). Every
   push then deploys automatically.
6. In Supabase, Authentication → URL Configuration: set the Site URL to the
   deployed address and add `http://localhost:5173` as a Redirect URL.
