-- The existing "Users can insert their own profile" policy only allows
-- inserting a row whose id matches your own auth.uid() (i.e. signup). It does
-- not let IT staff create a placeholder user record for someone else, which
-- is needed when reassigning an asset to a person typed in by name who isn't
-- in the system yet (findOrCreateUserByName in lib/database.ts).
CREATE POLICY "IT staff can insert users" ON users
    FOR INSERT WITH CHECK (current_user_role() IN ('it_admin', 'it_technician'));
