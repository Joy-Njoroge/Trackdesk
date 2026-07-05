-- Real notifications, replacing the mock-only Notification[] previously read
-- by app/notifications/page.tsx, components/notification-list.tsx, and the
-- bell badge count in components/main-nav.tsx (which could never match a
-- real user id, so the badge was always 0).
CREATE TABLE notifications (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    message TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'info',
    category TEXT,
    action_url TEXT,
    read BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_notifications_user ON notifications(user_id);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own notifications" ON notifications
    FOR SELECT USING (user_id::text = auth.uid()::text);

CREATE POLICY "Users can update their own notifications" ON notifications
    FOR UPDATE USING (user_id::text = auth.uid()::text);

CREATE POLICY "Users can delete their own notifications" ON notifications
    FOR DELETE USING (user_id::text = auth.uid()::text);

-- Notifications are created as a side effect of one user's action notifying
-- another (e.g. an IT reply notifying the requester) -- so insert can't be
-- restricted to "your own user_id" the way select/update/delete are. Any
-- signed-in user can create one; only the app's own trusted code paths
-- (lib/database.ts createNotification) actually do so.
CREATE POLICY "Authenticated users can create notifications" ON notifications
    FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
