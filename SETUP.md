# Turning on team sync (Supabase)

> **Already done for this project's live deployment.** The production site at
> <https://bible-study-contact-tracker.vercel.app> is connected to the Supabase
> project **Preaching** (`hbhkvdbexlewjepwpzhz`, us-east-1) with the schema in
> [`supabase/schema.sql`](./supabase/schema.sql) applied — steps 1, 2, and 4
> below are complete. One optional finishing touch remains: add the live URL to
> **Authentication → URL Configuration → Redirect URLs** in the Supabase
> dashboard so magic-link sign-in returns to the app (the 6-digit code flow
> works without it). Follow the full walkthrough below only if you're standing
> up a *separate* copy.

The app runs great with **no setup** — data lives in the browser on one device.
To let teammates on different phones share the same contacts and see each
other's activity live, connect a free Supabase project. It takes ~5 minutes.

---

## 1. Create a Supabase project

1. Go to [supabase.com](https://supabase.com) and sign in (free tier is plenty).
2. **New project** → give it a name (e.g. `bible-study-tracker`), set a database
   password, pick a region near you, and create it. Wait ~1 minute for it to
   provision.

## 2. Create the database tables

1. In your project, open **SQL Editor** (left sidebar) → **New query**.
2. Open [`supabase/schema.sql`](./supabase/schema.sql) from this repo, copy its
   entire contents, paste into the editor, and click **Run**.
   - This creates the `groups`, `profiles`, and `contacts` tables, locks them
     down with row-level security (a team only ever sees its own data), adds the
     `create_group` / `join_group` helpers, and turns on realtime. It's safe to
     re-run.

## 3. Turn on email sign-in

1. Open **Authentication → Sign In / Providers** (or **Providers**).
2. Make sure **Email** is enabled. That's the default — no passwords are used;
   people sign in with a 6-digit code (and magic link) emailed to them.
3. (Optional but recommended) Under **Authentication → URL Configuration**, add
   your deployed site URL (and `http://localhost:5173` for local dev) to
   **Redirect URLs** so the magic link returns to the app.

> The free tier's built-in email sender is rate-limited (a few messages/hour) —
> fine for testing. For real use, add your own SMTP under
> **Authentication → Emails → SMTP** (e.g. Resend, SendGrid, Postmark).

## 4. Copy your keys into the app

1. Open **Project Settings → API**.
2. Copy the **Project URL** and the **anon / public** key.
3. In this repo, create a file named `.env.local` (copy `.env.example`) and fill
   both in:

   ```
   VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJhbGciOi...your-anon-key...
   ```

   The `anon` key is safe to ship in a browser app — row-level security is what
   protects the data, and the schema above sets that up.

## 5. Run it

```bash
npm install
npm run dev
```

- Open the app, enter your email, type the code from your inbox.
- First time in, you'll **Start a team** (pick a name) — you'll get an
  **invite code**. Share that code with teammates; they choose **Join a team**
  and paste it. From then on, everyone's contacts and activity sync live.

## Deploying

`npm run build` produces a static site in `dist/`. Host it anywhere static
(Netlify, Vercel, Cloudflare Pages, GitHub Pages). Set the two `VITE_SUPABASE_*`
values as build-time environment variables in your host, and add the deployed
URL to Supabase's **Redirect URLs** (step 3.3). Because it's a PWA, teammates can
open the link on their phone and **Add to Home Screen** to install it like an app.

---

### How sync works (in brief)

- Each **contact** is one row scoped to a **group**; the whole contact object
  (history, progress, schedule, who-was-there) is stored in a JSON column, so
  the app's data shape round-trips exactly.
- A single realtime channel on the `contacts` table pushes every change to all
  teammates' phones.
- Writes are per-contact last-write-wins — simple and reliable for a small team.
  (If two people edit the *same* contact at the *same* second, the later save
  wins; different contacts never collide.)
