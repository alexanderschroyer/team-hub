-- Run in Supabase → SQL Editor (same project as NEXT_PUBLIC_SUPABASE_URL).
-- Confirms player-photos bucket and staff storage policies exist. See plan: resolve photo Storage RLS.

-- 1) Bucket
SELECT id, name, public FROM storage.buckets WHERE id = 'player-photos';

-- 2) RLS policies on storage.objects for roster photos (expect insert/update/delete for staff)
SELECT policyname, cmd, roles, qual, with_check
FROM pg_policies
WHERE schemaname = 'storage'
  AND tablename = 'objects'
  AND policyname LIKE '%player%';

-- 3) is_staff() used by those policies (should list staff + owner)
SELECT pg_get_functiondef(p.oid) AS definition
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public' AND p.proname = 'is_staff';

-- 4) Your profile role (replace email or use Table Editor → profiles)
-- SELECT id, role FROM public.profiles WHERE email = 'your@email.com';
