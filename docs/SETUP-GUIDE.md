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
   `supabase/schema.sql` in its SQL Editor (this rebuilds all tables and rules;
   see [Supabase, click by click](#supabase-click-by-click) below).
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

---

## Supabase, click by click

These are the detailed steps behind "Database", "Email sign-in" and "Keys"
above. (They used to live in `SETUP.md` in the project root.) Without Supabase
the app still works, but only on one device, with data kept in the browser.

### 1. Create a Supabase project

1. Go to [supabase.com](https://supabase.com) and sign in (free tier is plenty).
2. **New project** → give it a name (e.g. `bible-study-tracker`), set a database
   password, pick a region near you, and create it. Wait ~1 minute for it to
   provision.

### 2. Create the database tables

1. In your project, open **SQL Editor** (left sidebar) → **New query**.
2. Open [`supabase/schema.sql`](../supabase/schema.sql) from this repo, copy its
   entire contents, paste into the editor, and click **Run**.
   - This creates the `groups`, `profiles`, `contacts`, and `contact_shares`
     tables, locks them down with row-level security (you only ever see your own
     contacts, your groupmates', and ones shared with you), adds the group and
     partner helpers, and turns on realtime. It's safe to re-run.
   - `schema.sql` already includes every later fix. A database that already
     exists only needs the files in [`supabase/migrations/`](../supabase/migrations)
     it has not had yet, pasted in the same way.

### 3. Turn on email sign-in

1. Open **Authentication → Sign In / Providers** (or **Providers**).
2. Make sure **Email** is enabled. That's the default — no passwords are used;
   people sign in with a 6-digit code (and magic link) emailed to them.
3. Under **Authentication → URL Configuration**, add the deployed site URL (and
   `http://localhost:5173` for local testing) to **Redirect URLs** so the magic
   link returns to the app.

> The free tier's built-in email sender is rate-limited (a few messages/hour) —
> fine for testing. For real use, add your own SMTP under
> **Authentication → Emails → SMTP** (see
> [Costs and Maintenance](COSTS-AND-MAINTENANCE.md)).

### 4. Copy your keys into the app

1. Open **Project Settings → API**.
2. Copy the **Project URL** and the **anon / public** key.
3. In the project folder, create a file named `.env.local` (copy `.env.example`)
   and fill both in:

   ```
   VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJhbGciOi...your-anon-key...
   ```

   The `anon` key is safe to ship in a browser app — row-level security is what
   protects the data, and the schema above sets that up. The live site reads the
   same two values from `.env.production`.

### 5. Try it

Run `npm install` and `npm run dev`, then:

- Open the app, enter your email, type the code from your inbox, then enter
  your name. You can start adding your own contacts right away.
- To share with others, open the **Group** tab: **Start a group** (you'll get an
  **invite code**) or **Join with a code**. Everyone in a group sees each
  other's contacts and updates live.
- To work with someone *outside* your group on one person, open that contact
  and add them as a **preaching partner** (from your group list or by email).

### How sync works (in brief)

- Each **contact** is one row owned by one member; the whole contact object
  (history, progress, schedule, who-was-there) is stored in a JSON column, so
  the app's data shape round-trips exactly.
- **Who sees a contact** (enforced by row-level security in the database):
  its owner, everyone in the owner's group, and any preaching partners added to
  it. Anyone who can see a contact can log activity on it.
- One realtime channel per member pushes every visible change to their phone —
  the database decides what each person is allowed to receive.
- Writes are per-contact last-write-wins — simple and reliable for a small team.
  (If two people edit the *same* contact at the *same* second, the later save
  wins; different contacts never collide.)
