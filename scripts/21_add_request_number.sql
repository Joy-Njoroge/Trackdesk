-- Friendly, sequential request numbers (displayed as RQ001, RQ002, ...) instead
-- of exposing the raw UUID primary key in the UI. The UUID `id` column stays
-- the actual primary key used for routing/joins/RLS; this is purely cosmetic.
ALTER TABLE asset_requests ADD COLUMN request_number SERIAL UNIQUE;
