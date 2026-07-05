-- Real comment thread for tickets, replacing the mock-only Comment[] that
-- used to live on app/tickets/[id]/page.tsx and its employee-only duplicate.
CREATE TABLE ticket_comments (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    ticket_id UUID NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id),
    comment_text TEXT NOT NULL,
    is_internal BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_ticket_comments_ticket ON ticket_comments(ticket_id);

ALTER TABLE ticket_comments ENABLE ROW LEVEL SECURITY;

-- Visible to IT staff (including internal notes), or to the ticket's own
-- requester/assignee for non-internal comments.
CREATE POLICY "Ticket comments visible to participants" ON ticket_comments
    FOR SELECT USING (
        current_user_role() IN ('it_admin', 'it_technician')
        OR (
            NOT is_internal
            AND EXISTS (
                SELECT 1 FROM tickets
                WHERE tickets.id = ticket_comments.ticket_id
                AND (tickets.requester_id::text = auth.uid()::text OR tickets.assigned_to::text = auth.uid()::text)
            )
        )
    );

-- IT staff can post any comment (internal or not) on any ticket; a requester
-- can post only non-internal comments on their own ticket.
CREATE POLICY "Participants can add comments" ON ticket_comments
    FOR INSERT WITH CHECK (
        user_id::text = auth.uid()::text
        AND (
            current_user_role() IN ('it_admin', 'it_technician')
            OR (
                NOT is_internal
                AND EXISTS (
                    SELECT 1 FROM tickets
                    WHERE tickets.id = ticket_comments.ticket_id
                    AND tickets.requester_id::text = auth.uid()::text
                )
            )
        )
    );
