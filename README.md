# Visit Tracker

A small Next.js website that records each visitor's device details and location,
with a passcode-protected admin dashboard. It deploys as a static site to GitHub
Pages and stores visits in a free Supabase project.

## What gets recorded

- Location hierarchy: country / province / city / locality / neighbourhood
  (`place_path`), plus latitude, longitude and accuracy
- Location source: **GPS** (exact, only if the visitor allows the browser
  permission prompt) or **IP** (approximate, city level)
- IP address
- Device: browser, OS, mobile/tablet/desktop, screen, viewport, touch support
- Locale: language(s), timezone, CPU cores, device memory
- Referrer and visited page path

## How it works

GitHub Pages only hosts static files, so the site has no server of its own:

1. On page load the site shows its own consent popup with two choices:
   **Accept and continue** (also try for precise GPS) or **Use approximate
   location** (IP only). Nothing is recorded before a choice is made.
2. After accepting, it asks the browser for GPS coordinates. Browsers always
   show their own permission prompt for this and it cannot be replaced. If
   allowed, coordinates are reverse-geocoded with the free BigDataCloud client
   API (French place names, full hierarchy). If denied or skipped, it falls back
   to IP geolocation via ipwho.is.
3. The visit is inserted into a Supabase table using the public anon key.
4. `/admin` asks for a passcode. The passcode is validated inside a Postgres
   function in Supabase; the table itself cannot be read with the anon key.

**About "exact location":** browsers require the visitor to grant location
permission. No static website can silently obtain GPS coordinates. Without
permission you get IP-based city-level location only.

## Setup

### 1. Create the database

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor**, paste the contents of [`supabase.sql`](./supabase.sql),
   and replace `CHANGE-ME-TO-A-LONG-RANDOM-PASSCODE` with your own long passcode
   **before running it**.
3. In **Project Settings → API**, copy the project URL and the `anon` public key.

### 2. Run locally

```bash
cp .env.example .env.local
# edit .env.local with your Supabase URL and anon key
npm install
npm run dev
```

Open http://localhost:3000 and http://localhost:3000/admin.

If Supabase is not configured the public page still works in demo mode: the
collected visit is printed in the browser console but not saved.

### 3. Deploy to GitHub Pages

1. Push this folder to a GitHub repository (branch `main`).
2. In the repo settings, add two **Actions secrets**:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
3. Go to **Settings → Pages** and set **Source** to **GitHub Actions**.
4. Push to `main` (or run the workflow manually). The workflow builds a static
   export into `out/` and deploys it.

The workflow automatically applies the correct `basePath`:

- `https://<user>.github.io` (repo named `<user>.github.io`) → no prefix
- `https://<user>.github.io/<repo>` (any other repo) → `/<repo>`

Admin URL: `https://<user>.github.io/<repo>/admin/`.

If you use a custom domain and keep the repo name, make sure the site is served
at the domain root; the workflow still uses the repo name as base path, so set
`NEXT_PUBLIC_BASE_PATH=""` in the workflow if you serve from a custom root
domain.

## Security notes

- The Supabase anon key is public by design; it is safe to expose in a static
  site. Row Level Security blocks reads: only inserts are allowed for visitors.
- Admin reads go through `get_visits(passcode)`, a `SECURITY DEFINER` Postgres
  function. Use a long random passcode; it lives in the database function.
- The passcode is entered by the admin at runtime and kept only in page memory.
- This is lightweight protection, not a full authentication system. Anyone can
  load `/admin`, but without the passcode they cannot read visits.
- Location data is personal data in many jurisdictions. Add a privacy notice
  and obtain consent where required (e.g. GDPR). Precise GPS is already gated by
  the browser permission prompt.

## Free API limits

- `ipwho.is` — free, no key, fair-use limits (around 10k requests/month).
- `api.bigdatacloud.net` reverse-geocode-client — free, no key, rate limited.

If either API is unavailable, the visit is still recorded with whatever data was
collected successfully.
