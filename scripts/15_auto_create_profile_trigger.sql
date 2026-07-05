-- Signup's client-side profile insert (lib/auth.tsx) runs right after
-- supabase.auth.signUp(), but this project requires email confirmation, so
-- there's no active session yet at that point -- auth.uid() is null, RLS
-- rejects the insert, and the auth.users row ends up with no matching
-- public.users row. Confirming the email later doesn't retroactively fix it;
-- only login() runs afterward, and it only updates last_login, never inserts.
--
-- Fix: create the profile row via a trigger on auth.users itself, which
-- fires at account-creation time regardless of session/confirmation state.
-- The function is SECURITY DEFINER so it bypasses RLS entirely.
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.users (id, email, name, role, department, employee_id, status)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'name', split_part(NEW.email, '@', 1)),
    COALESCE((NEW.raw_user_meta_data ->> 'role')::user_role, 'employee'),
    NEW.raw_user_meta_data ->> 'department',
    'EMP' || substr(NEW.id::text, 1, 6),
    'active'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();
