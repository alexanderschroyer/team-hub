# S Ball site — Supabase setup

## 1. Create project

Create a Supabase project, then in **SQL Editor** run these **in order** (new or empty project):

1. `supabase/migrations/00001_initial.sql` (full schema, including `profiles`)
2. `supabase/migrations/00002_profiles_insert_own.sql` (lets users create a profile row if one is missing)
3. `supabase/migrations/00003_owner_role_and_set_profile_role.sql` (`owner` role, `set_profile_role` RPC, `is_staff` includes owners)
4. `supabase/migrations/00004_youtube_on_team_settings.sql` through `00006_chat_push_team_access.sql` (as needed for your features)
5. `supabase/migrations/00007_storage_buckets.sql` (**required** for logo, player photos, and **Team hub** uploads — without it, uploads return **Bucket not found**)
6. `supabase/migrations/00008_gallery_moderation_storage.sql` (server-side gallery moderation defaults, team-gallery path rules)
7. `supabase/migrations/00009_least_privilege_grants.sql` (narrow table grants; RLS unchanged)

The trigger calls `public.handle_new_user()`. If you only run `CREATE TRIGGER` from a snippet, Postgres reports **function … does not exist** because the function must be created **first** (it is defined in `00001_initial.sql` before the trigger).

**Recovery:** run this **whole block** after `public.profiles` exists (and after `is_staff()` exists, since RLS policies reference it—ideally run the full `00001_initial.sql` from the top on a fresh project).

```sql
CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name, role)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1)), 'parent');
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();
```

If your Postgres version rejects `EXECUTE FUNCTION`, use `EXECUTE PROCEDURE` instead on the last line.

## Public data and the anon key

The app uses the **anon** Supabase key in the browser. With the default schema, **`anon` can `SELECT`**:

- `team_settings` (team name, logo URL, branding)
- `players` that are **not** archived (roster)
- `events` (schedule)

Anyone with your project URL and anon key can read those rows. **Gallery (`team_media`), chat, guardian links, and staff-only data** are not exposed to `anon`; they require sign-in and RLS (e.g. `is_team_participant()` for Team hub).

If a surface should not be public, tighten RLS and remove or narrow `GRANT SELECT` for `anon` on the relevant tables. The calendar ICS route uses a server-side client with the anon key and follows the same read rules as schedule data.

## 2. Auth URL

In Authentication → URL configuration, add your site URL and redirect URL:

- `http://localhost:3000/auth/callback` (dev)
- `http://localhost:3000/update-password` (dev — password reset landing)
- `https://your-domain.com/auth/callback` (prod)
- `https://your-domain.com/update-password` (prod — password reset landing)

## 3. Storage buckets

**If you run all migrations** (recommended), `supabase/migrations/00007_storage_buckets.sql` creates the three buckets and Storage RLS policies (`team-assets` and `player-photos` public for read; `team-gallery` private with authenticated `INSERT`/`SELECT` for uploads and signed URLs).

**If you set up the DB without that migration**, create buckets manually in the dashboard:

| Bucket         | Use                    |
|----------------|------------------------|
| `player-photos`| Player headshots       |
| `team-assets`  | Team logo              |
| `team-gallery` | Parent/staff uploads   |

Match visibility to the migration above, or use **public** buckets and restrict **write** with Storage policies to `authenticated` / staff as in `00007_storage_buckets.sql`.

**Quick fix if only Team hub fails:** run `supabase/snippets/fix_team_gallery_bucket.sql` in the SQL Editor.

## 4. Environment variables

Copy `.env.local.example` to `.env.local` and fill values.

For schedule emails to parents, set `SUPABASE_SERVICE_ROLE_KEY` (server only) so the app can read guardian emails via the Admin API. Never expose this key to the client.

## 5. First owner and additional staff

Roles: **parent** (default at signup), **staff** (manage roster, schedule, approve guardians), **owner** (same as staff plus promote/demote staff in the app).

After your first login, make yourself the **owner** once (still requires SQL):

```sql
UPDATE public.profiles SET role = 'owner' WHERE id = 'YOUR_USER_UUID';
```

(Find UUID in Authentication → Users.)

Then sign out and back in. Use **Manage → Staff** to set other signed-up users to **staff** or back to **parent** without using the SQL editor.

To add another **owner**, run SQL again with `role = 'owner'` for that user’s UUID (the in-app form only assigns `staff` or `parent` so you cannot accidentally remove the last owner).

## 6. Deploy

See [DEPLOY.md](DEPLOY.md) for production Supabase steps, Vercel import, environment variables, and post-deploy checks.
