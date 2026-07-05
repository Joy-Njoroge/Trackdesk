-- The original RLS policies (02_create_policies.sql) check "is this caller IT
-- staff" with `EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role IN (...))`
-- directly inside policies ON the users table itself. Querying `users` from
-- inside a `users` policy re-triggers RLS on `users`, which re-runs the same
-- policy again -- Postgres detects this as infinite recursion (42P17) and
-- errors out, which PostgREST surfaces as a 500. Because one bad SELECT
-- policy poisons every read of the table, this broke fetching your own
-- profile too, which is why login never got past "fetching profile".
-- The same EXISTS-on-users pattern is reused in the assets/tickets/asset_requests
-- policies, so they have the same bug whenever they need to check IT-staff status.
--
-- Fix: do the role lookup in a SECURITY DEFINER function. It runs with the
-- function owner's privileges, bypassing RLS instead of re-entering it.

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS user_role
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT role FROM users WHERE id = auth.uid();
$$;

-- users
DROP POLICY IF EXISTS "IT admins can view all users" ON users;
DROP POLICY IF EXISTS "IT admins can update users" ON users;

CREATE POLICY "IT admins can view all users" ON users
    FOR SELECT USING (current_user_role() IN ('it_admin', 'it_technician'));

CREATE POLICY "IT admins can update users" ON users
    FOR UPDATE USING (current_user_role() = 'it_admin');

-- assets
DROP POLICY IF EXISTS "Users can view assets assigned to them" ON assets;
DROP POLICY IF EXISTS "IT staff can manage assets" ON assets;

CREATE POLICY "Users can view assets assigned to them" ON assets
    FOR SELECT USING (
        assigned_to::text = auth.uid()::text OR
        current_user_role() IN ('it_admin', 'it_technician')
    );

CREATE POLICY "IT staff can manage assets" ON assets
    FOR ALL USING (current_user_role() IN ('it_admin', 'it_technician'));

-- tickets
DROP POLICY IF EXISTS "Users can view their own tickets" ON tickets;
DROP POLICY IF EXISTS "IT staff can manage tickets" ON tickets;

CREATE POLICY "Users can view their own tickets" ON tickets
    FOR SELECT USING (
        requester_id::text = auth.uid()::text OR
        assigned_to::text = auth.uid()::text OR
        current_user_role() IN ('it_admin', 'it_technician')
    );

CREATE POLICY "IT staff can manage tickets" ON tickets
    FOR ALL USING (current_user_role() IN ('it_admin', 'it_technician'));

-- asset_requests
DROP POLICY IF EXISTS "Users can view their own requests" ON asset_requests;
DROP POLICY IF EXISTS "IT staff can manage asset requests" ON asset_requests;

CREATE POLICY "Users can view their own requests" ON asset_requests
    FOR SELECT USING (
        requester_id::text = auth.uid()::text OR
        current_user_role() IN ('it_admin', 'it_technician')
    );

CREATE POLICY "IT staff can manage asset requests" ON asset_requests
    FOR ALL USING (current_user_role() IN ('it_admin', 'it_technician'));

-- activity_logs: fix the same recursion in the read policy, and add the
-- missing INSERT policy (logActivity() calls were getting a 403 with no
-- policy at all permitting the insert).
DROP POLICY IF EXISTS "IT admins can view activity logs" ON activity_logs;

CREATE POLICY "IT admins can view activity logs" ON activity_logs
    FOR SELECT USING (current_user_role() = 'it_admin');

CREATE POLICY "Users can insert their own activity logs" ON activity_logs
    FOR INSERT WITH CHECK (user_id::text = auth.uid()::text);
