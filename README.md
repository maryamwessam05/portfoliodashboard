# Portfolio dashboard

Admin dashboard for maryamwessam.com, built from the "Dashboard design" page of the
`portfolio submission` Figma file. It reads and writes the same Supabase project as
`portfolio-site`, so anything saved here appears on the site straight away.

## Run it

```bash
npm install
npm run dev        # http://localhost:5174
```

Sign in with your admin email (the one `is_admin()` checks in Supabase).

## Environment

`.env` (not committed):

```
VITE_SUPABASE_URL=...                 # same values as portfolio-site
VITE_SUPABASE_PUBLISHABLE_KEY=...
VITE_LIVE_SITE_URL=http://localhost:5173   # change to the real domain once hosted
```

## What's where

- `src/pages` – Overview, Projects (grid + table), Project editor, Categories, Messages,
  Tools, Services, Journal (list + post editor), Testimonials, Site settings, Activity log
- `src/lib/templates.js` – the sections and fields of every case-study template. Field keys
  match what `portfolio-site/src/pages/templates/*` reads, so keep the two in sync if you
  add a field.
- `src/lib/api.js` – every Supabase read/write, plus the activity log
- `src/lib/live.js` – realtime: pages reload when the data changes anywhere
- Uploads go to the `portfolio_media` bucket, in a folder named after the project slug.

The Manage pages (Tools, Services, Journal posts, Testimonials, Site settings, Activity log)
weren't in the Figma file, so they're built in the same style as the designed screens.
