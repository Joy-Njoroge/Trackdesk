-- branches had RLS enabled (05_add_branches_and_asset_numbers.sql) but was
-- never given a single policy, so every read returned zero rows for everyone
-- except the service role -- the branch dropdown and the assets.branch join
-- were both silently empty because of this.
CREATE POLICY "Authenticated users can view branches" ON branches
    FOR SELECT USING (true);
