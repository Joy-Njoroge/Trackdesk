-- Friendly, sequential ticket numbers (displayed as TK001, TK002, ...) instead
-- of exposing the raw UUID primary key in the UI. The UUID `id` column stays
-- the actual primary key used for routing/joins/RLS; this is purely cosmetic.
ALTER TABLE tickets ADD COLUMN ticket_number SERIAL UNIQUE;
