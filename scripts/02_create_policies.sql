-- RLS Policies for users table
CREATE POLICY "Users can view their own profile" ON users
    FOR SELECT USING (auth.uid()::text = id::text);

CREATE POLICY "IT admins can view all users" ON users
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM users 
            WHERE id::text = auth.uid()::text 
            AND role IN ('it_admin', 'it_technician')
        )
    );

CREATE POLICY "IT admins can update users" ON users
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM users 
            WHERE id::text = auth.uid()::text 
            AND role = 'it_admin'
        )
    );

-- RLS Policies for assets table
CREATE POLICY "Users can view assets assigned to them" ON assets
    FOR SELECT USING (
        assigned_to::text = auth.uid()::text OR
        EXISTS (
            SELECT 1 FROM users 
            WHERE id::text = auth.uid()::text 
            AND role IN ('it_admin', 'it_technician')
        )
    );

CREATE POLICY "IT staff can manage assets" ON assets
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM users 
            WHERE id::text = auth.uid()::text 
            AND role IN ('it_admin', 'it_technician')
        )
    );

-- RLS Policies for tickets table
CREATE POLICY "Users can view their own tickets" ON tickets
    FOR SELECT USING (
        requester_id::text = auth.uid()::text OR
        assigned_to::text = auth.uid()::text OR
        EXISTS (
            SELECT 1 FROM users 
            WHERE id::text = auth.uid()::text 
            AND role IN ('it_admin', 'it_technician')
        )
    );

CREATE POLICY "Users can create tickets" ON tickets
    FOR INSERT WITH CHECK (requester_id::text = auth.uid()::text);

CREATE POLICY "IT staff can manage tickets" ON tickets
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM users 
            WHERE id::text = auth.uid()::text 
            AND role IN ('it_admin', 'it_technician')
        )
    );

-- RLS Policies for asset_requests table
CREATE POLICY "Users can view their own requests" ON asset_requests
    FOR SELECT USING (
        requester_id::text = auth.uid()::text OR
        EXISTS (
            SELECT 1 FROM users 
            WHERE id::text = auth.uid()::text 
            AND role IN ('it_admin', 'it_technician')
        )
    );

CREATE POLICY "Users can create asset requests" ON asset_requests
    FOR INSERT WITH CHECK (requester_id::text = auth.uid()::text);

CREATE POLICY "IT staff can manage asset requests" ON asset_requests
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM users 
            WHERE id::text = auth.uid()::text 
            AND role IN ('it_admin', 'it_technician')
        )
    );

-- RLS Policies for activity_logs table
CREATE POLICY "IT admins can view activity logs" ON activity_logs
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM users 
            WHERE id::text = auth.uid()::text 
            AND role = 'it_admin'
        )
    );
