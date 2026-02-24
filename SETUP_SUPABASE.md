# How to fix signup / "Failed to fetch"

Follow these steps in order.

---

## Step 1: Create a Supabase project (if you don’t have one)

1. Go to **https://supabase.com** and sign in (or create an account).
2. Click **“New project”**.
3. Pick an organization (or create one), name the project, set a database password, choose a region.
4. Click **“Create new project”** and wait until it says the project is ready.

---

## Step 2: Get your Project URL and anon key

1. In the Supabase dashboard, open **your project** (click its name).
2. In the **left sidebar**, click the **gear icon** (“Project Settings”).
3. In the left menu under “Project Settings”, click **“API”**.
4. On the API page you’ll see:
   - **Project URL** — something like `https://abcdefgh.supabase.co`
   - **Project API keys** — a section with a key called **“anon” “public”**
5. **Copy the Project URL** and keep it somewhere (e.g. Notepad).
6. Click **“Reveal”** or the copy icon next to the **anon public** key and **copy that long key** too.

---

## Step 3: Allow localhost in Supabase Auth (fixes redirect / “Failed to fetch”)

1. In the Supabase dashboard, with your project open, click **“Authentication”** in the left sidebar.
2. Click **“URL Configuration”** (or “Providers” / “Settings” depending on the UI).
3. Under **“Redirect URLs”**, add: **`http://localhost:3000/**`** (or at least **`http://localhost:3000/auth/callback`**). Click **Save**.
4. Set **“Site URL”** to **`http://localhost:3000`** if you’re only testing locally. Click **Save**.

*(Optional for easier local testing)* Under **“Auth” → “Providers” → “Email”**, you can turn **off** “Confirm email”. Then you can sign up and use the app without clicking an email link. Turn it back on for production.

---

## Step 4: Put credentials into `.env.local` in this project

1. Open your **FounderOps Simulation** project folder in Finder (or File Explorer).
2. Find the file named **`.env.local`** in that folder (same folder as `package.json`).  
   - If you don’t see it, it might be hidden. In VS Code / Cursor you can open it from the file list. Or create it: right‑click in the folder → New File → name it exactly **`.env.local`**.
3. Open **`.env.local`** in a text editor.
4. Make sure it has exactly these two lines, with **your** values (no quotes, no extra spaces):

```text
NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6...paste-the-whole-anon-key-here
```

- Replace `https://YOUR-PROJECT-REF.supabase.co` with the **Project URL** you copied.
- Replace `eyJhbGciOiJIUzI1NiIsInR5cCI6...paste-the-whole-anon-key-here` with the **whole anon key** you copied.

5. Save the file and close it.

---

## Step 5: Run the database migration in Supabase

1. In the **Supabase dashboard**, with your project open, click **“SQL Editor”** in the left sidebar.
2. Click **“New query”**.
3. On your computer, open the file **`supabase/migrations/001_schema.sql`** from this project (in the `supabase` folder).
4. Select all the text in that file and copy it.
5. Paste it into the Supabase SQL Editor.
6. Click **“Run”** (or the play button).
7. It should say something like “Success” with no red errors.

---

## Step 6: Restart the dev server

1. In the terminal where you ran **`npm run dev`**, press **Ctrl+C** to stop it.
2. Run again:

```bash
npm run dev
```

3. Wait until it says “Ready” and shows `http://localhost:3000`.

---

## Step 7: Try signup again

1. In the browser go to **http://localhost:3000**.
2. Click **“Sign up”**.
3. Enter an email and password and submit.

If something still fails, the error message on the page (or in the terminal) will usually say what’s wrong. Common fixes:

- **“Failed to fetch”** → Wrong or placeholder URL/key in `.env.local`, or project is paused. Re-check Step 2 and Step 3, then Step 5 (restart dev server). In Supabase Dashboard, if the project says “Paused”, open the project and click **“Restore project”**.
- **“Invalid API key”** → The anon key in `.env.local` is wrong or incomplete. Copy it again from Step 2 and replace the whole value in `.env.local`, then restart (Step 6).
- **“Account created. Check your email to confirm…”** → Signup worked. Either confirm via the email link and then log in, or turn off “Confirm email” in Supabase (Step 3) and sign up again.
