-- Owner (super-user) role; staff + owner share is_staff(); owners may set others to parent/staff via RPC.

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_role_check CHECK (role IN ('parent', 'staff', 'owner'));

CREATE OR REPLACE FUNCTION public.is_staff() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role IN ('staff', 'owner')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_owner() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'owner'
  );
$$;

CREATE OR REPLACE FUNCTION public.set_profile_role(target_id uuid, new_role text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  caller_role text;
  target_current text;
  owner_count int;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;

  SELECT role INTO caller_role FROM public.profiles WHERE id = auth.uid();
  IF caller_role IS DISTINCT FROM 'owner' THEN
    RAISE EXCEPTION 'only owners can change roles';
  END IF;

  IF new_role NOT IN ('parent', 'staff') THEN
    RAISE EXCEPTION 'invalid role';
  END IF;

  SELECT role INTO target_current FROM public.profiles WHERE id = target_id;
  IF target_current IS NULL THEN
    RAISE EXCEPTION 'profile not found';
  END IF;

  IF target_current = 'owner' AND new_role IN ('parent', 'staff') THEN
    SELECT COUNT(*)::int INTO owner_count FROM public.profiles WHERE role = 'owner';
    IF owner_count <= 1 THEN
      RAISE EXCEPTION 'cannot demote the only owner';
    END IF;
  END IF;

  UPDATE public.profiles SET role = new_role, updated_at = now() WHERE id = target_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.set_profile_role(uuid, text) TO authenticated;
