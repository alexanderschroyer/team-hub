-- Allow authenticated users to create their own profile row if the auth trigger
-- did not run (e.g. user existed before migration) or backfill was skipped.
CREATE POLICY profiles_insert_own ON public.profiles FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = id);
