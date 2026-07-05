-- branches only ever got a SELECT policy (script 13) -- nobody besides the
-- service role could create, edit, or delete a branch through the app at
-- all, since RLS defaults to deny. Branch structure is an org-wide decision,
-- so writes are restricted to it_admin specifically (matching "IT admins can
-- update users").
CREATE POLICY "IT admins can insert branches" ON branches
    FOR INSERT WITH CHECK (current_user_role() = 'it_admin');

CREATE POLICY "IT admins can update branches" ON branches
    FOR UPDATE USING (current_user_role() = 'it_admin');

CREATE POLICY "IT admins can delete branches" ON branches
    FOR DELETE USING (current_user_role() = 'it_admin');
