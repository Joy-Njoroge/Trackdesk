-- handle_new_auth_user() (scripts/15) trusted whatever "role" was in the
-- signup metadata, e.g. raw_user_meta_data->>'role'. That metadata is set by
-- the client's supabase.auth.signUp() call, using the public anon key -- so
-- anyone could self-register as it_admin by passing role: "it_admin" in the
-- signup payload (whether through the app's form or a direct API call),
-- completely bypassing the UI's role dropdown. Self-service signup must
-- always create an "employee" account; IT roles can only be granted later by
-- an existing IT admin via the "IT admins can update users" policy.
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
    'employee',
    NEW.raw_user_meta_data ->> 'department',
    'EMP' || substr(NEW.id::text, 1, 6),
    'active'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;
