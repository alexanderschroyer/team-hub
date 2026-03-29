-- Optional override for schedule alert emails (defaults to auth.users email when null).
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS notify_email_address text;
