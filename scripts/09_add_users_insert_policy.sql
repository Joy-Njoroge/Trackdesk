-- The original policy set (02_create_policies.sql) only covered SELECT/UPDATE on
-- users, so signup's profile-row insert was silently rejected by RLS: the
-- Supabase Auth account would get created but the matching public.users row
-- never did, leaving login stuck with no profile to redirect on.
CREATE POLICY "Users can insert their own profile" ON users
    FOR INSERT WITH CHECK (auth.uid()::text = id::text);
