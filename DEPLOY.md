# Deploy S Ball site

Next.js runs on **Vercel**; the database, auth, and storage live in **Supabase** (configured separately).

## 1. Supabase (production)

Use a dedicated production project (recommended).

1. In the Supabase **SQL Editor**, run migrations **in order** (same as [SETUP.md](SETUP.md) §1):
   - `supabase/migrations/00001_initial.sql`
   - `supabase/migrations/00002_profiles_insert_own.sql`
   - `supabase/migrations/00003_owner_role_and_set_profile_role.sql`
   - `supabase/migrations/00004_youtube_on_team_settings.sql` through `00006_chat_push_team_access.sql` (as needed)
   - `supabase/migrations/00007_storage_buckets.sql` (**required** for uploads)
2. **Authentication → URL configuration**
   - **Site URL:** `https://your-production-domain.com`
   - **Redirect URL:** `https://your-production-domain.com/auth/callback`
3. Keep **localhost** redirect for local dev: `http://localhost:3000/auth/callback`

## 2. Git and Vercel

1. Push this repository to GitHub, GitLab, or Bitbucket. If you have commits but no remote yet:

   ```bash
   git remote add origin https://github.com/YOUR_USER/YOUR_REPO.git
   git push -u origin main
   ```

2. In [Vercel](https://vercel.com/new), **Import** the repository.
3. Framework: **Next.js** (default). Build: `npm run build` (default).

**CLI alternative:** from the project root, `npx vercel` then `npx vercel --prod` (no Git required; less ideal for previews).

## 3. Environment variables (Vercel)

In the Vercel project → **Settings → Environment Variables**, add the same names as [.env.local.example](.env.local.example). Use **Production** (and **Preview** if you use a staging Supabase project).

| Variable | Required | Notes |
|----------|----------|--------|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Anon (public) key |
| `SUPABASE_SERVICE_ROLE_KEY` | For some features | Server only; never expose to the client |
| `RESEND_API_KEY` | No | Email notifications |
| `RESEND_FROM_EMAIL` | No | Default `onboarding@resend.dev` |
| `TWILIO_ACCOUNT_SID` | No | SMS |
| `TWILIO_AUTH_TOKEN` | No | SMS |
| `TWILIO_FROM_NUMBER` | No | SMS |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | No | Web push |
| `VAPID_PRIVATE_KEY` | No | Web push |
| `VAPID_SUBJECT` | No | e.g. `mailto:you@example.com` |
| `CHAT_PUSH_WEBHOOK_SECRET` | No | Bearer secret for `POST /api/push/on-chat-message` |

After changing any `NEXT_PUBLIC_*` variable, **redeploy** so the client bundle updates.

## 4. After first deploy

1. **Auth:** Sign in on the live URL; confirm redirect via `/auth/callback`.
2. **Storage:** Smoke-test logo / player photo / team gallery uploads.
3. **Owner:** After first signup, promote yourself in SQL (see [SETUP.md](SETUP.md) §5).
4. **Chat push webhook (optional):** In Supabase, point a database webhook to `https://your-domain.com/api/push/on-chat-message` with `Authorization: Bearer <CHAT_PUSH_WEBHOOK_SECRET>`.

## 5. Local production check

```bash
npm run build && npm run start
```

Confirms the app builds before you rely on Vercel’s build.
